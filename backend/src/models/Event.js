import mongoose from 'mongoose';

export const DEFAULT_PLACEMENT_POINTS = {
  1: 12,
  2: 9,
  3: 8,
  4: 7,
  5: 6,
  6: 5,
  7: 4,
  8: 3,
  9: 2,
  10: 1,
  11: 0,
  12: 0,
};

const eventSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    subtitle: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['draft', 'registration_open', 'registration_closed', 'live', 'completed', 'archived'],
      default: 'draft',
      index: true,
    },
    mode: {
      type: String,
      enum: ['squad', 'duo', 'solo'],
      default: 'squad',
    },
    squadSize: {
      type: Number,
      default: 4,
      min: 1,
      max: 6,
    },
    subsAllowed: {
      type: Number,
      default: 2,
      min: 0,
      max: 4,
    },
    slots: {
      type: Number,
      default: 48,
      min: 2,
    },
    registrationOpenAt: { type: Date, default: null },
    registrationCloseAt: { type: Date, default: null },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, default: null },
    prizePool: { type: String, default: 'Free to Enter' },
    prizeBreakdown: [{ rank: String, reward: String }],
    rules: { type: String, default: '' },
    schedule: [{ stage: String, dateLabel: String, details: String }],
    faq: [{ question: String, answer: String }],
    maps: [{ type: String }],
    streamUrl: { type: String, default: '' },
    registrationUrl: { type: String, default: '' },
    bannerUrl: { type: String, default: '/images/event-banner-1.jpg' },
    autoApprove: { type: Boolean, default: false },
    featured: { type: Boolean, default: false },
    teamsPublished: { type: Boolean, default: false },
    poolsPublished: { type: Boolean, default: false },
    leaderboardPublished: { type: Boolean, default: false },
    pollsPublished: { type: Boolean, default: false },
    maxTeamsPerPool: { type: Number, default: 12, min: 2, max: 48 },
    scoringConfig: {
      killPoints: { type: Number, default: 1 },
      placementPoints: {
        type: Map,
        of: Number,
        default: DEFAULT_PLACEMENT_POINTS,
      },
      tieBreakers: {
        type: [String],
        default: ['totalPoints', 'booyahs', 'placementPoints', 'killPoints', 'lastMatchPlacement'],
      },
    },
  },
  { timestamps: true }
);

export const Event = mongoose.models.Event || mongoose.model('Event', eventSchema);
