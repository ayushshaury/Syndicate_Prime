import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    normalizedName: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    tag: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      minlength: 2,
      maxlength: 5,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    logoUrl: {
      type: String,
      default: '',
    },
    region: {
      type: String,
      default: 'India',
      trim: true,
    },
    captainUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    seed: { type: Number, default: null },
    groupNo: { type: Number, default: null },
    leaderName: {
      type: String,
      default: '',
      trim: true,
      maxlength: 80,
    },
    isPublished: {
      type: Boolean,
      default: false,
      index: true,
    },
    rosterLocked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const playerSchema = new mongoose.Schema(
  {
    ffUid: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    ign: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    realName: {
      type: String,
      default: '',
      trim: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['IGL', 'Rusher', 'Support', 'Sniper', 'Flex'],
      default: 'Flex',
    },
    dateOfBirth: {
      type: Date,
      default: null,
      select: false,
    },
    photoUrl: {
      type: String,
      default: '',
    },
    totalKills: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalDamage: {
      type: Number,
      default: 0,
      min: 0,
    },
    matchesPlayed: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

const teamMemberSchema = new mongoose.Schema(
  {
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: true,
      index: true,
    },
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['IGL', 'Rusher', 'Support', 'Sniper', 'Flex'],
      default: 'Flex',
    },
    isSub: {
      type: Boolean,
      default: false,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

teamMemberSchema.index({ teamId: 1, playerId: 1 }, { unique: true });

export const Team = mongoose.models.Team || mongoose.model('Team', teamSchema);
export const Player = mongoose.models.Player || mongoose.model('Player', playerSchema);
export const TeamMember = mongoose.models.TeamMember || mongoose.model('TeamMember', teamMemberSchema);
