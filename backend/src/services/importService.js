import * as XLSX from 'xlsx';
import { Team, Player, TeamMember } from '../models/Team.js';
import { Registration } from '../models/Registration.js';
import { Poll, PollOption } from '../models/Poll.js';
import { normalizeTeamName, slugify } from '../utils/slugify.js';

function cleanHeader(h) {
  return String(h || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');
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

function detectColumns(headers) {
  const mapping = {
    teamName: null,
    teamTag: null,
    region: null,
    leaderName: null,
    leaderContact: null,
    singleIgn: null,
    singleUid: null,
    singleRole: null,
    playerSlots: [], // [{ index, ignCol, uidCol, roleCol, isSub }]
  };

  const normalized = headers.map((h) => ({ raw: h, clean: cleanHeader(h) }));

  for (const h of normalized) {
    const c = h.clean;
    if (!mapping.teamName && /(team|squad|clan)\s*(name)?$/.test(c) && !c.includes('tag')) {
      mapping.teamName = h.raw;
    } else if (!mapping.teamTag && /(team|squad|clan)?\s*tag/.test(c)) {
      mapping.teamTag = h.raw;
    } else if (!mapping.region && /(region|server|country)/.test(c)) {
      mapping.region = h.raw;
    } else if (
      !mapping.leaderName &&
      /(group leader|team leader|leader|captain|igl)/.test(c) &&
      !/(email|phone|whatsapp|uid|contact)/.test(c)
    ) {
      mapping.leaderName = h.raw;
    } else if (
      !mapping.leaderContact &&
      /(whatsapp|phone|contact|captain email|leader email|email)/.test(c)
    ) {
      mapping.leaderContact = h.raw;
    }
  }

  // Fallback teamName match if it contains "team" or "squad"
  if (!mapping.teamName) {
    const found = normalized.find((h) => h.clean.includes('team') || h.clean.includes('squad'));
    if (found) mapping.teamName = found.raw;
  }

  // Detect numbered player columns: Player 1 / P1 / IGN 1 / UID 1 / Sub 1
  for (let i = 1; i <= 6; i += 1) {
    const isSub = i > 4;
    const subIdx = i - 4;
    const patterns = isSub
      ? [
          new RegExp(`(sub|substitute)\\s*${subIdx}`),
          new RegExp(`(player|p)\\s*${i}`),
        ]
      : [new RegExp(`(player|p)\\s*${i}`), new RegExp(`ign\\s*${i}`), new RegExp(`member\\s*${i}`)];

    let ignCol = null;
    let uidCol = null;
    let roleCol = null;

    for (const h of normalized) {
      const c = h.clean;
      const matchesSlot = patterns.some((rx) => rx.test(c)) || new RegExp(`\\b${i}\\b`).test(c);
      if (!matchesSlot) continue;

      if (c.includes('uid') || c.includes('id')) {
        if (!uidCol) uidCol = h.raw;
      } else if (c.includes('role')) {
        if (!roleCol) roleCol = h.raw;
      } else if (!ignCol) {
        ignCol = h.raw;
      }
    }

    if (ignCol || uidCol) {
      mapping.playerSlots.push({ index: i, ignCol, uidCol, roleCol, isSub });
    }
  }

  // Long format detection (1 row = 1 player)
  if (mapping.playerSlots.length === 0) {
    for (const h of normalized) {
      const c = h.clean;
      if (!mapping.singleIgn && /(ign|in game name|player name|player)/.test(c)) {
        mapping.singleIgn = h.raw;
      } else if (!mapping.singleUid && /(uid|ff uid|free fire id|player id)/.test(c)) {
        mapping.singleUid = h.raw;
      } else if (!mapping.singleRole && c.includes('role')) {
        mapping.singleRole = h.raw;
      }
    }
  }

  return mapping;
}

export function assignPoolsToTeams(teams, teamsPerPool = 12) {
  const size = Math.max(2, Number(teamsPerPool) || 12);
  return teams.map((team, idx) => {
    const groupNo = Math.floor(idx / size) + 1;
    const slotNo = (idx % size) + 1;
    const poolLetter = String.fromCharCode(64 + ((groupNo - 1) % 26) + 1);
    return {
      ...team,
      groupNo,
      slotNo,
      poolName: `Pool ${poolLetter}`,
    };
  });
}

export function parseExcelBuffer(buffer, { teamsPerPool = 12 } = {}) {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    const err = new Error('Uploaded file contains no worksheets.');
    err.status = 400;
    throw err;
  }

  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  if (!rawRows.length) {
    const err = new Error('The uploaded worksheet is empty.');
    err.status = 400;
    throw err;
  }

  const headers = Object.keys(rawRows[0]);
  const mapping = detectColumns(headers);
  const warnings = [];
  let teams = [];

  if (mapping.playerSlots.length > 0) {
    // Wide format: each row is one team
    teams = rawRows
      .map((row, rowIdx) => {
        const teamName = String(
          (mapping.teamName ? row[mapping.teamName] : '') || `Team ${rowIdx + 1}`
        ).trim();
        if (!teamName) return null;

        const rawTag = mapping.teamTag ? String(row[mapping.teamTag] || '').trim() : '';
        const teamTag = (rawTag || generateTag(teamName)).toUpperCase().slice(0, 5);
        const region = mapping.region ? String(row[mapping.region] || 'India').trim() : 'India';
        const leaderName = mapping.leaderName
          ? String(row[mapping.leaderName] || '').trim()
          : '';
        const leaderContact = mapping.leaderContact
          ? String(row[mapping.leaderContact] || '').trim()
          : '';

        const players = [];
        for (const slot of mapping.playerSlots) {
          const ign = slot.ignCol ? String(row[slot.ignCol] || '').trim() : '';
          const ffUid = slot.uidCol
            ? String(row[slot.uidCol] || '').replace(/\D/g, '')
            : '';
          const roleRaw = slot.roleCol ? String(row[slot.roleCol] || '').trim() : '';
          const role = ['IGL', 'Rusher', 'Support', 'Sniper', 'Flex'].includes(roleRaw)
            ? roleRaw
            : slot.index === 1
            ? 'IGL'
            : 'Flex';

          if (ign || ffUid) {
            players.push({
              ign: ign || `${teamTag}_P${slot.index}`,
              ffUid: ffUid || '',
              role,
              isSub: slot.isSub,
            });
          }
        }

        // If leaderName wasn't a dedicated column, use Player 1 IGN
        const resolvedLeader = leaderName || players[0]?.ign || '';
        if (leaderName && players.length > 0 && !players.some((p) => p.ign === leaderName)) {
          players[0].role = 'IGL';
        }

        return {
          tempId: `row-${rowIdx + 1}`,
          teamName,
          teamTag,
          region: region || 'India',
          leaderName: resolvedLeader,
          leaderContact,
          players,
          rowWarnings: [],
        };
      })
      .filter(Boolean);
  } else {
    // Long format: multiple rows per team
    const grouped = new Map();
    for (let i = 0; i < rawRows.length; i += 1) {
      const row = rawRows[i];
      const teamName = String(
        (mapping.teamName ? row[mapping.teamName] : '') || ''
      ).trim();
      if (!teamName) continue;

      const key = normalizeTeamName(teamName);
      if (!grouped.has(key)) {
        const rawTag = mapping.teamTag ? String(row[mapping.teamTag] || '').trim() : '';
        grouped.set(key, {
          tempId: `team-${grouped.size + 1}`,
          teamName,
          teamTag: (rawTag || generateTag(teamName)).toUpperCase().slice(0, 5),
          region: mapping.region ? String(row[mapping.region] || 'India').trim() : 'India',
          leaderName: mapping.leaderName ? String(row[mapping.leaderName] || '').trim() : '',
          leaderContact: mapping.leaderContact
            ? String(row[mapping.leaderContact] || '').trim()
            : '',
          players: [],
          rowWarnings: [],
        });
      }

      const teamEntry = grouped.get(key);
      const ign = mapping.singleIgn ? String(row[mapping.singleIgn] || '').trim() : '';
      const ffUid = mapping.singleUid
        ? String(row[mapping.singleUid] || '').replace(/\D/g, '')
        : '';
      const roleRaw = mapping.singleRole ? String(row[mapping.singleRole] || '').trim() : '';
      const role = ['IGL', 'Rusher', 'Support', 'Sniper', 'Flex'].includes(roleRaw)
        ? roleRaw
        : teamEntry.players.length === 0
        ? 'IGL'
        : 'Flex';

      if (ign || ffUid) {
        teamEntry.players.push({
          ign: ign || `${teamEntry.teamTag}_P${teamEntry.players.length + 1}`,
          ffUid,
          role,
          isSub: teamEntry.players.length >= 4,
        });
      }
      if (!teamEntry.leaderName && teamEntry.players[0]) {
        teamEntry.leaderName = teamEntry.players[0].ign;
      }
    }
    teams = Array.from(grouped.values());
  }

  // Conflict checks across parsed teams
  const seenTeamNames = new Set();
  const seenUids = new Set();
  for (const t of teams) {
    const norm = normalizeTeamName(t.teamName);
    if (seenTeamNames.has(norm)) {
      t.rowWarnings.push('Duplicate team name in sheet');
    }
    seenTeamNames.add(norm);

    if (t.players.length === 0) {
      t.rowWarnings.push('No players detected');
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
    mapping,
    totalTeams: pooledTeams.length,
    warnings,
    teams: pooledTeams,
  };
}

export async function commitImportedTeams({
  event,
  adminUser,
  teams,
  createPredictionPoll = false,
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
        groupNo: item.groupNo || 1,
        seed: item.slotNo || idx + 1,
        captainUserId: adminUser._id,
      });
    } else {
      team.groupNo = item.groupNo || team.groupNo || 1;
      team.seed = item.slotNo || team.seed || idx + 1;
      await team.save();
    }

    // Create/link players
    const players = Array.isArray(item.players) ? item.players : [];
    for (let pIdx = 0; pIdx < players.length; pIdx += 1) {
      const p = players[pIdx];
      const ign = String(p.ign || '').trim();
      if (!ign) continue;

      const ffUid =
        String(p.ffUid || '').replace(/\D/g, '') ||
        `${Date.now().toString().slice(-6)}${idx}${pIdx}`;

      let player = await Player.findOne({ ffUid });
      if (!player) {
        player = await Player.create({
          ffUid,
          ign,
          role: p.role || (pIdx === 0 ? 'IGL' : 'Flex'),
        });
      }

      await TeamMember.findOneAndUpdate(
        { teamId: team._id, playerId: player._id },
        {
          teamId: team._id,
          playerId: player._id,
          role: p.role || (pIdx === 0 ? 'IGL' : 'Flex'),
          isSub: Boolean(p.isSub || pIdx >= 4),
        },
        { upsert: true, new: true }
      );
    }

    if (event) {
      await Registration.findOneAndUpdate(
        { eventId: event._id, teamId: team._id },
        {
          eventId: event._id,
          teamId: team._id,
          userId: adminUser._id,
          status: 'approved',
          groupNo: item.groupNo || 1,
          slotNo: item.slotNo || idx + 1,
          answers: {
            leaderName: item.leaderName || '',
            leaderContact: item.leaderContact || '',
            poolName: item.poolName || 'Pool A',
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
      groupNo: item.groupNo || 1,
      slotNo: item.slotNo || idx + 1,
      poolName: item.poolName || 'Pool A',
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
