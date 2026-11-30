import { Router } from 'express';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { registrationSchema } from '../validators/schemas.js';
import { processTeamRegistration } from '../services/registrationService.js';
import { isDatabaseConnected } from '../config/db.js';

const router = Router();

router.get('/events', async (req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      return res.json({ events: [], dbConnected: false });
    }

    const { status, search } = req.query;
    const filter = { status: { $ne: 'draft' } };
    if (status && status !== 'all') {
      filter.status = status;
    }
    if (search) {
      filter.title = { $regex: String(search), $options: 'i' };
    }

    const events = await Event.find(filter).sort({ startsAt: 1 }).lean();
    const counts = await Registration.aggregate([
      { $match: { status: 'approved' } },
      { $group: { _id: '$eventId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

    const enriched = events.map((e) => ({
      ...e,
      id: e._id.toString(),
      approvedTeamsCount: countMap.get(e._id.toString()) || 0,
    }));

    return res.json({ events: enriched, dbConnected: true });
  } catch (error) {
    next(error);
  }
});

router.get('/events/:slug', async (req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      return res.status(404).json({ error: 'Event not found', dbConnected: false });
    }

    const event = await Event.findOne({ slug: req.params.slug }).lean();
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const approvedRegistrations = await Registration.find({
      eventId: event._id,
      status: 'approved',
    })
      .populate('teamId', 'name tag slug logoUrl region')
      .sort({ slotNo: 1 })
      .lean();

    return res.json({
      event: {
        ...event,
        id: event._id.toString(),
        approvedTeamsCount: approvedRegistrations.length,
        teams: approvedRegistrations.map((r) => r.teamId).filter(Boolean),
      },
    });
  } catch (error) {
    next(error);
  }
});

router.post(
  '/events/:slug/register',
  requireAuth,
  validateBody(registrationSchema),
  async (req, res, next) => {
    try {
      const event = await Event.findOne({ slug: req.params.slug });
      if (!event) {
        return res.status(404).json({ error: 'Event not found' });
      }
      if (event.status !== 'registration_open') {
        return res.status(400).json({ error: 'Registration is currently closed for this event.' });
      }

      const result = await processTeamRegistration({
        event,
        user: req.user,
        payload: req.validatedBody,
      });

      return res.status(201).json({
        registration: result.registration,
        team: result.team,
        conflictFlags: result.conflictFlags,
      });
    } catch (error) {
      if (error.status) {
        return res.status(error.status).json({ error: error.message });
      }
      next(error);
    }
  }
);

router.get('/me/registrations', requireAuth, async (req, res, next) => {
  try {
    const registrations = await Registration.find({ userId: req.user._id })
      .populate('eventId', 'title slug status startsAt bannerUrl')
      .populate('teamId', 'name tag slug logoUrl')
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ registrations });
  } catch (error) {
    next(error);
  }
});

export default router;
