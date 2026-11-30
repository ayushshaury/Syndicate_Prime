import mongoose from 'mongoose';

const registrationSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'waitlist'],
      default: 'pending',
      index: true,
    },
    answers: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    conflictFlags: {
      type: [String],
      default: [],
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    rejectReason: {
      type: String,
      default: '',
    },
    slotNo: {
      type: Number,
      default: null,
    },
    groupNo: {
      type: Number,
      default: null,
    },
  },
  { timestamps: true }
);

registrationSchema.index({ eventId: 1, teamId: 1 }, { unique: true });

export const Registration =
  mongoose.models.Registration || mongoose.model('Registration', registrationSchema);
