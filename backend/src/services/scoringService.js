import { DEFAULT_PLACEMENT_POINTS } from '../models/Event.js';
import { Match, MatchResult, LeaderboardSnapshot } from '../models/Match.js';

export function calculateMatchScore(placement, kills, scoringConfig = {}) {
  const killMultiplier = scoringConfig.killPoints ?? 1;
  const placementTable =
    scoringConfig.placementPoints instanceof Map
      ? Object.fromEntries(scoringConfig.placementPoints)
      : scoringConfig.placementPoints || DEFAULT_PLACEMENT_POINTS;

  const placementPts = Number(placementTable[String(placement)] ?? placementTable[placement] ?? 0);
  const killPts = Number(kills || 0) * Number(killMultiplier);
  return {
    placementPoints: placementPts,
    killPoints: killPts,
    totalPoints: placementPts + killPts,
  };
}

export async function recomputeEventLeaderboard(eventId, scope = 'overall') {
  const matchFilter = { eventId, status: 'published' };
  if (scope.startsWith('day-')) {
    const day = Number(scope.replace('day-', ''));
    if (!Number.isNaN(day)) matchFilter.day = day;
  }

  const matches = await Match.find(matchFilter).sort({ day: 1, matchNo: 1 }).lean();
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
        totalPoints: 0,
        lastMatchPlacement: 99,
      });
    }
    const row = teamMap.get(tid);
    row.matchesPlayed += 1;
    if (res.placement === 1) row.booyahs += 1;
    row.placementPoints += res.placementPoints || 0;
    row.killPoints += res.killPoints || 0;
    row.kills += res.kills || 0;
    row.totalPoints += res.points || 0;
    row.lastMatchPlacement = res.placement;
  }

  const rows = Array.from(teamMap.values()).sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.booyahs !== a.booyahs) return b.booyahs - a.booyahs;
    if (b.placementPoints !== a.placementPoints) return b.placementPoints - a.placementPoints;
    if (b.killPoints !== a.killPoints) return b.killPoints - a.killPoints;
    return a.lastMatchPlacement - b.lastMatchPlacement;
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
