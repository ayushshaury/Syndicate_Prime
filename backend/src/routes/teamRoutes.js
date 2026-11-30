import { Router } from 'express';
import { Team, TeamMember } from '../models/Team.js';
import { isDatabaseConnected } from '../config/db.js';

const router = Router();

router.get('/teams', async (req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      return res.json({ teams: [], dbConnected: false });
    }

    const { search } = req.query;
    const filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: String(search), $options: 'i' } },
        { tag: { $regex: String(search), $options: 'i' } },
      ];
    }

    const teams = await Team.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    return res.json({
      teams: teams.map((t) => ({ ...t, id: t._id.toString() })),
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

    const team = await Team.findOne({ slug: req.params.slug }).lean();
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    const members = await TeamMember.find({ teamId: team._id })
      .populate('playerId', 'ign ffUid role photoUrl')
      .lean();

    return res.json({
      team: {
        ...team,
        id: team._id.toString(),
        roster: members
          .filter((m) => m.playerId)
          .map((m) => ({
            id: m.playerId._id.toString(),
            ign: m.playerId.ign,
            ffUid: m.playerId.ffUid,
            role: m.role || m.playerId.role,
            isSub: m.isSub,
            photoUrl: m.playerId.photoUrl,
          })),
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
