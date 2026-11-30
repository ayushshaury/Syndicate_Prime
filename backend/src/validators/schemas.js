import { z } from 'zod';

export const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  displayName: z.string().min(2).max(80),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const createEventSchema = z.object({
  title: z.string().min(3).max(140),
  slug: z.string().min(2).max(140).optional(),
  subtitle: z.string().max(240).optional(),
  status: z
    .enum(['draft', 'registration_open', 'registration_closed', 'live', 'completed', 'archived'])
    .optional(),
  mode: z.enum(['squad', 'duo', 'solo']).optional(),
  squadSize: z.number().int().min(1).max(6).optional(),
  subsAllowed: z.number().int().min(0).max(4).optional(),
  slots: z.number().int().min(2).max(500).optional(),
  startsAt: z.string().min(1),
  endsAt: z.string().optional(),
  prizePool: z.string().optional(),
  rules: z.string().optional(),
  streamUrl: z.string().optional(),
  bannerUrl: z.string().optional(),
  maps: z.array(z.string()).optional(),
  autoApprove: z.boolean().optional(),
  featured: z.boolean().optional(),
});

export const registrationSchema = z.object({
  teamName: z.string().min(2).max(80),
  teamTag: z.string().min(2).max(5),
  region: z.string().min(2).max(60).optional(),
  logoUrl: z.string().optional(),
  players: z
    .array(
      z.object({
        ign: z.string().min(2).max(40),
        ffUid: z.string().regex(/^\d{6,15}$/, 'Free Fire UID must be 6-15 digits'),
        realName: z.string().max(80).optional(),
        role: z.enum(['IGL', 'Rusher', 'Support', 'Sniper', 'Flex']).optional(),
        isSub: z.boolean().optional(),
      })
    )
    .min(1)
    .max(8),
  answers: z.record(z.any()).optional(),
  consentAccepted: z.literal(true, {
    errorMap: () => ({ message: 'You must accept tournament rules and privacy policy' }),
  }),
});

export const createPollSchema = z.object({
  eventId: z.string().optional().nullable(),
  type: z.enum(['single', 'multiple', 'rating', 'prediction', 'mvp', 'yes_no']).default('single'),
  question: z.string().min(4).max(240),
  maxChoices: z.number().int().min(1).max(10).optional(),
  endsAt: z.string().min(1),
  resultVisibility: z.enum(['live', 'after_vote', 'after_close']).optional(),
  pinned: z.boolean().optional(),
  options: z.array(z.string().min(1).max(120)).min(2),
});

export const votePollSchema = z.object({
  optionIds: z.array(z.string().min(1)).min(1),
});
