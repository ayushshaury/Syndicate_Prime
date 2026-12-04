import { Router } from 'express';
import { Poll, PollOption, PollVote } from '../models/Poll.js';
import { Event } from '../models/Event.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { votePollSchema } from '../validators/schemas.js';
import { isDatabaseConnected } from '../config/db.js';

const router = Router();

router.get('/polls', optionalAuth, async (req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      return res.json({ polls: [], dbConnected: false });
    }

    const { eventSlug } = req.query;
    let pollsPublished = false;
    const pollFilter = {};

    if (eventSlug) {
      const event = await Event.findOne({ slug: String(eventSlug) }).lean();
      if (!event || !event.pollsPublished) {
        return res.json({ polls: [], pollsPublished: false, dbConnected: true });
      }
      pollsPublished = true;
      pollFilter.eventId = event._id;
    } else {
      const publishedEvents = await Event.find({ pollsPublished: true }).select('_id').lean();
      if (publishedEvents.length === 0) {
        return res.json({ polls: [], pollsPublished: false, dbConnected: true });
      }
      pollsPublished = true;
      pollFilter.eventId = { $in: publishedEvents.map((e) => e._id) };
    }

    const polls = await Poll.find(pollFilter).sort({ pinned: -1, createdAt: -1 }).lean();
    const pollIds = polls.map((p) => p._id);

    const options = await PollOption.find({ pollId: { $in: pollIds } }).lean();
    const userVotes = req.user
      ? await PollVote.find({ pollId: { $in: pollIds }, userId: req.user._id }).lean()
      : [];

    const voteMap = new Map(userVotes.map((v) => [v.pollId.toString(), v.optionIds.map(String)]));

    const formatted = polls.map((p) => {
      const pid = p._id.toString();
      const pollOptions = options.filter((o) => o.pollId.toString() === pid);
      const totalVotes = pollOptions.reduce((sum, o) => sum + (o.votesCount || 0), 0);
      const isClosed = p.closedEarly || new Date(p.endsAt) < new Date();
      const userOptionIds = voteMap.get(pid) || [];
      const canSeeResults =
        p.resultVisibility === 'live' ||
        (p.resultVisibility === 'after_vote' && userOptionIds.length > 0) ||
        (p.resultVisibility === 'after_close' && isClosed);

      return {
        ...p,
        id: pid,
        isClosed,
        totalVotes,
        userOptionIds,
        canSeeResults,
        options: pollOptions.map((o) => ({
          id: o._id.toString(),
          label: o.label,
          votesCount: canSeeResults ? o.votesCount : null,
          percentage:
            canSeeResults && totalVotes > 0
              ? Math.round(((o.votesCount || 0) / totalVotes) * 100)
              : 0,
        })),
      };
    });

    return res.json({ polls: formatted, pollsPublished, dbConnected: true });
  } catch (error) {
    next(error);
  }
});

router.post(
  '/polls/:id/vote',
  requireAuth,
  validateBody(votePollSchema),
  async (req, res, next) => {
    try {
      const poll = await Poll.findById(req.params.id);
      if (!poll) {
        return res.status(404).json({ error: 'Poll not found' });
      }
      if (poll.closedEarly || new Date(poll.endsAt) < new Date()) {
        return res.status(400).json({ error: 'This poll is closed.' });
      }

      const { optionIds } = req.validatedBody;
      if (optionIds.length > (poll.maxChoices || 1)) {
        return res
          .status(400)
          .json({ error: `You may select at most ${poll.maxChoices || 1} option(s).` });
      }

      const existing = await PollVote.findOne({ pollId: poll._id, userId: req.user._id });
      if (existing) {
        return res.status(409).json({ error: 'You have already voted in this poll.' });
      }

      const validOptions = await PollOption.find({
        _id: { $in: optionIds },
        pollId: poll._id,
      });
      if (validOptions.length !== optionIds.length) {
        return res.status(400).json({ error: 'Invalid poll option selected.' });
      }

      await PollVote.create({
        pollId: poll._id,
        optionIds,
        userId: req.user._id,
      });

      await PollOption.updateMany(
        { _id: { $in: optionIds } },
        { $inc: { votesCount: 1 } }
      );

      return res.status(201).json({ ok: true });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
