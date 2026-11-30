import { Router } from 'express';
import multer from 'multer';
import { requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createEventSchema, createPollSchema } from '../validators/schemas.js';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { Team, TeamMember } from '../models/Team.js';
import { Match, MatchResult } from '../models/Match.js';
import { Poll, PollOption, PollVote } from '../models/Poll.js';
import { AuditLog } from '../models/Announcement.js';
import { recordAudit } from '../services/auditService.js';
import { calculateMatchScore, recomputeEventLeaderboard } from '../services/scoringService.js';
import { parseExcelBuffer, commitImportedTeams } from '../services/importService.js';
import { slugify } from '../utils/slugify.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const router = Router();
router.use(requireAdmin);

router.get('/dashboard', async (_req, res, next) => {
  try {
    const [
      totalEvents,
      activeEvents,
      totalTeams,
      pendingRegistrations,
      totalVotes,
      recentAudit,
      pendingQueue,
    ] = await Promise.all([
      Event.countDocuments(),
      Event.countDocuments({ status: { $in: ['registration_open', 'live'] } }),
      Team.countDocuments(),
      Registration.countDocuments({ status: 'pending' }),
      PollVote.countDocuments(),
      AuditLog.find().sort({ createdAt: -1 }).limit(8).populate('actorId', 'displayName email').lean(),
      Registration.find({ status: 'pending' })
        .sort({ submittedAt: 1 })
        .limit(10)
        .populate('eventId', 'title slug')
        .populate('teamId', 'name tag region')
        .lean(),
    ]);

    return res.json({
      kpis: {
        totalEvents,
        activeEvents,
        totalTeams,
        pendingRegistrations,
        totalVotes,
      },
      pendingQueue,
      recentAudit,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/events', async (_req, res, next) => {
  try {
    const events = await Event.find().sort({ createdAt: -1 }).lean();
    return res.json({ events });
  } catch (error) {
    next(error);
  }
});

router.post('/events', validateBody(createEventSchema), async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const baseSlug = slugify(data.slug || data.title) || `event-${Date.now()}`;
    const existing = await Event.findOne({ slug: baseSlug });
    const slug = existing ? `${baseSlug}-${Math.floor(100 + Math.random() * 900)}` : baseSlug;

    const event = await Event.create({
      ...data,
      slug,
      startsAt: new Date(data.startsAt),
      endsAt: data.endsAt ? new Date(data.endsAt) : null,
    });

    await recordAudit({
      actorId: req.user._id,
      action: 'CREATE_EVENT',
      entity: 'Event',
      entityId: event._id,
      after: { title: event.title, slug: event.slug, status: event.status },
    });

    return res.status(201).json({ event });
  } catch (error) {
    next(error);
  }
});

router.patch('/events/:id', async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    const before = { status: event.status, title: event.title };
    Object.assign(event, req.body);
    await event.save();

    await recordAudit({
      actorId: req.user._id,
      action: 'UPDATE_EVENT',
      entity: 'Event',
      entityId: event._id,
      before,
      after: { status: event.status, title: event.title },
    });

    return res.json({ event });
  } catch (error) {
    next(error);
  }
});

router.get('/registrations', async (req, res, next) => {
  try {
    const { status, eventId } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (eventId) filter.eventId = eventId;

    const registrations = await Registration.find(filter)
      .sort({ submittedAt: -1 })
      .limit(100)
      .populate('eventId', 'title slug slots')
      .populate('teamId', 'name tag slug region')
      .populate('userId', 'email displayName')
      .lean();

    return res.json({ registrations });
  } catch (error) {
    next(error);
  }
});

router.post('/registrations/:id/decision', async (req, res, next) => {
  try {
    const { decision, rejectReason } = req.body;
    if (!['approved', 'rejected', 'waitlist'].includes(decision)) {
      return res.status(400).json({ error: 'Invalid decision' });
    }

    const registration = await Registration.findById(req.params.id);
    if (!registration) {
      return res.status(404).json({ error: 'Registration not found' });
    }

    const before = { status: registration.status };
    registration.status = decision;
    registration.reviewedBy = req.user._id;
    registration.reviewedAt = new Date();
    registration.rejectReason = decision === 'rejected' ? rejectReason || '' : '';

    if (decision === 'approved' && !registration.slotNo) {
      const approvedCount = await Registration.countDocuments({
        eventId: registration.eventId,
        status: 'approved',
      });
      registration.slotNo = approvedCount + 1;
    }

    await registration.save();

    await recordAudit({
      actorId: req.user._id,
      action: `REGISTRATION_${decision.toUpperCase()}`,
      entity: 'Registration',
      entityId: registration._id,
      before,
      after: { status: registration.status, slotNo: registration.slotNo },
    });

    return res.json({ registration });
  } catch (error) {
    next(error);
  }
});

router.post('/matches', async (req, res, next) => {
  try {
    const { eventId, stage, day, matchNo, map } = req.body;
    const match = await Match.create({ eventId, stage, day, matchNo, map });
    await recordAudit({
      actorId: req.user._id,
      action: 'CREATE_MATCH',
      entity: 'Match',
      entityId: match._id,
      after: { eventId, day, matchNo, map },
    });
    return res.status(201).json({ match });
  } catch (error) {
    next(error);
  }
});

router.put('/matches/:id/results', async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ error: 'Match not found' });

    const event = await Event.findById(match.eventId);
    const { results } = req.body; // [{ teamId, placement, kills, proofUrl }]
    if (!Array.isArray(results)) {
      return res.status(400).json({ error: 'results array is required' });
    }

    const placements = results.map((r) => Number(r.placement));
    if (new Set(placements).size !== placements.length) {
      return res.status(400).json({ error: 'Placements must be unique within a match.' });
    }

    for (const r of results) {
      const scores = calculateMatchScore(r.placement, r.kills, event?.scoringConfig);
      await MatchResult.findOneAndUpdate(
        { matchId: match._id, teamId: r.teamId },
        {
          matchId: match._id,
          teamId: r.teamId,
          placement: Number(r.placement),
          kills: Number(r.kills || 0),
          placementPoints: scores.placementPoints,
          killPoints: scores.killPoints,
          points: scores.totalPoints,
          proofUrl: r.proofUrl || '',
        },
        { upsert: true, new: true }
      );
    }

    await recordAudit({
      actorId: req.user._id,
      action: 'UPDATE_MATCH_RESULTS',
      entity: 'Match',
      entityId: match._id,
      after: { count: results.length },
    });

    return res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

router.post('/matches/:id/publish', async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ error: 'Match not found' });

    match.status = 'published';
    match.publishedAt = new Date();
    await match.save();

    const rows = await recomputeEventLeaderboard(match.eventId, 'overall');
    await recomputeEventLeaderboard(match.eventId, `day-${match.day}`);

    await recordAudit({
      actorId: req.user._id,
      action: 'PUBLISH_MATCH',
      entity: 'Match',
      entityId: match._id,
      after: { publishedAt: match.publishedAt },
    });

    return res.json({ match, leaderboardRows: rows.length });
  } catch (error) {
    next(error);
  }
});

router.post('/polls', validateBody(createPollSchema), async (req, res, next) => {
  try {
    const { options, ...pollData } = req.validatedBody;
    const poll = await Poll.create({
      ...pollData,
      endsAt: new Date(pollData.endsAt),
    });

    const createdOptions = await PollOption.insertMany(
      options.map((label) => ({ pollId: poll._id, label }))
    );

    await recordAudit({
      actorId: req.user._id,
      action: 'CREATE_POLL',
      entity: 'Poll',
      entityId: poll._id,
      after: { question: poll.question },
    });

    return res.status(201).json({ poll, options: createdOptions });
  } catch (error) {
    next(error);
  }
});

router.patch('/polls/:id', async (req, res, next) => {
  try {
    const poll = await Poll.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!poll) return res.status(404).json({ error: 'Poll not found' });

    await recordAudit({
      actorId: req.user._id,
      action: 'UPDATE_POLL',
      entity: 'Poll',
      entityId: poll._id,
      after: req.body,
    });

    return res.json({ poll });
  } catch (error) {
    next(error);
  }
});

router.get('/audit-log', async (_req, res, next) => {
  try {
    const logs = await AuditLog.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('actorId', 'displayName email')
      .lean();
    return res.json({ logs });
  } catch (error) {
    next(error);
  }
});

// --- Excel / CSV Import & Auto-Pool Routes ---

router.post('/forms/import', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload an .xlsx, .xls, or .csv file.' });
    }
    const teamsPerPool = Number(req.body?.teamsPerPool) || 12;
    const preview = parseExcelBuffer(req.file.buffer, { teamsPerPool });
    return res.json(preview);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    next(error);
  }
});

router.post('/forms/import/commit', async (req, res, next) => {
  try {
    const { eventId, teams, createPredictionPoll } = req.body;
    if (!Array.isArray(teams) || teams.length === 0) {
      return res.status(400).json({ error: 'No teams provided to commit.' });
    }

    const event = eventId ? await Event.findById(eventId) : null;
    const result = await commitImportedTeams({
      event,
      adminUser: req.user,
      teams,
      createPredictionPoll: Boolean(createPredictionPoll),
    });

    await recordAudit({
      actorId: req.user._id,
      action: 'IMPORT_TEAMS_COMMIT',
      entity: 'Team',
      entityId: event?._id || '',
      after: {
        importedCount: result.created.length,
        createdPoll: result.createdPoll,
      },
    });

    return res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

router.get('/teams', async (_req, res, next) => {
  try {
    const teams = await Team.find().sort({ groupNo: 1, seed: 1, createdAt: -1 }).lean();
    const members = await TeamMember.find()
      .populate('playerId', 'ign ffUid role')
      .lean();

    const rosterMap = new Map();
    for (const m of members) {
      if (!m.playerId) continue;
      const tid = m.teamId.toString();
      if (!rosterMap.has(tid)) rosterMap.set(tid, []);
      rosterMap.get(tid).push({
        ign: m.playerId.ign,
        ffUid: m.playerId.ffUid,
        role: m.role || m.playerId.role,
        isSub: m.isSub,
      });
    }

    return res.json({
      teams: teams.map((t) => ({
        ...t,
        id: t._id.toString(),
        roster: rosterMap.get(t._id.toString()) || [],
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/teams', async (req, res, next) => {
  try {
    const { eventId, teamName, teamTag, region, leaderName, groupNo, slotNo, players } = req.body;
    if (!teamName || !teamTag) {
      return res.status(400).json({ error: 'teamName and teamTag are required.' });
    }
    const event = eventId ? await Event.findById(eventId) : null;
    const result = await commitImportedTeams({
      event,
      adminUser: req.user,
      teams: [
        {
          teamName,
          teamTag,
          region: region || 'India',
          leaderName: leaderName || '',
          groupNo: Number(groupNo) || 1,
          slotNo: Number(slotNo) || 1,
          poolName: `Pool ${String.fromCharCode(64 + (Number(groupNo) || 1))}`,
          players: Array.isArray(players) ? players : [],
        },
      ],
      createPredictionPoll: false,
    });

    await recordAudit({
      actorId: req.user._id,
      action: 'MANUAL_CREATE_TEAM',
      entity: 'Team',
      entityId: result.created[0]?.teamId || '',
      after: { teamName, teamTag, groupNo },
    });

    return res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

export default router;
