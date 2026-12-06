import mongoose from 'mongoose';

const pollSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      default: null,
      index: true,
    },
    type: {
      type: String,
      enum: ['single', 'multiple', 'rating', 'prediction', 'mvp', 'yes_no'],
      default: 'single',
    },
    question: {
      type: String,
      required: true,
      trim: true,
      maxlength: 240,
    },
    maxChoices: {
      type: Number,
      default: 1,
      min: 1,
    },
    startsAt: {
      type: Date,
      default: Date.now,
    },
    endsAt: {
      type: Date,
      required: true,
    },
    resultVisibility: {
      type: String,
      enum: ['live', 'after_vote', 'after_close'],
      default: 'live',
    },
    pinned: {
      type: Boolean,
      default: false,
    },
    closedEarly: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const pollOptionSchema = new mongoose.Schema(
  {
    pollId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Poll',
      required: true,
      index: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      default: null,
    },
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      default: null,
    },
    votesCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

const pollVoteSchema = new mongoose.Schema(
  {
    pollId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Poll',
      required: true,
    },
    optionIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'PollOption',
        required: true,
      },
    ],
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    voterKey: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

pollVoteSchema.index(
  { pollId: 1, voterKey: 1 },
  { unique: true, partialFilterExpression: { voterKey: { $type: 'string' } } }
);

export const Poll = mongoose.models.Poll || mongoose.model('Poll', pollSchema);
export const PollOption =
  mongoose.models.PollOption || mongoose.model('PollOption', pollOptionSchema);
export const PollVote = mongoose.models.PollVote || mongoose.model('PollVote', pollVoteSchema);
