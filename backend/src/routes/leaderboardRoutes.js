import { Router } from 'express';
import { Event } from '../models/Event.js';
import { LeaderboardSnapshot } from '../models/Match.js';
import {
  buildPoolLeaderboards,
  computeEventTopPlayers,
  syncEventResultsWithTeams,
} from '../services/scoringService.js';
import { isDatabaseConnected } from '../config/db.js';

const router = Router();

router.get('/leaderboard', async (req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      return res.json({ event: null, events: [], rows: [], topPlayers: [], dbConnected: false });
    }

    const { eventSlug, scope = 'overall' } = req.query;
    const activeEvents = await Event.find({
      status: { $in: ['live', 'completed', 'registration_open', 'registration_closed'] },
    })
      .select('_id title slug status featured startsAt')
      .sort({ featured: -1, startsAt: -1 })
      .lean();

    let event = null;
    if (eventSlug) {
      event = await Event.findOne({ slug: String(eventSlug) }).lean();
    } else if (activeEvents.length > 0) {
      const publicEventIds = activeEvents.map((e) => e._id);
      const latestPopulatedSnapshot = await LeaderboardSnapshot.findOne({
        eventId: { $in: publicEventIds },
        'rows.0': { $exists: true },
      })
        .sort({ computedAt: -1 })
        .lean();

      if (latestPopulatedSnapshot) {
        event =
          activeEvents.find(
            (e) => e._id.toString() === latestPopulatedSnapshot.eventId.toString()
          ) || null;
      }

      if (!event) {
        event =
          activeEvents.find((e) => e.slug === 'domination-series-extreme-rules') ||
          activeEvents.find((e) => e.status === 'live') ||
          activeEvents[0];
      }
    }

    if (!event) {
      return res.json({ event: null, events: [], rows: [], topPlayers: [], dbConnected: true });
    }

    await syncEventResultsWithTeams(event._id);

    const isPublished = Boolean(event.leaderboardPublished);
    const [snapshot, topPlayers] = isPublished
      ? await Promise.all([
          LeaderboardSnapshot.findOne({
            eventId: event._id,
            scope: String(scope),
          }).lean(),
          computeEventTopPlayers(event._id, scope, 10),
        ])
      : [null, []];

    const rows = snapshot?.rows || [];
    const poolLeaderboards = isPublished
      ? String(scope) === 'day-2'
        ? [
            {
              id: 'grand-finals',
              groupNo: 1,
              poolName: 'Grand Finals',
              advancingCount: 3,
              squadCount: Math.max(12, rows.length),
              rows: rows.map((r, idx) => ({
                ...r,
                rank: idx + 1,
                poolName: 'Grand Finals',
                qualified: idx + 1 <= 3,
              })),
            },
          ]
        : await buildPoolLeaderboards(event._id, rows, { minPools: 3, advancingCount: 4 })
      : [];

    return res.json({
      event: {
        id: event._id.toString(),
        title: event.title,
        slug: event.slug,
        status: event.status,
        leaderboardPublished: isPublished,
      },
      events: activeEvents.map((e) => ({
        id: e._id.toString(),
        title: e.title,
        slug: e.slug,
        status: e.status,
      })),
      scope,
      leaderboardPublished: isPublished,
      computedAt: snapshot?.computedAt || null,
      rows,
      poolLeaderboards,
      topPlayers,
      dbConnected: true,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
