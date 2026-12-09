import { Router } from 'express';
import multer from 'multer';
import { requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createEventSchema, createPollSchema } from '../validators/schemas.js';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { Team, Player, TeamMember } from '../models/Team.js';
import { Match, MatchResult, LeaderboardSnapshot } from '../models/Match.js';
import { Poll, PollOption, PollVote } from '../models/Poll.js';
import { AuditLog } from '../models/Announcement.js';
import { recordAudit } from '../services/auditService.js';
import {
  buildPoolLeaderboards,
  calculateMatchScore,
  computeEventTopPlayers,
  recomputeAllEventScopes,
  recomputeEventLeaderboard,
  recomputePlayerCareerStats,
  syncEventResultsWithTeams,
} from '../services/scoringService.js';
import {
  analyzeMatchScreenshot,
  getOcrStatus,
} from '../services/screenshotAnalysisService.js';
import { parseExcelBuffer, commitImportedTeams } from '../services/importService.js';
import {
  DOMINATION_SERIES_SLUG,
  ensureDominationSeriesEvent,
  getEventTeamCards,
  groupTeamCardsIntoPools,
  poolLabelFromGroupNo,
  serializeEvent,
} from '../services/dominationService.js';
import { normalizeTeamName, slugify } from '../utils/slugify.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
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
    await ensureDominationSeriesEvent();
    const events = await Event.find().sort({ createdAt: -1 }).lean();
    return res.json({ events: events.map(serializeEvent) });
  } catch (error) {
    next(error);
  }
});

async function buildEventWorkspaceResponse(eventDoc) {
  await syncEventResultsWithTeams(eventDoc._id);

  const event = serializeEvent(eventDoc);
  const teams = await getEventTeamCards(eventDoc._id, { includeUnpublished: true });
  const pools = groupTeamCardsIntoPools(teams, { finalsSlots: 12 });

  const matches = await Match.find({ eventId: eventDoc._id })
    .sort({ day: 1, matchNo: 1 })
    .lean();
  const matchIds = matches.map((m) => m._id);
  const allResults = await MatchResult.find({ matchId: { $in: matchIds } }).lean();

  const [snapOverall, snapDay1, snapDay2, topPlayers, topPlayersDay1, topPlayersDay2, eventPolls] =
    await Promise.all([
      LeaderboardSnapshot.findOne({ eventId: eventDoc._id, scope: 'overall' }).lean(),
      LeaderboardSnapshot.findOne({ eventId: eventDoc._id, scope: 'day-1' }).lean(),
      LeaderboardSnapshot.findOne({ eventId: eventDoc._id, scope: 'day-2' }).lean(),
      computeEventTopPlayers(eventDoc._id, 'overall', 10),
      computeEventTopPlayers(eventDoc._id, 'day-1', 10),
      computeEventTopPlayers(eventDoc._id, 'day-2', 10),
      Poll.find({ eventId: eventDoc._id }).sort({ pinned: -1, createdAt: -1 }).lean(),
    ]);

  const pollIds = eventPolls.map((p) => p._id);
  const pollOptions = await PollOption.find({ pollId: { $in: pollIds } }).lean();

  const polls = eventPolls.map((p) => {
    const pid = p._id.toString();
    const opts = pollOptions.filter((o) => o.pollId.toString() === pid);
    const totalVotes = opts.reduce((s, o) => s + (o.votesCount || 0), 0);
    return {
      ...p,
      id: pid,
      totalVotes,
      isClosed: Boolean(p.closedEarly || new Date(p.endsAt) < new Date()),
      options: opts.map((o) => ({
        id: o._id.toString(),
        label: o.label,
        votesCount: o.votesCount || 0,
        percentage: totalVotes > 0 ? Math.round(((o.votesCount || 0) / totalVotes) * 100) : 0,
      })),
    };
  });

  const [poolOverall, poolDay1] = await Promise.all([
    buildPoolLeaderboards(eventDoc._id, snapOverall?.rows || [], { minPools: 3, advancingCount: 4 }),
    buildPoolLeaderboards(eventDoc._id, snapDay1?.rows || [], { minPools: 3, advancingCount: 4 }),
  ]);
  const day2Rows = snapDay2?.rows || [];
  const poolDay2 = [
    {
      id: 'grand-finals',
      groupNo: 1,
      poolName: 'Grand Finals',
      advancingCount: 3,
      squadCount: Math.max(12, day2Rows.length),
      rows: day2Rows.map((r, idx) => ({
        ...r,
        rank: idx + 1,
        poolName: 'Grand Finals',
        qualified: idx + 1 <= 3,
      })),
    },
  ];

  return {
    event,
    teams,
    pools,
    matches: matches.map((m) => ({
      ...m,
      id: m._id.toString(),
      results: allResults
        .filter((r) => r.matchId.toString() === m._id.toString())
        .map((r) => ({ ...r, id: r._id.toString(), teamId: r.teamId.toString() })),
    })),
    snapshots: {
      overall: snapOverall?.rows || [],
      day1: snapDay1?.rows || [],
      day2: snapDay2?.rows || [],
    },
    poolSnapshots: {
      overall: poolOverall,
      day1: poolDay1,
      day2: poolDay2,
    },
    topPlayers,
    topPlayersDay1,
    topPlayersDay2,
    polls,
  };
}

router.get('/events/by-slug/:slug/workspace', async (req, res, next) => {
  try {
    let eventDoc =
      req.params.slug === DOMINATION_SERIES_SLUG
        ? await ensureDominationSeriesEvent()
        : await Event.findOne({ slug: req.params.slug });
    if (!eventDoc) {
      return res.status(404).json({ error: 'Event not found' });
    }
    const workspace = await buildEventWorkspaceResponse(eventDoc);
    return res.json(workspace);
  } catch (error) {
    next(error);
  }
});

router.get('/events/:eventId/workspace', async (req, res, next) => {
  try {
    const eventDoc = await Event.findById(req.params.eventId);
    if (!eventDoc) {
      return res.status(404).json({ error: 'Event not found' });
    }
    const workspace = await buildEventWorkspaceResponse(eventDoc);
    return res.json(workspace);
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

    return res.status(201).json({ event: serializeEvent(event) });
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
    const payload = { ...req.body };
    if (payload.startsAt) payload.startsAt = new Date(payload.startsAt);
    if (payload.endsAt) payload.endsAt = new Date(payload.endsAt);

    Object.assign(event, payload);
    await event.save();

    if (req.body.scoringConfig) {
      await Promise.all([
        recomputeEventLeaderboard(event._id, 'overall'),
        recomputeEventLeaderboard(event._id, 'day-1'),
        recomputeEventLeaderboard(event._id, 'day-2'),
      ]);
    }

    await recordAudit({
      actorId: req.user._id,
      action: 'UPDATE_EVENT',
      entity: 'Event',
      entityId: event._id,
      before,
      after: {
        status: event.status,
        title: event.title,
        teamsPublished: event.teamsPublished,
        poolsPublished: event.poolsPublished,
      },
    });

    return res.json({ event: serializeEvent(event) });
  } catch (error) {
    next(error);
  }
});

router.post('/events/:eventId/teams/publish', async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    const { isPublished = true, teamIds } = req.body;
    const regs = await Registration.find({ eventId: event._id }).select('teamId').lean();
    const eventTeamIds = regs.map((r) => r.teamId).filter(Boolean);

    const targetIds =
      Array.isArray(teamIds) && teamIds.length > 0 ? teamIds : eventTeamIds;

    if (targetIds.length > 0) {
      await Team.updateMany(
        { _id: { $in: targetIds } },
        { $set: { isPublished: Boolean(isPublished) } }
      );
    }

    const publishedCount = await Team.countDocuments({
      _id: { $in: eventTeamIds },
      isPublished: true,
    });
    event.teamsPublished = publishedCount > 0;
    await event.save();

    await recordAudit({
      actorId: req.user._id,
      action: isPublished ? 'PUBLISH_EVENT_TEAMS' : 'UNPUBLISH_EVENT_TEAMS',
      entity: 'Event',
      entityId: event._id,
      after: { isPublished: Boolean(isPublished), count: targetIds.length, publishedCount },
    });

    const teams = await getEventTeamCards(event._id, { includeUnpublished: true });
    return res.json({
      event: serializeEvent(event),
      teams,
      publishedCount,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/events/:eventId/pools/allocate', async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    const {
      mode = 'randomize',
      teamsPerPool = event.maxTeamsPerPool || 12,
      poolCount: requestedPoolCount,
      assignments,
    } = req.body;

    const regs = await Registration.find({
      eventId: event._id,
      status: { $in: ['approved', 'pending', 'waitlist'] },
    })
      .populate('teamId')
      .sort({ groupNo: 1, slotNo: 1, createdAt: 1 })
      .lean();

    if (regs.length === 0) {
      return res.status(400).json({ error: 'No registered teams found for this event.' });
    }

    if (mode === 'manual' && Array.isArray(assignments) && assignments.length > 0) {
      const slotCounters = new Map();
      await Promise.all(
        assignments.map(async (item) => {
          const groupNo = Math.max(1, Number(item.groupNo) || 1);
          const nextSlot = (slotCounters.get(groupNo) || 0) + 1;
          slotCounters.set(groupNo, nextSlot);
          const slotNo = Number(item.slotNo) || nextSlot;
          const poolName = poolLabelFromGroupNo(groupNo);

          await Promise.all([
            Registration.findOneAndUpdate(
              { eventId: event._id, teamId: item.teamId },
              {
                $set: {
                  groupNo,
                  slotNo,
                  'answers.poolName': poolName,
                },
              }
            ),
            Team.findByIdAndUpdate(item.teamId, {
              $set: { groupNo, seed: slotNo },
            }),
          ]);
        })
      );
    } else {
      const ordered = regs.filter((r) => r.teamId).slice();
      if (mode === 'randomize') {
        for (let i = ordered.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
        }
      }

      const maxPerPool = Math.max(2, Number(teamsPerPool) || 12);
      const poolCount = requestedPoolCount
        ? Math.max(1, Number(requestedPoolCount))
        : Math.max(1, Math.ceil(ordered.length / maxPerPool));

      const baseSize = Math.floor(ordered.length / poolCount);
      const extraSize = ordered.length % poolCount;

      let cursor = 0;
      const updates = [];
      for (let p = 0; p < poolCount; p += 1) {
        const size = baseSize + (p < extraSize ? 1 : 0);
        const groupNo = p + 1;
        const poolName = poolLabelFromGroupNo(groupNo);
        for (let s = 0; s < size; s += 1) {
          const reg = ordered[cursor];
          cursor += 1;
          if (!reg) break;
          const slotNo = s + 1;
          updates.push(
            Registration.findByIdAndUpdate(reg._id, {
              $set: {
                groupNo,
                slotNo,
                'answers.poolName': poolName,
              },
            }),
            Team.findByIdAndUpdate(reg.teamId._id, {
              $set: { groupNo, seed: slotNo },
            })
          );
        }
      }
      await Promise.all(updates);
      event.maxTeamsPerPool = maxPerPool;
      await event.save();
    }

    await recomputeAllEventScopes(event._id);

    await recordAudit({
      actorId: req.user._id,
      action: mode === 'randomize' ? 'RANDOMIZE_EVENT_POOLS' : 'MANUAL_UPDATE_EVENT_POOLS',
      entity: 'Event',
      entityId: event._id,
      after: { mode, teamCount: regs.length },
    });

    const teams = await getEventTeamCards(event._id, { includeUnpublished: true });
    const pools = groupTeamCardsIntoPools(teams, { finalsSlots: 12 });
    return res.json({
      event: serializeEvent(event),
      teams,
      pools,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/events/:eventId/pools/publish', async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    const { poolsPublished = true } = req.body;
    event.poolsPublished = Boolean(poolsPublished);
    await event.save();

    await recordAudit({
      actorId: req.user._id,
      action: event.poolsPublished ? 'PUBLISH_EVENT_POOLS' : 'UNPUBLISH_EVENT_POOLS',
      entity: 'Event',
      entityId: event._id,
      after: { poolsPublished: event.poolsPublished },
    });

    return res.json({ event: serializeEvent(event) });
  } catch (error) {
    next(error);
  }
});

router.post('/events/:eventId/leaderboard/publish', async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    const { leaderboardPublished = true } = req.body;
    event.leaderboardPublished = Boolean(leaderboardPublished);
    await event.save();

    await recordAudit({
      actorId: req.user._id,
      action: event.leaderboardPublished
        ? 'PUBLISH_EVENT_LEADERBOARD'
        : 'LOCK_EVENT_LEADERBOARD',
      entity: 'Event',
      entityId: event._id,
      after: { leaderboardPublished: event.leaderboardPublished },
    });

    return res.json({ event: serializeEvent(event) });
  } catch (error) {
    next(error);
  }
});

router.post('/events/:eventId/polls/publish', async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    const { pollsPublished = true } = req.body;
    event.pollsPublished = Boolean(pollsPublished);
    await event.save();

    await recordAudit({
      actorId: req.user._id,
      action: event.pollsPublished ? 'PUBLISH_EVENT_POLLS' : 'LOCK_EVENT_POLLS',
      entity: 'Event',
      entityId: event._id,
      after: { pollsPublished: event.pollsPublished },
    });

    return res.json({ event: serializeEvent(event) });
  } catch (error) {
    next(error);
  }
});

router.post('/events/:eventId/sync', async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    const regs = await Registration.find({ eventId: event._id }).select('teamId').lean();
    const eventTeamIds = regs.map((r) => r.teamId).filter(Boolean);
    const publishedCount = await Team.countDocuments({
      _id: { $in: eventTeamIds },
      isPublished: true,
    });

    event.teamsPublished = publishedCount > 0;
    await event.save();

    await Promise.all([
      recomputeEventLeaderboard(event._id, 'overall'),
      recomputeEventLeaderboard(event._id, 'day-1'),
      recomputeEventLeaderboard(event._id, 'day-2'),
    ]);

    await recordAudit({
      actorId: req.user._id,
      action: 'MANUAL_SYNC_EVENT',
      entity: 'Event',
      entityId: event._id,
      after: {
        teamsPublished: event.teamsPublished,
        poolsPublished: event.poolsPublished,
        leaderboardPublished: event.leaderboardPublished,
        pollsPublished: event.pollsPublished,
        publishedCount,
      },
    });

    return res.json({
      event: serializeEvent(event),
      publishedCount,
      syncedAt: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/events/:eventId/finals/publish', async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    await recomputeAllEventScopes(event._id);
    const snap = await LeaderboardSnapshot.findOne({ eventId: event._id, scope: 'overall' }).lean();
    const poolBoards = await buildPoolLeaderboards(event._id, snap?.rows || [], {
      minPools: 3,
      advancingCount: 4,
    });

    const finalistTeamIds = Array.from(
      new Set(
        poolBoards.flatMap((pb) =>
          (pb.rows || []).slice(0, pb.advancingCount || 4).map((r) => String(r.teamId))
        )
      )
    );

    if (finalistTeamIds.length === 0) {
      return res
        .status(400)
        .json({ error: 'No qualified teams found yet. Save match results first.' });
    }

    await Team.updateMany({ _id: { $in: finalistTeamIds } }, { $set: { isPublished: true } });

    event.teamsPublished = true;
    event.poolsPublished = true;
    event.leaderboardPublished = true;
    await event.save();

    await recordAudit({
      actorId: req.user._id,
      action: 'PUBLISH_GRAND_FINALS',
      entity: 'Event',
      entityId: event._id,
      after: { finalistCount: finalistTeamIds.length, finalistTeamIds },
    });

    return res.json({
      event: serializeEvent(event),
      finalistCount: finalistTeamIds.length,
      finalistTeamIds,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/events/:eventId/leaderboard/recompute', async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    const [overall, day1, day2, topPlayers] = await Promise.all([
      recomputeEventLeaderboard(event._id, 'overall'),
      recomputeEventLeaderboard(event._id, 'day-1'),
      recomputeEventLeaderboard(event._id, 'day-2'),
      computeEventTopPlayers(event._id, 'overall', 10),
    ]);

    return res.json({
      snapshots: { overall, day1, day2 },
      topPlayers,
    });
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

router.get('/events/:eventId/matches', async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId).lean();
    if (!event) return res.status(404).json({ error: 'Event not found' });

    const matches = await Match.find({ eventId: event._id })
      .sort({ day: 1, matchNo: 1 })
      .lean();

    const matchIds = matches.map((m) => m._id);
    const allResults = await MatchResult.find({ matchId: { $in: matchIds } }).lean();

    let teams = await getEventTeamCards(event._id, { includeUnpublished: true });
    if (teams.length === 0) {
      const allTeams = await Team.find().sort({ groupNo: 1, seed: 1, createdAt: -1 }).lean();
      const teamIds = allTeams.map((t) => t._id);
      const members = await TeamMember.find({ teamId: { $in: teamIds } })
        .populate('playerId', 'ign ffUid role totalKills totalDamage matchesPlayed')
        .lean();
      const rosterMap = new Map();
      for (const m of members) {
        if (!m.playerId) continue;
        const tid = m.teamId.toString();
        if (!rosterMap.has(tid)) rosterMap.set(tid, []);
        rosterMap.get(tid).push({
          id: m.playerId._id.toString(),
          ign: m.playerId.ign,
          ffUid: m.playerId.ffUid,
          role: m.role || m.playerId.role,
          isSub: m.isSub,
          totalKills: m.playerId.totalKills || 0,
          totalDamage: m.playerId.totalDamage || 0,
          matchesPlayed: m.playerId.matchesPlayed || 0,
        });
      }
      teams = allTeams.map((t) => ({
        id: t._id.toString(),
        name: t.name,
        tag: t.tag,
        slug: t.slug,
        region: t.region,
        leaderName: t.leaderName || '',
        isPublished: Boolean(t.isPublished),
        groupNo: t.groupNo || 1,
        poolName: poolLabelFromGroupNo(t.groupNo || 1),
        roster: rosterMap.get(t._id.toString()) || [],
      }));
    }

    const day1Snap = await LeaderboardSnapshot.findOne({
      eventId: event._id,
      scope: { $in: ['day-1', 'overall'] },
    })
      .sort({ scope: 1 })
      .lean();
    const poolBoards = await buildPoolLeaderboards(event._id, day1Snap?.rows || [], {
      minPools: 3,
      advancingCount: 4,
    });
    const finalsTeamIds = Array.from(
      new Set(
        poolBoards.flatMap((pb) =>
          (pb.rows || []).slice(0, pb.advancingCount || 4).map((r) => String(r.teamId))
        )
      )
    );

    return res.json({
      event: serializeEvent(event),
      matches: matches.map((m) => ({
        ...m,
        id: m._id.toString(),
        results: allResults
          .filter((r) => r.matchId.toString() === m._id.toString())
          .map((r) => ({ ...r, id: r._id.toString(), teamId: r.teamId.toString() })),
      })),
      teams,
      finalsTeamIds,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/matches', async (req, res, next) => {
  try {
    const { eventId, stage, day, matchNo, map, groupNo = null } = req.body;
    const normalizedGroupNo = groupNo ? Number(groupNo) : null;
    const existing = await Match.findOne({
      eventId,
      day: Number(day) || 1,
      matchNo: Number(matchNo) || 1,
      groupNo: normalizedGroupNo,
    });
    if (existing) {
      return res.json({ match: { ...existing.toObject(), id: existing._id.toString() } });
    }
    try {
      await Match.collection.dropIndex('eventId_1_day_1_matchNo_1');
    } catch {
      // Legacy index already removed or absent
    }
    const match = await Match.create({
      eventId,
      stage,
      day,
      matchNo,
      map,
      groupNo: normalizedGroupNo,
    });
    await recordAudit({
      actorId: req.user._id,
      action: 'CREATE_MATCH',
      entity: 'Match',
      entityId: match._id,
      after: { eventId, day, matchNo, map, groupNo },
    });
    return res.status(201).json({ match: { ...match.toObject(), id: match._id.toString() } });
  } catch (error) {
    next(error);
  }
});

router.post('/events/:eventId/matches/setup-qualifiers', async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    try {
      await Match.collection.dropIndex('eventId_1_day_1_matchNo_1');
    } catch {
      // Legacy index already removed or absent
    }

    const regs = await Registration.find({
      eventId: event._id,
      status: { $in: ['approved', 'pending', 'waitlist'] },
    })
      .select('groupNo')
      .lean();

    const maxGroup = regs.reduce((mx, r) => Math.max(mx, Number(r.groupNo) || 1), 3);
    const created = [];

    const qualifierMatches = [
      { matchNo: 1, map: 'Bermuda' },
      { matchNo: 2, map: 'Purgatory' },
    ];

    for (let groupNo = 1; groupNo <= maxGroup; groupNo += 1) {
      for (const qm of qualifierMatches) {
        const existing = await Match.findOne({
          eventId: event._id,
          day: 1,
          matchNo: qm.matchNo,
          groupNo,
        });
        if (!existing) {
          const match = await Match.create({
            eventId: event._id,
            stage: 'Qualifiers',
            day: 1,
            matchNo: qm.matchNo,
            map: qm.map,
            groupNo,
          });
          created.push({ ...match.toObject(), id: match._id.toString() });
        }
      }
    }

    await recordAudit({
      actorId: req.user._id,
      action: 'SETUP_QUALIFIER_MATCHES',
      entity: 'Event',
      entityId: event._id,
      after: { pools: maxGroup, createdCount: created.length },
    });

    return res.json({ createdCount: created.length, pools: maxGroup });
  } catch (error) {
    next(error);
  }
});

router.post('/events/:eventId/matches/setup-finals', async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    const finalsMaps = ['Bermuda', 'Purgatory', 'Kalahari', 'Alpine', 'NeXTerra', 'Solara'];
    const created = [];

    for (let i = 0; i < finalsMaps.length; i += 1) {
      const matchNo = i + 1;
      const map = finalsMaps[i];
      const existing = await Match.findOne({
        eventId: event._id,
        day: 2,
        matchNo,
        groupNo: null,
      });
      if (!existing) {
        const match = await Match.create({
          eventId: event._id,
          stage: 'Finals',
          day: 2,
          matchNo,
          map,
          groupNo: null,
        });
        created.push({ ...match.toObject(), id: match._id.toString() });
      }
    }

    await recordAudit({
      actorId: req.user._id,
      action: 'SETUP_FINALS_MATCHES',
      entity: 'Event',
      entityId: event._id,
      after: { createdCount: created.length, maps: finalsMaps },
    });

    return res.json({ createdCount: created.length, totalFinalsMatches: finalsMaps.length });
  } catch (error) {
    next(error);
  }
});

router.delete('/matches/:matchId', async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.matchId);
    if (!match) return res.status(404).json({ error: 'Match not found' });

    const results = await MatchResult.find({ matchId: match._id })
      .select('playerStats.playerId')
      .lean();
    const affectedPlayerIds = new Set();
    for (const r of results) {
      for (const ps of r.playerStats || []) {
        if (ps.playerId) affectedPlayerIds.add(ps.playerId.toString());
      }
    }

    await MatchResult.deleteMany({ matchId: match._id });
    await Match.findByIdAndDelete(match._id);

    if (affectedPlayerIds.size > 0) {
      await recomputePlayerCareerStats(Array.from(affectedPlayerIds));
    }
    await recomputeAllEventScopes(match.eventId);

    await recordAudit({
      actorId: req.user._id,
      action: 'DELETE_MATCH',
      entity: 'Match',
      entityId: match._id,
      after: { eventId: match.eventId, day: match.day, matchNo: match.matchNo, groupNo: match.groupNo },
    });

    return res.json({ deleted: true });
  } catch (error) {
    next(error);
  }
});

router.get('/matches/ocr-status', (_req, res) => {
  res.json(getOcrStatus());
});

router.post('/matches/analyze-screenshot', upload.single('screenshot'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please attach a match screenshot image.' });
    }
    const { teamId } = req.body;
    let roster = [];
    let teamName = req.body.teamName || '';
    let teamTag = req.body.teamTag || '';

    if (teamId) {
      const team = await Team.findById(teamId).lean();
      if (team) {
        teamName = team.name;
        teamTag = team.tag;
        const members = await TeamMember.find({ teamId: team._id })
          .populate('playerId', 'ign ffUid role')
          .lean();
        roster = members
          .filter((m) => m.playerId)
          .map((m) => ({
            id: m.playerId._id.toString(),
            ign: m.playerId.ign,
            ffUid: m.playerId.ffUid,
            role: m.role || m.playerId.role,
          }));
      }
    }

    const analysis = await analyzeMatchScreenshot({
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
      roster,
      teamName,
      teamTag,
    });

    return res.json(analysis);
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ error: error.message });
    }
    next(error);
  }
});

router.post('/matches/:id/team-result', async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ error: 'Match not found' });

    const event = await Event.findById(match.eventId);
    const {
      teamId,
      placement,
      kills,
      damage = 0,
      playerStats = [],
      proofUrl = '',
      autoPublish = true,
    } = req.body;

    if (!teamId || !placement) {
      return res.status(400).json({ error: 'teamId and placement are required.' });
    }

    const normalizedPlayers = Array.isArray(playerStats)
      ? playerStats.map((ps) => ({
          playerId: ps.playerId || null,
          ign: ps.ign || '',
          ffUid: ps.ffUid || '',
          kills: Math.max(0, Number(ps.kills || 0)),
          damage: Math.max(0, Number(ps.damage || 0)),
        }))
      : [];

    const playerKillSum = normalizedPlayers.reduce((s, p) => s + p.kills, 0);
    const playerDamageSum = normalizedPlayers.reduce((s, p) => s + p.damage, 0);
    const finalKills = Math.max(Number(kills ?? 0), playerKillSum);
    const finalDamage = Math.max(Number(damage ?? 0), playerDamageSum);

    const scores = calculateMatchScore(placement, finalKills, event?.scoringConfig);

    const result = await MatchResult.findOneAndUpdate(
      { matchId: match._id, teamId },
      {
        matchId: match._id,
        teamId,
        placement: Number(placement),
        kills: finalKills,
        damage: finalDamage,
        placementPoints: scores.placementPoints,
        killPoints: scores.killPoints,
        points: scores.totalPoints,
        playerStats: normalizedPlayers,
        proofUrl,
      },
      { upsert: true, new: true }
    );

    if (autoPublish && match.status !== 'published') {
      match.status = 'published';
      match.publishedAt = new Date();
      await match.save();
    }

    const playerIds = normalizedPlayers.map((p) => p.playerId).filter(Boolean);
    await recomputePlayerCareerStats(playerIds);

    const rows = await recomputeEventLeaderboard(match.eventId, 'overall');
    await recomputeEventLeaderboard(match.eventId, `day-${match.day}`);
    const teamStanding = rows.find((r) => r.teamId === teamId.toString()) || null;

    await recordAudit({
      actorId: req.user._id,
      action: 'SAVE_TEAM_MATCH_RESULT',
      entity: 'MatchResult',
      entityId: result._id,
      after: {
        matchId: match._id,
        teamId,
        placement: Number(placement),
        kills: finalKills,
        damage: finalDamage,
        points: scores.totalPoints,
      },
    });

    return res.json({
      result,
      match,
      leaderboardRows: rows.length,
      teamStanding,
    });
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

    const affectedPlayerIds = [];
    for (const r of results) {
      const normalizedPlayers = Array.isArray(r.playerStats)
        ? r.playerStats.map((ps) => {
            if (ps.playerId) affectedPlayerIds.push(ps.playerId);
            return {
              playerId: ps.playerId || null,
              ign: ps.ign || '',
              ffUid: ps.ffUid || '',
              kills: Math.max(0, Number(ps.kills || 0)),
              damage: Math.max(0, Number(ps.damage || 0)),
            };
          })
        : [];
      const finalKills = Math.max(
        Number(r.kills || 0),
        normalizedPlayers.reduce((s, p) => s + p.kills, 0)
      );
      const finalDamage = Math.max(
        Number(r.damage || 0),
        normalizedPlayers.reduce((s, p) => s + p.damage, 0)
      );

      const scores = calculateMatchScore(r.placement, finalKills, event?.scoringConfig);
      await MatchResult.findOneAndUpdate(
        { matchId: match._id, teamId: r.teamId },
        {
          matchId: match._id,
          teamId: r.teamId,
          placement: Number(r.placement),
          kills: finalKills,
          damage: finalDamage,
          placementPoints: scores.placementPoints,
          killPoints: scores.killPoints,
          points: scores.totalPoints,
          playerStats: normalizedPlayers,
          proofUrl: r.proofUrl || '',
        },
        { upsert: true, new: true }
      );
    }

    await recomputePlayerCareerStats(affectedPlayerIds);

    if (match.status === 'published') {
      await recomputeEventLeaderboard(match.eventId, 'overall');
      await recomputeEventLeaderboard(match.eventId, `day-${match.day}`);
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
    const { options, ...pollUpdates } = req.body || {};
    const poll = await Poll.findByIdAndUpdate(req.params.id, pollUpdates, { new: true });
    if (!poll) return res.status(404).json({ error: 'Poll not found' });

    if (Array.isArray(options)) {
      const cleaned = options
        .map((opt) =>
          typeof opt === 'string'
            ? { id: undefined, label: opt.trim() }
            : { id: opt?.id, label: String(opt?.label || '').trim() }
        )
        .filter((opt) => opt.label.length > 0);

      if (cleaned.length < 2) {
        return res.status(400).json({ error: 'A poll must have at least 2 options.' });
      }

      const existing = await PollOption.find({ pollId: poll._id }).lean();
      const existingIds = new Set(existing.map((o) => o._id.toString()));
      const keptIds = new Set();

      for (const opt of cleaned) {
        if (opt.id && existingIds.has(String(opt.id))) {
          keptIds.add(String(opt.id));
          await PollOption.findByIdAndUpdate(opt.id, { label: opt.label });
        } else {
          const created = await PollOption.create({
            pollId: poll._id,
            label: opt.label,
            votesCount: 0,
          });
          keptIds.add(created._id.toString());
        }
      }

      const removedIds = [...existingIds].filter((id) => !keptIds.has(id));
      if (removedIds.length > 0) {
        await PollOption.deleteMany({ _id: { $in: removedIds }, pollId: poll._id });
      }
    }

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

router.delete('/polls/:id', async (req, res, next) => {
  try {
    const poll = await Poll.findById(req.params.id);
    if (!poll) return res.status(404).json({ error: 'Poll not found' });

    await Promise.all([
      PollOption.deleteMany({ pollId: poll._id }),
      PollVote.deleteMany({ pollId: poll._id }),
    ]);
    await Poll.findByIdAndDelete(poll._id);

    await recordAudit({
      actorId: req.user._id,
      action: 'DELETE_POLL',
      entity: 'Poll',
      entityId: poll._id,
      before: { question: poll.question, eventId: poll.eventId },
    });

    return res.json({ deleted: true, pollId: req.params.id });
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
    const { eventId, teams, createPredictionPoll, publishImmediately = false } = req.body;
    if (!Array.isArray(teams) || teams.length === 0) {
      return res.status(400).json({ error: 'No teams provided to commit.' });
    }

    const event = eventId ? await Event.findById(eventId) : null;
    const result = await commitImportedTeams({
      event,
      adminUser: req.user,
      teams,
      createPredictionPoll: Boolean(createPredictionPoll),
      publishImmediately: Boolean(publishImmediately),
      replaceRoster: true,
    });

    if (event && publishImmediately) {
      event.teamsPublished = true;
      await event.save();
    }

    await recordAudit({
      actorId: req.user._id,
      action: 'IMPORT_TEAMS_COMMIT',
      entity: 'Team',
      entityId: event?._id || '',
      after: {
        importedCount: result.created.length,
        publishImmediately: Boolean(publishImmediately),
        createdPoll: result.createdPoll,
      },
    });

    return res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

router.get('/teams', async (req, res, next) => {
  try {
    const { eventId } = req.query;
    if (eventId) {
      const teams = await getEventTeamCards(eventId, { includeUnpublished: true });
      return res.json({ teams });
    }

    const teams = await Team.find().sort({ groupNo: 1, seed: 1, createdAt: -1 }).lean();
    const members = await TeamMember.find()
      .populate('playerId', 'ign ffUid role totalKills totalDamage matchesPlayed')
      .lean();

    const rosterMap = new Map();
    for (const m of members) {
      if (!m.playerId) continue;
      const tid = m.teamId.toString();
      if (!rosterMap.has(tid)) rosterMap.set(tid, []);
      rosterMap.get(tid).push({
        id: m.playerId._id.toString(),
        ign: m.playerId.ign,
        ffUid: m.playerId.ffUid,
        role: m.role || m.playerId.role,
        isSub: Boolean(m.isSub),
        totalKills: m.playerId.totalKills || 0,
        totalDamage: m.playerId.totalDamage || 0,
        matchesPlayed: m.playerId.matchesPlayed || 0,
      });
    }

    return res.json({
      teams: teams.map((t) => ({
        ...t,
        id: t._id.toString(),
        leaderName: t.leaderName || rosterMap.get(t._id.toString())?.[0]?.ign || '',
        isPublished: Boolean(t.isPublished),
        poolName: poolLabelFromGroupNo(t.groupNo || 1),
        roster: rosterMap.get(t._id.toString()) || [],
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/teams', async (req, res, next) => {
  try {
    const {
      eventId,
      teamName,
      teamTag,
      region,
      leaderName,
      groupNo,
      slotNo,
      players,
      isPublished = false,
    } = req.body;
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
          poolName: poolLabelFromGroupNo(Number(groupNo) || 1),
          players: Array.isArray(players) ? players : [],
        },
      ],
      createPredictionPoll: false,
      publishImmediately: Boolean(isPublished),
    });

    await recordAudit({
      actorId: req.user._id,
      action: 'MANUAL_CREATE_TEAM',
      entity: 'Team',
      entityId: result.created[0]?.teamId || '',
      after: { teamName, teamTag, groupNo, isPublished: Boolean(isPublished) },
    });

    return res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

router.patch('/teams/:teamId', async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.teamId);
    if (!team) return res.status(404).json({ error: 'Team not found' });

    const {
      name,
      teamName,
      tag,
      teamTag,
      region,
      leaderName,
      groupNo,
      slotNo,
      isPublished,
      roster,
      eventId,
    } = req.body;

    const nextName = (name ?? teamName ?? team.name).trim();
    const nextTag = (tag ?? teamTag ?? team.tag).trim().toUpperCase().slice(0, 5);
    if (nextName) {
      team.name = nextName;
      team.normalizedName = normalizeTeamName(nextName);
    }
    if (nextTag) team.tag = nextTag;
    if (region !== undefined) team.region = region;
    if (leaderName !== undefined) team.leaderName = leaderName.trim();
    if (groupNo !== undefined) team.groupNo = Math.max(1, Number(groupNo) || 1);
    if (slotNo !== undefined) team.seed = Math.max(1, Number(slotNo) || 1);
    if (typeof isPublished === 'boolean') team.isPublished = isPublished;
    await team.save();

    if (Array.isArray(roster)) {
      const syncedPlayerIds = [];
      for (let idx = 0; idx < roster.slice(0, 4).length; idx += 1) {
        const p = roster[idx];
        const ign = String(p.ign || '').trim();
        if (!ign) continue;
        const ffUid =
          String(p.ffUid || '').replace(/\D/g, '') ||
          `${Date.now().toString().slice(-6)}${idx}`;
        const role = p.role || (idx === 0 ? 'IGL' : 'Flex');

        let player = p.id ? await Player.findById(p.id) : await Player.findOne({ ffUid });
        if (!player) {
          player = await Player.create({ ffUid, ign, role });
        } else {
          player.ign = ign;
          player.ffUid = ffUid;
          player.role = role;
          await player.save();
        }
        syncedPlayerIds.push(player._id);

        await TeamMember.findOneAndUpdate(
          { teamId: team._id, playerId: player._id },
          { teamId: team._id, playerId: player._id, role, isSub: false },
          { upsert: true, new: true }
        );
      }

      if (syncedPlayerIds.length > 0) {
        await TeamMember.deleteMany({
          teamId: team._id,
          playerId: { $nin: syncedPlayerIds },
        });
      }
    }

    const regFilter = eventId ? { eventId, teamId: team._id } : { teamId: team._id };
    const regPatch = {};
    if (team.groupNo) {
      regPatch.groupNo = team.groupNo;
      regPatch['answers.poolName'] = poolLabelFromGroupNo(team.groupNo);
    }
    if (team.seed) regPatch.slotNo = team.seed;
    if (leaderName !== undefined) regPatch['answers.leaderName'] = team.leaderName;
    if (Object.keys(regPatch).length > 0) {
      await Registration.updateMany(regFilter, { $set: regPatch });
    }

    if (eventId && typeof isPublished === 'boolean') {
      const regs = await Registration.find({ eventId }).select('teamId').lean();
      const ids = regs.map((r) => r.teamId).filter(Boolean);
      const publishedCount = await Team.countDocuments({
        _id: { $in: ids },
        isPublished: true,
      });
      await Event.findByIdAndUpdate(eventId, { teamsPublished: publishedCount > 0 });
    }

    // Recompute affected event leaderboards so edited team names/tags sync immediately
    const teamMatchIds = await MatchResult.find({ teamId: team._id }).distinct('matchId');
    const touchedEventIds =
      teamMatchIds.length > 0
        ? await Match.find({ _id: { $in: teamMatchIds } }).distinct('eventId')
        : [];
    const scopeIds = Array.from(
      new Set([
        ...touchedEventIds.map((id) => id.toString()),
        ...(eventId ? [String(eventId)] : []),
      ])
    );
    await Promise.all(scopeIds.map((evId) => recomputeAllEventScopes(evId)));

    await recordAudit({
      actorId: req.user._id,
      action: 'UPDATE_TEAM_CARD',
      entity: 'Team',
      entityId: team._id,
      after: {
        name: team.name,
        tag: team.tag,
        leaderName: team.leaderName,
        groupNo: team.groupNo,
        isPublished: team.isPublished,
      },
    });

    return res.json({ team: { ...team.toObject(), id: team._id.toString() } });
  } catch (error) {
    next(error);
  }
});

router.delete('/teams', async (req, res, next) => {
  try {
    const { eventId } = req.query;

    if (eventId) {
      const [regs, eventMatchIds] = await Promise.all([
        Registration.find({ eventId }).select('teamId').lean(),
        Match.find({ eventId }).distinct('_id'),
      ]);
      const teamIds = regs.map((r) => r.teamId).filter(Boolean);

      const affectedResults =
        eventMatchIds.length > 0
          ? await MatchResult.find({ matchId: { $in: eventMatchIds } })
              .select('playerStats')
              .lean()
          : [];
      const affectedPlayerIds = new Set();
      for (const r of affectedResults) {
        for (const ps of r.playerStats || []) {
          if (ps.playerId) affectedPlayerIds.add(ps.playerId.toString());
        }
      }

      await Promise.all([
        Registration.deleteMany({ eventId }),
        eventMatchIds.length > 0
          ? MatchResult.deleteMany({ matchId: { $in: eventMatchIds } })
          : Promise.resolve(),
        Event.findByIdAndUpdate(eventId, { teamsPublished: false, poolsPublished: false }),
      ]);

      // Remove Team / TeamMember records that are not registered in any other event
      for (const tid of teamIds) {
        const stillUsed = await Registration.exists({ teamId: tid });
        if (!stillUsed) {
          await Promise.all([
            TeamMember.deleteMany({ teamId: tid }),
            Team.deleteOne({ _id: tid }),
          ]);
        }
      }

      if (affectedPlayerIds.size > 0) {
        await recomputePlayerCareerStats(Array.from(affectedPlayerIds));
      }
      await recomputeAllEventScopes(eventId);

      await recordAudit({
        actorId: req.user._id,
        action: 'DELETE_ALL_EVENT_TEAMS',
        entity: 'Event',
        entityId: eventId,
        after: { deletedCount: teamIds.length },
      });

      return res.json({ deleted: true, deletedCount: teamIds.length });
    }

    const [allTeamIds, allEvents] = await Promise.all([
      Team.find().distinct('_id'),
      Event.find().distinct('_id'),
    ]);

    await Promise.all([
      MatchResult.deleteMany({}),
      Registration.deleteMany({}),
      TeamMember.deleteMany({}),
      Team.deleteMany({}),
      Event.updateMany({}, { $set: { teamsPublished: false, poolsPublished: false } }),
      Player.updateMany({}, { $set: { totalKills: 0, totalDamage: 0, matchesPlayed: 0 } }),
    ]);

    for (const eid of allEvents) {
      await recomputeAllEventScopes(eid);
    }

    await recordAudit({
      actorId: req.user._id,
      action: 'DELETE_ALL_TEAMS',
      entity: 'Team',
      entityId: '',
      after: { deletedCount: allTeamIds.length },
    });

    return res.json({ deleted: true, deletedCount: allTeamIds.length });
  } catch (error) {
    next(error);
  }
});

router.delete('/teams/:teamId', async (req, res, next) => {
  try {
    const { eventId } = req.query;
    const team = await Team.findById(req.params.teamId);
    if (!team) return res.status(404).json({ error: 'Team not found' });

    const affectedPlayerIds = new Set();

    if (eventId) {
      const eventMatchIds = await Match.find({ eventId }).distinct('_id');
      const teamResults =
        eventMatchIds.length > 0
          ? await MatchResult.find({ matchId: { $in: eventMatchIds }, teamId: team._id })
              .select('playerStats')
              .lean()
          : [];
      for (const r of teamResults) {
        for (const ps of r.playerStats || []) {
          if (ps.playerId) affectedPlayerIds.add(ps.playerId.toString());
        }
      }

      await Promise.all([
        Registration.deleteOne({ eventId, teamId: team._id }),
        eventMatchIds.length > 0
          ? MatchResult.deleteMany({ matchId: { $in: eventMatchIds }, teamId: team._id })
          : Promise.resolve(),
      ]);

      const regs = await Registration.find({ eventId }).select('teamId').lean();
      const remainingIds = regs.map((r) => r.teamId).filter(Boolean);
      const publishedCount = await Team.countDocuments({
        _id: { $in: remainingIds },
        isPublished: true,
      });
      await Event.findByIdAndUpdate(eventId, { teamsPublished: publishedCount > 0 });

      if (affectedPlayerIds.size > 0) {
        await recomputePlayerCareerStats(Array.from(affectedPlayerIds));
      }
      await recomputeAllEventScopes(eventId);
    } else {
      const [teamResults, teamRegs] = await Promise.all([
        MatchResult.find({ teamId: team._id }).select('matchId playerStats').lean(),
        Registration.find({ teamId: team._id }).select('eventId').lean(),
      ]);
      for (const r of teamResults) {
        for (const ps of r.playerStats || []) {
          if (ps.playerId) affectedPlayerIds.add(ps.playerId.toString());
        }
      }
      const matchIds = teamResults.map((r) => r.matchId);
      const matchEventIds =
        matchIds.length > 0 ? await Match.find({ _id: { $in: matchIds } }).distinct('eventId') : [];
      const touchedEventIds = Array.from(
        new Set([
          ...matchEventIds.map((id) => id.toString()),
          ...teamRegs.map((r) => r.eventId?.toString()).filter(Boolean),
        ])
      );

      await Promise.all([
        MatchResult.deleteMany({ teamId: team._id }),
        Registration.deleteMany({ teamId: team._id }),
        TeamMember.deleteMany({ teamId: team._id }),
        Team.deleteOne({ _id: team._id }),
      ]);

      if (affectedPlayerIds.size > 0) {
        await recomputePlayerCareerStats(Array.from(affectedPlayerIds));
      }
      await Promise.all(touchedEventIds.map((evId) => recomputeAllEventScopes(evId)));
    }

    await recordAudit({
      actorId: req.user._id,
      action: eventId ? 'UNLINK_EVENT_TEAM' : 'DELETE_TEAM',
      entity: 'Team',
      entityId: team._id,
      after: { name: team.name, eventId: eventId || null },
    });

    return res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

export default router;
