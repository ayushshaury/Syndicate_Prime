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
    { label: 'LEADERBOARD', href: '/leaderboard' },
    { label: 'POLLS', href: '/polls' },
    { label: 'REGISTER', href: '/events/syndicate-prime-showdown-s1/register' },
  ] as HeroNavItem[],
  cta: {
    navButtonLabel: 'REGISTER NOW',
    navButtonHref: '/events/syndicate-prime-showdown-s1/register',
  },
  topMeta: {
    leftLabel: 'ENTER THE ARENA',
    rightLine1: 'WHERE LEGENDS',
    rightLine2: 'COMPETE',
    slideNumber: '01',
    totalBars: 4,
    activeBar: 1,
  },
  leftColumn: {
    heading: 'SYNDICATE PRIME',
    body: 'Zero entry fees, verified Free Fire squads, and high-stakes community brackets built for serious contenders.',
    buttonLabel: 'VIEW EVENTS',
    buttonHref: '/events',
  },
  rightColumn: {
    heading: 'ESPORTS REDEFINED',
    body: 'Live match-by-match scoring, instant room credentials, and transparent leaderboards updated every round.',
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
        description: 'Verified Free Fire competitors battling across daily qualifiers.',
      },
      {
        id: 'events-live',
        label: 'EVENTS LIVE',
        prefix: '+',
        value: 25,
        description: 'Free-to-enter squad showdowns and invitational finals running now.',
      },
    ] as HeroStatItem[],
    community: {
      label: 'GLOBAL COMMUNITY',
      description: 'Squads, captains, and casters connected across every lobby.',
      avatars: ['SP', 'FF', 'CR', 'VN'],
    },
  },
  socials: [
    { id: 'x', label: 'X', href: 'https://x.com' },
    { id: 'discord', label: 'Discord', href: 'https://discord.com' },
    { id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/syndiacteprime/' },
    { id: 'youtube', label: 'YouTube', href: 'https://www.youtube.com/@SyndiactePrime' },
  ],
} as const;
