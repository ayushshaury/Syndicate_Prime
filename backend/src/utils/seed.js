import bcrypt from 'bcryptjs';
import { connectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Event } from '../models/Event.js';
import { Team, Player, TeamMember } from '../models/Team.js';
import { Registration } from '../models/Registration.js';
import { Match, MatchResult } from '../models/Match.js';
import { Poll, PollOption } from '../models/Poll.js';
import { calculateMatchScore, recomputeEventLeaderboard } from '../services/scoringService.js';

async function seed() {
  const connected = await connectDatabase();
  if (!connected) {
    console.error('[seed] Please set MONGODB_URI in backend/.env before running seed.');
    process.exit(1);
  }

  // 1. Seed Admin User
  const adminEmail = env.adminSeedEmail.toLowerCase();
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    const passwordHash = await bcrypt.hash(env.adminSeedPassword, 12);
    admin = await User.create({
      email: adminEmail,
      passwordHash,
      role: 'admin',
      displayName: 'Syndicate Admin',
      verifiedAt: new Date(),
    });
    console.log(`[seed] Created admin user: ${adminEmail}`);
  }

  // 2. Seed Events
  const eventsData = [
    {
      slug: 'domination-series-extreme-rules',
      title: 'Domination Series: Extreme Rules Edition',
      subtitle:
        'Friday Qualifiers (Dec 4) · Sunday Grand Finale (Dec 6) · Full 4-Player Squads · 2 Pts/Kill Extreme Rules',
      status: 'registration_open',
      mode: 'squad',
      squadSize: 4,
      subsAllowed: 0,
      slots: 48,
      startsAt: new Date('2026-12-04T19:00:00+05:30'),
      endsAt: new Date('2026-12-06T22:30:00+05:30'),
      prizePool: 'Free Entry · Extreme Rules Cup',
      maps: ['Bermuda', 'Purgatory'],
      bannerUrl: '/images/event-banner-1.jpg',
      registrationUrl:
        'https://docs.google.com/forms/d/e/1FAIpQLSc9cQNcdp7LskVuM4qWlEQCyn0VAevBws8dmoawuCMa5ksgZg/viewform',
      featured: true,
      teamsPublished: false,
      poolsPublished: false,
      maxTeamsPerPool: 12,
      scoringConfig: {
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
        tieBreakers: ['totalPoints', 'kills', 'totalDamage', 'booyahs', 'placementPoints', 'lastMatchPlacement'],
      },
      rules:
        '1. Registration exclusively via official Google Form (valid student/identity number required; Team Leader added to official WhatsApp group).\n2. Full Squad mandatory: exactly 4 players, zero unregistered players allowed. Bermuda and Purgatory must be pre-downloaded.\n3. Match Format: Battle Royale groups of max 12 teams, 2 matches per group; top 12 teams advance to further rounds / Grand Finals.\n4. Extreme Rules Scoring: 15 pts Booyah, 2 points per kill. Tie-breakers: total kills, then total damage.\n5. Score Submission: Team Leader must submit end-game stats screenshot with team name within 15 minutes of match end.',
    },
    {
      slug: 'syndicate-prime-showdown-s1',
      title: 'Syndicate Prime Showdown — Season 1',
      subtitle: '48 Squads · Free to Enter · Bermuda / Purgatory / Kalahari',
      status: 'registration_open',
      mode: 'squad',
      squadSize: 4,
      subsAllowed: 2,
      slots: 48,
      startsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      prizePool: '₹50,000 Prize Pool · Free Entry',
      maps: ['Bermuda', 'Purgatory', 'Kalahari', 'Alpine'],
      bannerUrl: '/images/event-banner-1.jpg',
      featured: true,
      rules:
        '1. All players must use their registered Free Fire UID.\n2. Emulators and third-party scripts are strictly prohibited.\n3. Check-in opens 30 minutes before lobby start.',
    },
    {
      slug: 'crimson-clash-invitational',
      title: 'Crimson Clash Invitational',
      subtitle: '12 Invited & Qualified Squads · Live Finals',
      status: 'live',
      mode: 'squad',
      squadSize: 4,
      subsAllowed: 1,
      slots: 12,
      startsAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      prizePool: '₹1,00,000 Prize Pool · Free Entry',
      maps: ['Bermuda', 'Purgatory', 'Kalahari'],
      bannerUrl: '/images/event-banner-1.jpg',
      featured: true,
      teamsPublished: true,
      poolsPublished: true,
      rules: 'Standard Syndicate Prime competitive ruleset applies.',
    },
  ];

  const createdEvents = [];
  for (const ev of eventsData) {
    let doc = await Event.findOne({ slug: ev.slug });
    if (!doc) {
      doc = await Event.create(ev);
    }
    createdEvents.push(doc);
  }

  // 3. Seed Sample Teams & Leaderboard for the Live Event
  const liveEvent = createdEvents.find((e) => e.slug === 'crimson-clash-invitational') || createdEvents[0];
  const sampleTeams = [
    { name: 'Crimson Vipers', tag: 'CVP', region: 'India', kills: [11, 8], placements: [1, 3] },
    { name: 'Apex Reapers', tag: 'APR', region: 'India', kills: [9, 10], placements: [2, 1] },
    { name: 'Obsidian Nine', tag: 'OB9', region: 'India', kills: [7, 6], placements: [4, 2] },
    { name: 'Redline Syndicate', tag: 'RLS', region: 'India', kills: [8, 5], placements: [3, 5] },
    { name: 'PhantomProtocol', tag: 'PHP', region: 'India', kills: [5, 7], placements: [5, 4] },
  ];

  const teamDocs = [];
  for (let i = 0; i < sampleTeams.length; i += 1) {
    const t = sampleTeams[i];
    const slug = t.name.toLowerCase().replace(/\s+/g, '-');
    let team = await Team.findOne({ slug });
    if (!team) {
      team = await Team.create({
        name: t.name,
        normalizedName: t.name.toLowerCase(),
        tag: t.tag,
        slug,
        region: t.region,
        captainUserId: admin._id,
        leaderName: `${t.tag}_Captain`,
        isPublished: true,
      });

      const player = await Player.create({
        ffUid: `${100000000 + i}`,
        ign: `${t.tag}_Captain`,
        role: 'IGL',
      });
      await TeamMember.create({ teamId: team._id, playerId: player._id, role: 'IGL', isSub: false });
    }
    teamDocs.push({ team, ...t });

    await Registration.findOneAndUpdate(
      { eventId: liveEvent._id, teamId: team._id },
      { eventId: liveEvent._id, teamId: team._id, userId: admin._id, status: 'approved', slotNo: i + 1 },
      { upsert: true }
    );
  }

  // 4. Seed 2 Published Matches for Live Event
  for (let m = 1; m <= 2; m += 1) {
    let match = await Match.findOne({ eventId: liveEvent._id, day: 1, matchNo: m });
    if (!match) {
      match = await Match.create({
        eventId: liveEvent._id,
        stage: 'Finals',
        day: 1,
        matchNo: m,
        map: m === 1 ? 'Bermuda' : 'Purgatory',
        status: 'published',
        publishedAt: new Date(),
      });
    }
    for (const item of teamDocs) {
      const placement = item.placements[m - 1];
      const kills = item.kills[m - 1];
      const scores = calculateMatchScore(placement, kills, liveEvent.scoringConfig);
      await MatchResult.findOneAndUpdate(
        { matchId: match._id, teamId: item.team._id },
        {
          matchId: match._id,
          teamId: item.team._id,
          placement,
          kills,
          placementPoints: scores.placementPoints,
          killPoints: scores.killPoints,
          points: scores.totalPoints,
        },
        { upsert: true }
      );
    }
  }
  await recomputeEventLeaderboard(liveEvent._id, 'overall');

  // 5. Seed Sample Poll
  const existingPoll = await Poll.findOne({ pinned: true });
  if (!existingPoll) {
    const poll = await Poll.create({
      eventId: liveEvent._id,
      type: 'prediction',
      question: 'Who takes the Crimson Clash Invitational Finals?',
      endsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      resultVisibility: 'live',
      pinned: true,
    });
    await PollOption.insertMany([
      { pollId: poll._id, label: 'Crimson Vipers (CVP)', votesCount: 42 },
      { pollId: poll._id, label: 'Apex Reapers (APR)', votesCount: 38 },
      { pollId: poll._id, label: 'Obsidian Nine (OB9)', votesCount: 27 },
      { pollId: poll._id, label: 'Redline Syndicate (RLS)', votesCount: 19 },
    ]);
  }

  // 6. Seed Domination Series Poll
  const dominationEvent = createdEvents.find((e) => e.slug === 'domination-series-extreme-rules');
  if (dominationEvent) {
    const existingDomPoll = await Poll.findOne({ eventId: dominationEvent._id });
    if (!existingDomPoll) {
      const domPoll = await Poll.create({
        eventId: dominationEvent._id,
        type: 'prediction',
        question: 'Domination Series: Which squad dominates Sunday Grand Finale?',
        endsAt: new Date('2026-12-06T19:00:00+05:30'),
        resultVisibility: 'live',
        pinned: true,
      });
      await PollOption.insertMany([
        { pollId: domPoll._id, label: 'Crimson Vipers (CVP)', votesCount: 89 },
        { pollId: domPoll._id, label: 'Apex Reapers (APR)', votesCount: 74 },
        { pollId: domPoll._id, label: 'Obsidian Nine (OB9)', votesCount: 52 },
        { pollId: domPoll._id, label: 'Redline Syndicate (RLS)', votesCount: 33 },
      ]);
    }
  }

  console.log('[seed] Completed successfully.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('[seed] Failed:', err);
  process.exit(1);
});
