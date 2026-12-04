import * as XLSX from 'xlsx';
import { Team, Player, TeamMember } from '../models/Team.js';
import { Registration } from '../models/Registration.js';
import { Poll, PollOption } from '../models/Poll.js';
import { normalizeTeamName, slugify } from '../utils/slugify.js';
import { poolLabelFromGroupNo } from './dominationService.js';

const IGNORE_HEADER_PATTERNS = [
  /timestamp/,
  /student\s*id/,
  /roll\s*(no|num|number)/,
  /id\s*card/,
  /library\s*card/,
  /enrollment/,
  /college/,
  /branch/,
  /department/,
  /semester/,
  /year\s*of\s*study/,
  /whatsapp/,
  /phone/,
  /mobile/,
  /contact/,
  /email/,
  /transaction/,
  /payment/,
  /agree/,
  /consent/,
  /confirm/,
  /declaration/,
  /screenshot/,
];

function cleanHeader(h) {
  return String(h || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isIgnoredHeader(c) {
  return !c || IGNORE_HEADER_PATTERNS.some((rx) => rx.test(c));
}

function generateTag(teamName) {
  const words = String(teamName || '')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return words
      .slice(0, 4)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  }
  return (words[0] || 'TM').slice(0, 3).toUpperCase();
}

function extractSlotNumber(c) {
  if (/\b(1|1st|first|one)\b/.test(c)) return 1;
  if (/\b(2|2nd|second|two)\b/.test(c)) return 2;
  if (/\b(3|3rd|third|three)\b/.test(c)) return 3;
  if (/\b(4|4th|fourth|four)\b/.test(c)) return 4;
  return null;
}

function isUidHeader(c) {
  if (isIgnoredHeader(c)) return false;
  return /\b(uid|ff id|ffid|free fire id|freefire id|game id|player id|character id)\b/.test(c) || c === 'id';
}

function isIgnHeader(c) {
  if (isIgnoredHeader(c) || isUidHeader(c)) return false;
  return /\b(ign|in\s*game\s*name|ingame\s*name|game\s*name)\b/.test(c);
}

function isNameHeader(c) {
  if (isIgnoredHeader(c) || isUidHeader(c) || isIgnHeader(c)) return false;
  return /\b(player|member|teammate|name)\b/.test(c);
}

/**
 * Detects column indices from a raw header row (preserving exact column indices
 * even when Google Forms exports duplicate headers like "UID", "UID", "UID", "UID").
 */
function detectColumnsByIndex(headers) {
  const cleaned = headers.map((h) => cleanHeader(h));
  const usedIndices = new Set();

  let teamNameIdx = -1;
  let teamTagIdx = -1;
  let leaderNameIdx = -1;
  let leaderIgnIdx = -1;
  let leaderUidIdx = -1;

  // 1. Identify Team Name, Tag, Team Leader Name, Leader IGN & optional Leader UID
  cleaned.forEach((c, idx) => {
    if (!c || isIgnoredHeader(c)) return;
    if (teamNameIdx === -1 && /(team|squad|clan)\s*(name)?$/.test(c) && !c.includes('leader') && !c.includes('tag')) {
      teamNameIdx = idx;
      usedIndices.add(idx);
    } else if (teamTagIdx === -1 && /(team|squad|clan)?\s*tag/.test(c)) {
      teamTagIdx = idx;
      usedIndices.add(idx);
    } else if (
      /(team leader|group leader|squad leader|leader|captain|igl)/.test(c) &&
      !/(whatsapp|phone|mobile|email|contact)/.test(c)
    ) {
      if (isUidHeader(c) && leaderUidIdx === -1) {
        leaderUidIdx = idx;
        usedIndices.add(idx);
      } else if (isIgnHeader(c) && leaderIgnIdx === -1) {
        leaderIgnIdx = idx;
        usedIndices.add(idx);
      } else if (!isIgnHeader(c) && leaderNameIdx === -1) {
        leaderNameIdx = idx;
        usedIndices.add(idx);
      }
    }
  });

  if (teamNameIdx === -1) {
    const fallbackIdx = cleaned.findIndex(
      (c, idx) => !usedIndices.has(idx) && (c.includes('team') || c.includes('squad')) && !c.includes('leader')
    );
    if (fallbackIdx !== -1) {
      teamNameIdx = fallbackIdx;
      usedIndices.add(fallbackIdx);
    }
  }

  // 2. Try numbered / ordinal player slots (1..4)
  const slots = new Map();
  for (let i = 1; i <= 4; i += 1) {
    slots.set(i, { index: i, ignIdx: -1, realNameIdx: -1, uidIdx: -1 });
  }

  cleaned.forEach((c, idx) => {
    if (usedIndices.has(idx) || isIgnoredHeader(c)) return;
    const slotNo = extractSlotNumber(c);
    if (!slotNo || slotNo > 4) return;
    const slot = slots.get(slotNo);

    if (isUidHeader(c) && slot.uidIdx === -1) {
      slot.uidIdx = idx;
      usedIndices.add(idx);
    } else if (isIgnHeader(c) && slot.ignIdx === -1) {
      slot.ignIdx = idx;
      usedIndices.add(idx);
    } else if ((isNameHeader(c) || c.includes(`p${slotNo}`) || c.includes(`member ${slotNo}`)) && slot.realNameIdx === -1) {
      slot.realNameIdx = idx;
      usedIndices.add(idx);
    }
  });

  // Pair adjacent unnumbered UID columns immediately following numbered IGN/Name columns
  for (let i = 1; i <= 4; i += 1) {
    const slot = slots.get(i);
    const anchorIdx = slot.ignIdx !== -1 ? slot.ignIdx : slot.realNameIdx;
    if (anchorIdx !== -1 && slot.uidIdx === -1) {
      const nextIdx = anchorIdx + 1;
      if (nextIdx < cleaned.length && !usedIndices.has(nextIdx) && isUidHeader(cleaned[nextIdx])) {
        slot.uidIdx = nextIdx;
        usedIndices.add(nextIdx);
      }
    }
  }

  let playerSlots = Array.from(slots.values()).filter(
    (s) => s.ignIdx !== -1 || s.realNameIdx !== -1 || s.uidIdx !== -1
  );

  // If Leader has a UID and Player 1 slot was omitted (Form starts directly with Leader + Player 2..4)
  if (
    (leaderNameIdx !== -1 || leaderIgnIdx !== -1) &&
    leaderUidIdx !== -1 &&
    !playerSlots.some((s) => s.index === 1) &&
    playerSlots.length <= 3
  ) {
    playerSlots = [
      { index: 1, ignIdx: leaderIgnIdx, realNameIdx: leaderNameIdx, uidIdx: leaderUidIdx },
      ...playerSlots,
    ];
  }

  // 3. Fallback positional pairing if sheet has unnumbered repeated columns: IGN/Name, UID pairs
  if (playerSlots.length === 0) {
    const candidateNames = [];
    const candidateUids = [];
    cleaned.forEach((c, idx) => {
      if (usedIndices.has(idx) || isIgnoredHeader(c)) return;
      if (isUidHeader(c)) candidateUids.push(idx);
      else if (isNameHeader(c)) candidateNames.push(idx);
    });

    if (candidateNames.length >= 2 || candidateUids.length >= 2) {
      const pairCount = Math.min(4, Math.max(candidateNames.length, candidateUids.length));
      for (let i = 0; i < pairCount; i += 1) {
        playerSlots.push({
          index: i + 1,
          ignIdx: candidateNames[i] ?? -1,
          uidIdx: candidateUids[i] ?? -1,
        });
      }
    }
  }

  // 4. Long format fallback (1 row = 1 player)
  let singleIgnIdx = -1;
  let singleUidIdx = -1;
  if (playerSlots.length === 0) {
    cleaned.forEach((c, idx) => {
      if (usedIndices.has(idx) || isIgnoredHeader(c)) return;
      if (singleUidIdx === -1 && isUidHeader(c)) singleUidIdx = idx;
      else if (singleIgnIdx === -1 && isNameHeader(c)) singleIgnIdx = idx;
    });
  }

  return {
    headers,
    teamNameIdx,
    teamTagIdx,
    leaderNameIdx,
    leaderUidIdx,
    playerSlots: playerSlots.slice(0, 4),
    singleIgnIdx,
    singleUidIdx,
  };
}

export function assignPoolsToTeams(teams, teamsPerPool = 12) {
  const size = Math.max(2, Number(teamsPerPool) || 12);
  return teams.map((team, idx) => {
    const groupNo = Math.floor(idx / size) + 1;
    const slotNo = (idx % size) + 1;
    return {
      ...team,
      groupNo,
      slotNo,
      poolName: poolLabelFromGroupNo(groupNo),
    };
  });
}

function cellStr(row, idx) {
  if (idx < 0 || idx >= row.length) return '';
  return String(row[idx] ?? '').trim();
}

function cleanUid(val) {
  return String(val ?? '').replace(/\D/g, '');
}

export function parseExcelBuffer(buffer, { teamsPerPool = 12 } = {}) {
  const workbook = XLSX.read(buffer, { type: 'buffer', codepage: 65001 });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    const err = new Error('Uploaded file contains no worksheets.');
    err.status = 400;
    throw err;
  }

  const sheet = workbook.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  // Find the first non-trivial header row (>= 2 filled columns)
  const headerRowIdx = matrix.findIndex(
    (row) => Array.isArray(row) && row.filter((c) => String(c).trim() !== '').length >= 2
  );
  if (headerRowIdx === -1 || headerRowIdx >= matrix.length - 1) {
    const err = new Error('The uploaded worksheet is empty or missing headers.');
    err.status = 400;
    throw err;
  }

  const headers = matrix[headerRowIdx].map((h, i) => String(h || `Column ${i + 1}`).trim());
  const dataRows = matrix
    .slice(headerRowIdx + 1)
    .filter((row) => Array.isArray(row) && row.some((c) => String(c).trim() !== ''));

  if (!dataRows.length) {
    const err = new Error('The uploaded worksheet has no team rows.');
    err.status = 400;
    throw err;
  }

  const mapping = detectColumnsByIndex(headers);
  const warnings = [];
  let teams = [];

  if (mapping.playerSlots.length > 0) {
    teams = dataRows
      .map((row, rowIdx) => {
        const teamName = cellStr(row, mapping.teamNameIdx);
        if (!teamName) return null;

        const rawTag = cellStr(row, mapping.teamTagIdx);
        const teamTag = (rawTag || generateTag(teamName)).toUpperCase().slice(0, 5);
        const explicitLeader = cellStr(row, mapping.leaderNameIdx);

        const players = [];
        for (let i = 0; i < mapping.playerSlots.length; i += 1) {
          const slot = mapping.playerSlots[i];
          const rawIgn = cellStr(row, slot.ignIdx);
          const rawReal = cellStr(row, slot.realNameIdx);
          const validIgn = rawIgn && !/^n\/?a$/i.test(rawIgn) ? rawIgn : '';
          const validReal = rawReal && !/^n\/?a$/i.test(rawReal) ? rawReal : '';
          const ffUid = cleanUid(cellStr(row, slot.uidIdx));
          if (validIgn || validReal || ffUid) {
            players.push({
              ign: validIgn || validReal || `${teamTag}_P${i + 1}`,
              realName: validReal || '',
              ffUid,
              role: i === 0 ? 'IGL' : 'Flex',
              isSub: false,
            });
          }
        }

        // Guarantee up to 4 clean member slots for the Team Card
        const leaderName = explicitLeader || players[0]?.ign || '';
        if (explicitLeader && players.length > 0) {
          const leaderIdx = players.findIndex(
            (p) => p.ign.toLowerCase() === explicitLeader.toLowerCase()
          );
          if (leaderIdx >= 0) {
            players[leaderIdx].role = 'IGL';
          } else {
            players[0].role = 'IGL';
          }
        }

        return {
          tempId: `row-${rowIdx + 1}`,
          teamName,
          teamTag,
          region: 'India',
          leaderName,
          players: players.slice(0, 4),
          rowWarnings: [],
        };
      })
      .filter(Boolean);
  } else {
    // Long format fallback: group rows by Team Name (up to 4 members per squad)
    const grouped = new Map();
    for (let i = 0; i < dataRows.length; i += 1) {
      const row = dataRows[i];
      const teamName = cellStr(row, mapping.teamNameIdx);
      if (!teamName) continue;

      const key = normalizeTeamName(teamName);
      if (!grouped.has(key)) {
        const rawTag = cellStr(row, mapping.teamTagIdx);
        grouped.set(key, {
          tempId: `team-${grouped.size + 1}`,
          teamName,
          teamTag: (rawTag || generateTag(teamName)).toUpperCase().slice(0, 5),
          region: 'India',
          leaderName: cellStr(row, mapping.leaderNameIdx),
          players: [],
          rowWarnings: [],
        });
      }

      const teamEntry = grouped.get(key);
      if (teamEntry.players.length < 4) {
        const ign = cellStr(row, mapping.singleIgnIdx);
        const ffUid = cleanUid(cellStr(row, mapping.singleUidIdx));
        if (ign || ffUid) {
          teamEntry.players.push({
            ign: ign || `${teamEntry.teamTag}_P${teamEntry.players.length + 1}`,
            ffUid,
            role: teamEntry.players.length === 0 ? 'IGL' : 'Flex',
            isSub: false,
          });
        }
      }
      if (!teamEntry.leaderName && teamEntry.players[0]) {
        teamEntry.leaderName = teamEntry.players[0].ign;
      }
    }
    teams = Array.from(grouped.values());
  }

  // Conflict checks across extracted Team Cards
  const seenTeamNames = new Set();
  const seenUids = new Set();
  for (const t of teams) {
    const norm = normalizeTeamName(t.teamName);
    if (seenTeamNames.has(norm)) {
      t.rowWarnings.push('Duplicate team name in sheet');
    }
    seenTeamNames.add(norm);

    if (t.players.length < 4) {
      t.rowWarnings.push(`Only ${t.players.length}/4 members detected`);
    }
    for (const p of t.players) {
      if (!p.ffUid) {
        t.rowWarnings.push(`Missing UID for ${p.ign}`);
      } else if (seenUids.has(p.ffUid)) {
        t.rowWarnings.push(`Duplicate UID ${p.ffUid}`);
      } else {
        seenUids.add(p.ffUid);
      }
    }
    if (t.rowWarnings.length > 0) {
      warnings.push(`${t.teamName}: ${t.rowWarnings.join(', ')}`);
    }
  }

  const pooledTeams = assignPoolsToTeams(teams, teamsPerPool);

  return {
    sheetName,
    headers,
    detectedFormat: mapping.playerSlots.length > 0 ? 'wide' : 'long',
    extractedFields: ['Team Name', 'Team Leader', '4 Members (IGN + UID)'],
    mapping: {
      teamNameColumn: mapping.teamNameIdx >= 0 ? headers[mapping.teamNameIdx] : null,
      leaderNameColumn: mapping.leaderNameIdx >= 0 ? headers[mapping.leaderNameIdx] : null,
      memberColumns: mapping.playerSlots.map((s) => ({
        memberNo: s.index,
        nameColumn:
          s.ignIdx >= 0
            ? headers[s.ignIdx]
            : s.realNameIdx >= 0
            ? headers[s.realNameIdx]
            : null,
        uidColumn: s.uidIdx >= 0 ? headers[s.uidIdx] : null,
      })),
    },
    totalTeams: pooledTeams.length,
    warnings,
    teams: pooledTeams,
  };
}

/**
 * Commits extracted/edited Team Cards into MongoDB.
 * By default publishImmediately = false so live public users CANNOT see imported teams
 * until the admin explicitly publishes them.
 */
export async function commitImportedTeams({
  event,
  adminUser,
  teams,
  createPredictionPoll = false,
  publishImmediately = false,
  replaceRoster = true,
}) {
  const created = [];

  for (let idx = 0; idx < teams.length; idx += 1) {
    const item = teams[idx];
    const cleanName = String(item.teamName || '').trim();
    if (!cleanName) continue;

    const normalizedName = normalizeTeamName(cleanName);
    const cleanTag = String(item.teamTag || generateTag(cleanName))
      .trim()
      .toUpperCase()
      .slice(0, 5);
    const leaderName = String(item.leaderName || item.players?.[0]?.ign || '').trim();
    const groupNo = Number(item.groupNo) || 1;
    const slotNo = Number(item.slotNo) || idx + 1;

    let team = await Team.findOne({ normalizedName });
    if (!team) {
      let baseSlug = slugify(cleanName) || `team-${Date.now()}-${idx}`;
      const slugExists = await Team.findOne({ slug: baseSlug });
      if (slugExists) {
        baseSlug = `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`;
      }
      team = await Team.create({
        name: cleanName,
        normalizedName,
        tag: cleanTag,
        slug: baseSlug,
        region: item.region || 'India',
        leaderName,
        isPublished: Boolean(publishImmediately),
        groupNo,
        seed: slotNo,
        captainUserId: adminUser._id,
      });
    } else {
      team.name = cleanName;
      team.tag = cleanTag;
      if (leaderName) team.leaderName = leaderName;
      team.groupNo = groupNo;
      team.seed = slotNo;
      if (publishImmediately) {
        team.isPublished = true;
      }
      await team.save();
    }

    const players = Array.isArray(item.players) ? item.players.slice(0, 4) : [];
    const syncedPlayerIds = [];

    for (let pIdx = 0; pIdx < players.length; pIdx += 1) {
      const p = players[pIdx];
      const ign = String(p.ign || '').trim();
      if (!ign) continue;

      const ffUid =
        cleanUid(p.ffUid) || `${Date.now().toString().slice(-6)}${idx}${pIdx}`;
      const role = p.role || (pIdx === 0 ? 'IGL' : 'Flex');

      let player = await Player.findOne({ ffUid });
      const realName = String(p.realName || '').trim();
      if (!player) {
        player = await Player.create({
          ffUid,
          ign,
          realName,
          role,
        });
      } else {
        player.ign = ign;
        if (realName) player.realName = realName;
        player.role = role;
        await player.save();
      }
      syncedPlayerIds.push(player._id);

      await TeamMember.findOneAndUpdate(
        { teamId: team._id, playerId: player._id },
        {
          teamId: team._id,
          playerId: player._id,
          role,
          isSub: false,
        },
        { upsert: true, new: true }
      );
    }

    if (replaceRoster && syncedPlayerIds.length > 0) {
      await TeamMember.deleteMany({
        teamId: team._id,
        playerId: { $nin: syncedPlayerIds },
      });
    }

    if (event) {
      await Registration.findOneAndUpdate(
        { eventId: event._id, teamId: team._id },
        {
          eventId: event._id,
          teamId: team._id,
          userId: adminUser._id,
          status: 'approved',
          groupNo,
          slotNo,
          answers: {
            leaderName,
            poolName: item.poolName || poolLabelFromGroupNo(groupNo),
          },
          reviewedBy: adminUser._id,
          reviewedAt: new Date(),
        },
        { upsert: true, new: true }
      );
    }

    created.push({
      teamId: team._id.toString(),
      name: team.name,
      tag: team.tag,
      leaderName: team.leaderName,
      isPublished: team.isPublished,
      groupNo,
      slotNo,
      poolName: item.poolName || poolLabelFromGroupNo(groupNo),
    });
  }

  let createdPoll = null;
  if (createPredictionPoll && created.length >= 2) {
    const poll = await Poll.create({
      eventId: event?._id || null,
      type: 'prediction',
      question: event
        ? `Who will win ${event.title}?`
        : 'Who will win the upcoming Syndicate Prime Clash?',
      endsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      resultVisibility: 'live',
      pinned: true,
    });

    await PollOption.insertMany(
      created.map((t) => ({
        pollId: poll._id,
        label: `${t.name} (${t.tag})`,
        teamId: t.teamId,
      }))
    );

    createdPoll = { id: poll._id.toString(), question: poll.question, options: created.length };
  }

  return { created, createdPoll };
}
