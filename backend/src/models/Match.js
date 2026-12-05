import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    stage: {
      type: String,
      default: 'Finals',
      trim: true,
    },
    day: {
      type: Number,
      default: 1,
      min: 1,
    },
    matchNo: {
      type: Number,
      required: true,
      min: 1,
    },
    map: {
      type: String,
      default: 'Bermuda',
      trim: true,
    },
    groupNo: {
      type: Number,
      default: null,
    },
    status: {
      type: String,
      enum: ['scheduled', 'live', 'published'],
      default: 'scheduled',
    },
    publishedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

matchSchema.index({ eventId: 1, day: 1, matchNo: 1, groupNo: 1 }, { unique: true });

const matchResultSchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: true,
      index: true,
    },
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: true,
      index: true,
    },
    placement: {
      type: Number,
      required: true,
      min: 1,
    },
    kills: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    placementPoints: {
      type: Number,
      default: 0,
    },
    killPoints: {
      type: Number,
      default: 0,
    },
    points: {
      type: Number,
      default: 0,
    },
    damage: {
      type: Number,
      default: 0,
      min: 0,
    },
    playerStats: [
      {
        playerId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Player',
          default: null,
        },
        ign: { type: String, default: '' },
        ffUid: { type: String, default: '' },
        kills: { type: Number, default: 0, min: 0 },
        damage: { type: Number, default: 0, min: 0 },
      },
    ],
    proofUrl: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

matchResultSchema.index({ matchId: 1, teamId: 1 }, { unique: true });

const leaderboardSnapshotSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    scope: {
      type: String,
      default: 'overall',
      index: true,
    },
    computedAt: {
      type: Date,
      default: Date.now,
    },
    rows: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
  },
  { timestamps: true }
);

leaderboardSnapshotSchema.index({ eventId: 1, scope: 1 }, { unique: true });

export const Match = mongoose.models.Match || mongoose.model('Match', matchSchema);
export const MatchResult =
  mongoose.models.MatchResult || mongoose.model('MatchResult', matchResultSchema);
export const LeaderboardSnapshot =
  mongoose.models.LeaderboardSnapshot ||
  mongoose.model('LeaderboardSnapshot', leaderboardSnapshotSchema);
