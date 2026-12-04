import { DOMINATION_REGISTRATION_URL } from './dominationSeries';

export interface HeroNavItem {
  label: string;
  href: string;
  active?: boolean;
}

export interface HeroStatItem {
  id: string;
  label: string;
  value: number;
  prefix?: string;
  unit?: string;
  description: string;
}

export const HERO_CONFIG = {
  brand: {
    name: 'SYNDICATE PRIME',
    shortTitle: 'SYNDICATE',
  },
  nav: [
    { label: 'HOME', href: '/', active: true },
    { label: 'EVENTS', href: '/events' },
    { label: 'TEAMS', href: '/teams' },
    { label: 'POOLS', href: '/pools' },
    { label: 'LEADERBOARD', href: '/leaderboard' },
    { label: 'POLLS', href: '/polls' },
    { label: 'REGISTER', href: DOMINATION_REGISTRATION_URL },
  ] as HeroNavItem[],
  cta: {
    navButtonLabel: 'REGISTER NOW',
    navButtonHref: DOMINATION_REGISTRATION_URL,
  },
  topMeta: {
    leftLabel: 'FREE FIRE ESPORTS',
    rightLine1: 'SEASON 01',
    rightLine2: 'OPEN SERIES',
    slideNumber: '01',
    totalBars: 4,
    activeBar: 1,
  },
  leftColumn: {
    heading: 'SYNDICATE PRIME',
    body: 'Zero entry fees, verified Free Fire squads, and competitive community brackets.',
    buttonLabel: 'VIEW EVENTS',
    buttonHref: '/events',
  },
  rightColumn: {
    heading: 'LIVE STANDINGS',
    body: 'Updated match scores, room details, and squad rankings after every round.',
    buttonLabel: 'WATCH HIGHLIGHTS',
    buttonHref: '/leaderboard',
  },
  hud: {
    stats: [
      {
        id: 'active-players',
        label: 'ACTIVE PLAYERS',
        prefix: '+',
        value: 15,
        unit: 'THOUSAND',
        description: 'Registered Free Fire players competing across qualifiers.',
      },
      {
        id: 'events-live',
        label: 'EVENTS LIVE',
        prefix: '+',
        value: 25,
        description: 'Free-to-enter squad tournaments and finals running now.',
      },
    ] as HeroStatItem[],
    community: {
      label: 'COMMUNITY',
      description: 'Squads and players connected across every lobby.',
      avatars: ['SP', 'FF', 'CR', 'VN'],
    },
  },
  socials: [
    { id: 'x', label: 'X', href: 'https://x.com' },
    { id: 'discord', label: 'Discord', href: 'https://discord.com' },
    { id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/syndiacteprime/' },
    { id: 'youtube', label: 'YouTube', href: 'https://www.youtube.com/@SyndicatePrimeOG' },
  ],
} as const;
