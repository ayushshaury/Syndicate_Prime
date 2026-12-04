import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { Team, TeamMember } from '../models/Team.js';

export const DOMINATION_SERIES_SLUG = 'domination-series-extreme-rules';
export const DOMINATION_REGISTRATION_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSc9cQNcdp7LskVuM4qWlEQCyn0VAevBws8dmoawuCMa5ksgZg/viewform';

export const EXTREME_RULES_SCORING = {
  killPoints: 2,
  placementPoints: {
    1: 15,
    2: 12,
    3: 10,
    4: 8,
    5: 6,
    6: 4,
    7: 2,
    8: 1,
    9: 0,
    10: 0,
    11: 0,
    12: 0,
  },
  tieBreakers: [
    'totalPoints',
    'kills',
    'totalDamage',
    'booyahs',
    'placementPoints',
    'lastMatchPlacement',
  ],
};

export const DOMINATION_DEFAULTS = {
  slug: DOMINATION_SERIES_SLUG,
  title: 'Domination Series: Extreme Rules Edition',
  subtitle:
    'Saturday Qualifiers (Dec 5) · Sunday Grand Finale (Dec 6) · Full 4-Player Squads · 2 Pts/Kill Extreme Rules',
  status: 'registration_open',
  mode: 'squad',
  squadSize: 4,
  subsAllowed: 0,
  slots: 48,
  startsAt: new Date('2026-12-05T19:00:00+05:30'),
  endsAt: new Date('2026-12-06T22:30:00+05:30'),
  prizePool: 'Free Entry · Extreme Rules Cup',
  maps: ['Bermuda', 'Purgatory'],
  bannerUrl: '/images/event-banner-1.jpg',
  registrationUrl: DOMINATION_REGISTRATION_URL,
  featured: true,
  teamsPublished: false,
  poolsPublished: false,
  maxTeamsPerPool: 12,
  scoringConfig: EXTREME_RULES_SCORING,
  rules:
    '1. Registration exclusively via official Google Form (valid student/identity number required; Team Leader added to official WhatsApp group).\n2. Full Squad mandatory: exactly 4 players, zero unregistered players allowed. Bermuda and Purgatory must be pre-downloaded.\n3. Match Format: Battle Royale groups of max 12 teams, 2 matches per group; top 12 teams advance to further rounds / Grand Finals.\n4. Extreme Rules Scoring: 15 pts Booyah, 2 points per kill. Tie-breakers: total kills, then total damage.\n5. Score Submission: Team Leader must submit end-game stats screenshot with team name within 15 minutes of match end.',
};

/**
 * Ensures the flagship Domination Series: Extreme Rules Edition event exists in MongoDB
 * and has the 15-pt Booyah / 2-pts-per-kill Extreme Rules scoring configuration.
 */
export async function ensureDominationSeriesEvent() {
  let event = await Event.findOne({ slug: DOMINATION_SERIES_SLUG });
  if (!event) {
    event = await Event.create(DOMINATION_DEFAULTS);
    return event;
  }

  let dirty = false;
  if (!event.registrationUrl) {
    event.registrationUrl = DOMINATION_REGISTRATION_URL;
    dirty = true;
  }
  if (!event.maxTeamsPerPool) {
    event.maxTeamsPerPool = 12;
    dirty = true;
  }
  if (
    !event.startsAt ||
    new Date(event.startsAt).getTime() === new Date('2026-12-04T19:00:00+05:30').getTime()
  ) {
    event.startsAt = DOMINATION_DEFAULTS.startsAt;
    dirty = true;
  }
  if (typeof event.subtitle === 'string' && event.subtitle.includes('Friday Qualifiers (Dec 4)')) {
    event.subtitle = DOMINATION_DEFAULTS.subtitle;
    dirty = true;
  }
  const currentFirstPlace =
    event.scoringConfig?.placementPoints instanceof Map
      ? event.scoringConfig.placementPoints.get('1')
      : event.scoringConfig?.placementPoints?.['1'];
  if ((event.scoringConfig?.killPoints ?? 1) === 1 && Number(currentFirstPlace ?? 12) === 12) {
    event.scoringConfig = EXTREME_RULES_SCORING;
    dirty = true;
  }
  if (dirty) await event.save();
  return event;
}

export function serializeEvent(eventDoc) {
  if (!eventDoc) return null;
  const raw = typeof eventDoc.toObject === 'function' ? eventDoc.toObject() : { ...eventDoc };
  const placementPoints =
    raw.scoringConfig?.placementPoints instanceof Map
      ? Object.fromEntries(raw.scoringConfig.placementPoints)
      : raw.scoringConfig?.placementPoints || EXTREME_RULES_SCORING.placementPoints;

  return {
    ...raw,
    id: raw._id.toString(),
    teamsPublished: Boolean(raw.teamsPublished),
    poolsPublished: Boolean(raw.poolsPublished),
    leaderboardPublished: Boolean(raw.leaderboardPublished),
    pollsPublished: Boolean(raw.pollsPublished),
    maxTeamsPerPool: raw.maxTeamsPerPool || 12,
    registrationUrl: raw.registrationUrl || '',
    scoringConfig: {
      killPoints: raw.scoringConfig?.killPoints ?? 1,
      placementPoints,
      tieBreakers: raw.scoringConfig?.tieBreakers || EXTREME_RULES_SCORING.tieBreakers,
    },
  };
}

export function poolLabelFromGroupNo(groupNo) {
  const num = Math.max(1, Number(groupNo) || 1);
  const letter = String.fromCharCode(64 + ((num - 1) % 26) + 1);
  return `Pool ${letter}`;
}

/**
 * Loads structured Team Cards (Team Name, Leader, 4 Members IGN & UID, Pool, Published state)
 * for an event. Admin views set includeUnpublished = true; public views set includeUnpublished = false.
 */
export async function getEventTeamCards(eventId, { includeUnpublished = false } = {}) {
  const regs = await Registration.find({
    eventId,
    status: { $in: includeUnpublished ? ['approved', 'pending', 'waitlist'] : ['approved'] },
  })
    .populate('teamId')
    .sort({ groupNo: 1, slotNo: 1, createdAt: 1 })
    .lean();

  const visibleRegs = regs.filter((r) => {
    if (!r.teamId) return false;
    if (!includeUnpublished && r.teamId.isPublished !== true) return false;
    return true;
  });

  const teamIds = visibleRegs.map((r) => r.teamId._id);
  const members = await TeamMember.find({ teamId: { $in: teamIds } })
    .populate('playerId', 'ign realName ffUid role totalKills totalDamage matchesPlayed')
    .lean();

  const rosterMap = new Map();
  for (const m of members) {
    if (!m.playerId) continue;
    const tid = m.teamId.toString();
    if (!rosterMap.has(tid)) rosterMap.set(tid, []);
    rosterMap.get(tid).push({
      id: m.playerId._id.toString(),
      ign: m.playerId.ign,
      realName: m.playerId.realName || '',
      ffUid: m.playerId.ffUid,
      role: m.role || m.playerId.role || 'Flex',
      isSub: Boolean(m.isSub),
      totalKills: m.playerId.totalKills || 0,
      totalDamage: m.playerId.totalDamage || 0,
      matchesPlayed: m.playerId.matchesPlayed || 0,
    });
  }

  return visibleRegs.map((reg, idx) => {
    const t = reg.teamId;
    const tid = t._id.toString();
    const roster = rosterMap.get(tid) || [];
    const groupNo = reg.groupNo || t.groupNo || 1;
    const slotNo = reg.slotNo || t.seed || idx + 1;
    return {
      id: tid,
      registrationId: reg._id.toString(),
      registrationStatus: reg.status,
      name: t.name,
      tag: t.tag,
      slug: t.slug,
      region: t.region || 'India',
      logoUrl: t.logoUrl || '',
      leaderName: t.leaderName || reg.answers?.leaderName || roster[0]?.ign || '',
      isPublished: Boolean(t.isPublished),
      groupNo,
      slotNo,
      poolName: reg.answers?.poolName || poolLabelFromGroupNo(groupNo),
      roster,
    };
  });
}

export function groupTeamCardsIntoPools(teamCards, { finalsSlots = 12 } = {}) {
  if (!Array.isArray(teamCards) || teamCards.length === 0) return [];

  const grouped = new Map();
  for (const team of teamCards) {
    const gNo = Math.max(1, Number(team.groupNo) || 1);
    if (!grouped.has(gNo)) grouped.set(gNo, []);
    grouped.get(gNo).push(team);
  }

  const sortedGroupNos = Array.from(grouped.keys()).sort((a, b) => a - b);
  const poolCount = sortedGroupNos.length;
  const baseAdvance = Math.max(1, Math.floor(finalsSlots / Math.max(1, poolCount)));
  const extraAdvance = finalsSlots % Math.max(1, poolCount);

  return sortedGroupNos.map((groupNo, idx) => {
    const list = grouped
      .get(groupNo)
      .slice()
      .sort((a, b) => (a.slotNo || 999) - (b.slotNo || 999));
    const letter = String.fromCharCode(64 + ((groupNo - 1) % 26) + 1);
    const advancingCount =
      poolCount === 1
        ? Math.min(list.length, finalsSlots)
        : baseAdvance + (idx < extraAdvance ? 1 : 0);

    return {
      id: `pool-${letter.toLowerCase()}`,
      groupNo,
      name: `Pool ${letter}`,
      squadCount: list.length,
      advancingCount,
      matchesCount: 2,
      teams: list,
    };
  });
}
