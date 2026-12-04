import { Router } from 'express';
import { Team, TeamMember } from '../models/Team.js';
import { MatchResult } from '../models/Match.js';
import { isDatabaseConnected } from '../config/db.js';
import {
  ensureDominationSeriesEvent,
  getEventTeamCards,
} from '../services/dominationService.js';

const router = Router();

router.get('/teams', async (req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      return res.json({ teams: [], teamsPublished: false, dbConnected: false });
    }

    const event = await ensureDominationSeriesEvent();
    let teams = await getEventTeamCards(event._id, { includeUnpublished: false });

    const { search } = req.query;
    if (search) {
      const q = String(search).trim().toLowerCase();
      teams = teams.filter(
        (t) =>
          (t.name || '').toLowerCase().includes(q) ||
          (t.tag || '').toLowerCase().includes(q) ||
          (t.leaderName || '').toLowerCase().includes(q)
      );
    }

    return res.json({
      teams,
      teamsPublished: teams.length > 0,
      dbConnected: true,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/teams/:slug', async (req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      return res.status(404).json({ error: 'Team not found', dbConnected: false });
    }

    const team = await Team.findOne({ slug: req.params.slug, isPublished: true }).lean();
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    const members = await TeamMember.find({ teamId: team._id })
      .populate('playerId', 'ign ffUid role photoUrl totalKills totalDamage matchesPlayed')
      .lean();

    const teamResults = await MatchResult.find({ teamId: team._id })
      .populate('matchId', 'day matchNo map stage status')
      .sort({ createdAt: -1 })
      .lean();

    const publishedResults = teamResults.filter(
      (r) => r.matchId && r.matchId.status === 'published'
    );

    const teamStats = publishedResults.reduce(
      (acc, r) => {
        acc.matchesPlayed += 1;
        if (r.placement === 1) acc.booyahs += 1;
        acc.totalKills += r.kills || 0;
        acc.totalDamage += r.damage || 0;
        acc.totalPoints += r.points || 0;
        return acc;
      },
      { matchesPlayed: 0, booyahs: 0, totalKills: 0, totalDamage: 0, totalPoints: 0 }
    );

    return res.json({
      team: {
        ...team,
        id: team._id.toString(),
        stats: teamStats,
        recentMatches: publishedResults.map((r) => ({
          matchNo: r.matchId.matchNo,
          day: r.matchId.day,
          map: r.matchId.map,
          stage: r.matchId.stage,
          placement: r.placement,
          kills: r.kills || 0,
          damage: r.damage || 0,
          points: r.points || 0,
          playerStats: r.playerStats || [],
        })),
        roster: members
          .filter((m) => m.playerId)
          .map((m) => ({
            id: m.playerId._id.toString(),
            ign: m.playerId.ign,
            ffUid: m.playerId.ffUid,
            role: m.role || m.playerId.role,
            isSub: m.isSub,
            photoUrl: m.playerId.photoUrl,
            totalKills: m.playerId.totalKills || 0,
            totalDamage: m.playerId.totalDamage || 0,
            matchesPlayed: m.playerId.matchesPlayed || 0,
          })),
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
