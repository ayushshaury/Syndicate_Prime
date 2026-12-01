import { Router } from 'express';
import { Event } from '../models/Event.js';
import { LeaderboardSnapshot } from '../models/Match.js';
import { computeEventTopPlayers } from '../services/scoringService.js';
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

    const snapshot = await LeaderboardSnapshot.findOne({
      eventId: event._id,
      scope: String(scope),
    }).lean();

    const topPlayers = await computeEventTopPlayers(event._id, scope, 10);

    return res.json({
      event: {
        id: event._id.toString(),
        title: event.title,
        slug: event.slug,
        status: event.status,
      },
      events: activeEvents.map((e) => ({
        id: e._id.toString(),
        title: e.title,
        slug: e.slug,
        status: e.status,
      })),
      scope,
      computedAt: snapshot?.computedAt || null,
      rows: snapshot?.rows || [],
      topPlayers,
      dbConnected: true,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
