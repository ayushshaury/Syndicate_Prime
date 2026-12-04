import { DEFAULT_PLACEMENT_POINTS, Event } from '../models/Event.js';
import { Match, MatchResult, LeaderboardSnapshot } from '../models/Match.js';
import { Registration } from '../models/Registration.js';
import { Player, Team } from '../models/Team.js';

export function calculateMatchScore(placement, kills, scoringConfig = {}) {
  const killMultiplier = scoringConfig.killPoints ?? scoringConfig.killPoint ?? 1;
  const placementTable =
    scoringConfig.placementPoints instanceof Map
      ? Object.fromEntries(scoringConfig.placementPoints)
      : scoringConfig.placementPoints || DEFAULT_PLACEMENT_POINTS;

  const placementPts = Number(
    placementTable[String(placement)] ?? placementTable[placement] ?? 0
  );
  const killPts = Number(kills || 0) * Number(killMultiplier);
  return {
    placementPoints: placementPts,
    killPoints: killPts,
    totalPoints: placementPts + killPts,
  };
}

/**
 * Recomputes cumulative totalKills, totalDamage, and matchesPlayed on Player documents
 * from all published MatchResult records so re-saves never double-count stats.
 */
export async function recomputePlayerCareerStats(playerIds = []) {
  const uniqueIds = Array.from(
    new Set(playerIds.map((id) => (id ? id.toString() : '')).filter(Boolean))
  );
  if (uniqueIds.length === 0) return;

  const publishedMatchIds = await Match.find({ status: 'published' }).distinct('_id');
  const results = await MatchResult.find({
    matchId: { $in: publishedMatchIds },
    'playerStats.playerId': { $in: uniqueIds },
  })
    .select('playerStats')
    .lean();

  const statsMap = new Map();
  for (const pid of uniqueIds) {
    statsMap.set(pid, { totalKills: 0, totalDamage: 0, matchesPlayed: 0 });
  }

  for (const res of results) {
    for (const ps of res.playerStats || []) {
      const pid = ps.playerId ? ps.playerId.toString() : '';
      if (!pid || !statsMap.has(pid)) continue;
      const entry = statsMap.get(pid);
      entry.totalKills += Number(ps.kills || 0);
      entry.totalDamage += Number(ps.damage || 0);
      entry.matchesPlayed += 1;
    }
  }

  await Promise.all(
    Array.from(statsMap.entries()).map(([pid, st]) =>
      Player.findByIdAndUpdate(pid, {
        totalKills: st.totalKills,
        totalDamage: st.totalDamage,
        matchesPlayed: st.matchesPlayed,
      })
    )
  );
}

export async function recomputeEventLeaderboard(eventId, scope = 'overall') {
  const matchFilter = { eventId, status: 'published' };
  if (scope.startsWith('day-')) {
    const day = Number(scope.replace('day-', ''));
    if (!Number.isNaN(day)) matchFilter.day = day;
  }

  const matches = await Match.find(matchFilter).sort({ day: 1, matchNo: 1 }).lean();
  const matchMap = new Map(matches.map((m) => [m._id.toString(), m]));
  const matchIds = matches.map((m) => m._id);

  if (matchIds.length === 0) {
    await LeaderboardSnapshot.findOneAndUpdate(
      { eventId, scope },
      { eventId, scope, computedAt: new Date(), rows: [] },
      { upsert: true, new: true }
    );
    return [];
  }

  const results = await MatchResult.find({ matchId: { $in: matchIds } })
    .populate('teamId', 'name tag slug logoUrl region')
    .lean();

  const teamMap = new Map();
  for (const res of results) {
    if (!res.teamId) continue;
    const tid = res.teamId._id.toString();
    const matchInfo = matchMap.get(res.matchId.toString());

    if (!teamMap.has(tid)) {
      teamMap.set(tid, {
        teamId: tid,
        teamName: res.teamId.name,
        teamTag: res.teamId.tag,
        teamSlug: res.teamId.slug,
        logoUrl: res.teamId.logoUrl || '',
        matchesPlayed: 0,
        booyahs: 0,
        placementPoints: 0,
        killPoints: 0,
        kills: 0,
        totalDamage: 0,
        totalPoints: 0,
        lastMatchPlacement: 99,
        matchHistory: [],
      });
    }
    const row = teamMap.get(tid);
    row.matchesPlayed += 1;
    if (res.placement === 1) row.booyahs += 1;
    row.placementPoints += res.placementPoints || 0;
    row.killPoints += res.killPoints || 0;
    row.kills += res.kills || 0;
    row.totalDamage += res.damage || 0;
    row.totalPoints += res.points || 0;
    row.lastMatchPlacement = res.placement;
    row.matchHistory.push({
      matchNo: matchInfo?.matchNo || row.matchesPlayed,
      day: matchInfo?.day || 1,
      map: matchInfo?.map || 'Bermuda',
      placement: res.placement,
      kills: res.kills || 0,
      damage: res.damage || 0,
      points: res.points || 0,
      playerStats: (res.playerStats || []).map((ps) => ({
        ign: ps.ign,
        kills: ps.kills || 0,
        damage: ps.damage || 0,
      })),
    });
  }

  for (const row of teamMap.values()) {
    row.matchHistory.sort((a, b) => (a.day !== b.day ? a.day - b.day : a.matchNo - b.matchNo));
  }

  const event = await Event.findById(eventId).select('scoringConfig').lean();
  const tieOrder = event?.scoringConfig?.tieBreakers || [
    'totalPoints',
    'kills',
    'totalDamage',
    'booyahs',
    'placementPoints',
    'lastMatchPlacement',
  ];

  const rows = Array.from(teamMap.values()).sort((a, b) => {
    for (const metric of tieOrder) {
      if (metric === 'totalPoints' && b.totalPoints !== a.totalPoints) {
        return b.totalPoints - a.totalPoints;
      }
      if (metric === 'booyahs' && b.booyahs !== a.booyahs) {
        return b.booyahs - a.booyahs;
      }
      if ((metric === 'kills' || metric === 'killPoints') && b.kills !== a.kills) {
        return b.kills - a.kills;
      }
      if (metric === 'totalDamage' && b.totalDamage !== a.totalDamage) {
        return b.totalDamage - a.totalDamage;
      }
      if (metric === 'placementPoints' && b.placementPoints !== a.placementPoints) {
        return b.placementPoints - a.placementPoints;
      }
      if (metric === 'lastMatchPlacement' && a.lastMatchPlacement !== b.lastMatchPlacement) {
        return a.lastMatchPlacement - b.lastMatchPlacement;
      }
    }
    return 0;
  });

  const rankedRows = rows.map((row, index) => ({
    rank: index + 1,
    ...row,
  }));

  await LeaderboardSnapshot.findOneAndUpdate(
    { eventId, scope },
    { eventId, scope, computedAt: new Date(), rows: rankedRows },
    { upsert: true, new: true }
  );

  return rankedRows;
}

/**
 * Aggregates player kills, damage, and matches played across published matches
 * for a given event and optional scope ('overall' or 'day-N').
 */
export async function computeEventTopPlayers(eventId, scope = 'overall', limit = 10) {
  const matchFilter = { eventId, status: 'published' };
  if (String(scope).startsWith('day-')) {
    const day = Number(String(scope).replace('day-', ''));
    if (!Number.isNaN(day)) matchFilter.day = day;
  }

  const matchIds = await Match.find(matchFilter).distinct('_id');
  if (matchIds.length === 0) return [];

  const results = await MatchResult.find({ matchId: { $in: matchIds } })
    .populate('teamId', 'name tag slug')
    .lean();

  const playerAgg = new Map();
  for (const r of results) {
    for (const ps of r.playerStats || []) {
      if (!ps.ign) continue;
      const key = ps.playerId ? ps.playerId.toString() : `${r.teamId?._id || ''}:${ps.ign}`;
      if (!playerAgg.has(key)) {
        playerAgg.set(key, {
          playerId: ps.playerId ? ps.playerId.toString() : key,
          ign: ps.ign,
          teamName: r.teamId?.name || '',
          teamTag: r.teamId?.tag || '',
          teamSlug: r.teamId?.slug || '',
          kills: 0,
          damage: 0,
          matchesPlayed: 0,
        });
      }
      const entry = playerAgg.get(key);
      entry.kills += ps.kills || 0;
      entry.damage += ps.damage || 0;
      entry.matchesPlayed += 1;
    }
  }

  const ranked = Array.from(playerAgg.values())
    .sort((a, b) => (b.kills !== a.kills ? b.kills - a.kills : b.damage - a.damage))
    .slice(0, limit);

  const objectIds = ranked
    .map((p) => p.playerId)
    .filter((id) => typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id));
  const playerDocs =
    objectIds.length > 0
      ? await Player.find({ _id: { $in: objectIds } }).select('realName ign').lean()
      : [];
  const playerMap = new Map(playerDocs.map((doc) => [doc._id.toString(), doc]));

  return ranked.map((entry) => {
    const doc = playerMap.get(entry.playerId);
    return {
      ...entry,
      ign: doc?.ign || entry.ign,
      realName: doc?.realName || '',
    };
  });
}

export async function recomputeAllEventScopes(eventId) {
  await Promise.all([
    recomputeEventLeaderboard(eventId, 'overall'),
    recomputeEventLeaderboard(eventId, 'day-1'),
    recomputeEventLeaderboard(eventId, 'day-2'),
  ]);
}

/**
 * Removes MatchResult documents belonging to deleted or unlinked teams for an event
 * and guarantees LeaderboardSnapshots reflect only active teams in that event.
 */
export async function syncEventResultsWithTeams(eventId) {
  if (!eventId) return;

  const [event, matchIds, regs, snapshots] = await Promise.all([
    Event.findById(eventId).select('slug').lean(),
    Match.find({ eventId }).distinct('_id'),
    Registration.find({ eventId }).select('teamId').lean(),
    LeaderboardSnapshot.find({ eventId }).select('scope rows.teamId').lean(),
  ]);

  const regTeamIds = new Set(regs.map((r) => r.teamId?.toString()).filter(Boolean));
  const enforceRegistration = event?.slug === 'domination-series-extreme-rules' || regTeamIds.size > 0;

  if (matchIds.length === 0) {
    const hasStaleSnapshot = snapshots.some((s) => (s.rows || []).length > 0);
    if (hasStaleSnapshot) {
      await recomputeAllEventScopes(eventId);
    }
    return;
  }

  const results = await MatchResult.find({ matchId: { $in: matchIds } })
    .select('_id teamId playerStats')
    .lean();

  const candidateTeamIds = Array.from(
    new Set(results.map((r) => r.teamId?.toString()).filter(Boolean))
  );
  const existingTeams =
    candidateTeamIds.length > 0
      ? await Team.find({ _id: { $in: candidateTeamIds } }).distinct('_id')
      : [];
  const existingTeamIds = new Set(existingTeams.map((id) => id.toString()));

  const staleResultIds = [];
  const affectedPlayerIds = new Set();
  const validResultTeamIds = new Set();

  for (const r of results) {
    const tid = r.teamId?.toString();
    const isValidTeam = Boolean(tid && existingTeamIds.has(tid) && (!enforceRegistration || regTeamIds.has(tid)));
    if (!isValidTeam) {
      staleResultIds.push(r._id);
      for (const ps of r.playerStats || []) {
        if (ps.playerId) affectedPlayerIds.add(ps.playerId.toString());
      }
    } else if (tid) {
      validResultTeamIds.add(tid);
    }
  }

  if (staleResultIds.length > 0) {
    await MatchResult.deleteMany({ _id: { $in: staleResultIds } });
    if (affectedPlayerIds.size > 0) {
      await recomputePlayerCareerStats(Array.from(affectedPlayerIds));
    }
    await recomputeAllEventScopes(eventId);
    return;
  }

  const snapshotHasOrphan = snapshots.some((s) =>
    (s.rows || []).some((row) => !validResultTeamIds.has(String(row.teamId || '')))
  );
  if (snapshotHasOrphan) {
    await recomputeAllEventScopes(eventId);
  }
}
