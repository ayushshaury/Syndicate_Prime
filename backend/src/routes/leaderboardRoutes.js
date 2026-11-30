import { Router } from 'express';
import { Event } from '../models/Event.js';
import { LeaderboardSnapshot } from '../models/Match.js';
import { isDatabaseConnected } from '../config/db.js';

const router = Router();

router.get('/leaderboard', async (req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      return res.json({ event: null, rows: [], dbConnected: false });
    }

    const { eventSlug, scope = 'overall' } = req.query;
    let event = null;
    if (eventSlug) {
      event = await Event.findOne({ slug: String(eventSlug) }).lean();
    } else {
      event = await Event.findOne({ status: { $in: ['live', 'completed'] } })
        .sort({ startsAt: -1 })
        .lean();
    }

    if (!event) {
      return res.json({ event: null, rows: [], dbConnected: true });
    }

    const snapshot = await LeaderboardSnapshot.findOne({
      eventId: event._id,
      scope: String(scope),
    }).lean();

    return res.json({
      event: {
        id: event._id.toString(),
        title: event.title,
        slug: event.slug,
        status: event.status,
      },
      scope,
      computedAt: snapshot?.computedAt || null,
      rows: snapshot?.rows || [],
      dbConnected: true,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
