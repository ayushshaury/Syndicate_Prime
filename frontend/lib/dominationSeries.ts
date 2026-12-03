import { LeaderboardRow, Team } from './types';
import type { TournamentEvent } from './types';

export const DOMINATION_SERIES_SLUG = 'domination-series-extreme-rules';
export const DOMINATION_REGISTRATION_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSc9cQNcdp7LskVuM4qWlEQCyn0VAevBws8dmoawuCMa5ksgZg/viewform';

export const MAX_SQUADS_PER_POOL = 12;
export const FINALS_QUALIFIER_SLOTS = 12;

export function getUrgencyFillPercent(filled: number, total: number, baseline = 78): number {
  const safeTotal = Math.max(1, total);
  const actual = Math.min(100, Math.round((filled / safeTotal) * 100));
  return Math.max(baseline, actual);
}

// This week: Saturday Dec 5, 2026 (Qualifiers) & Sunday Dec 6, 2026 (Finale)
export const DOMINATION_QUALIFIERS_ISO = '2026-12-05T19:00:00+05:30';
export const DOMINATION_FINALE_ISO = '2026-12-06T19:00:00+05:30';

export const DOMINATION_SERIES_EVENT: TournamentEvent = {
  id: 'ev-domination-extreme',
  slug: DOMINATION_SERIES_SLUG,
  title: 'Domination Series: Extreme Rules Edition',
  subtitle:
    'Saturday Qualifiers (Dec 5) · Sunday Grand Finale (Dec 6) · Full 4-Player Squads · 2 Pts/Kill Extreme Rules',
  status: 'registration_open',
  mode: 'squad',
  squadSize: 4,
  subsAllowed: 0,
  slots: 48,
  approvedTeamsCount: 36,
  startsAt: DOMINATION_QUALIFIERS_ISO,
  endsAt: '2026-12-06T22:30:00+05:30',
  prizePool: 'Free Entry · Extreme Rules Cup',
  maps: ['Bermuda', 'Purgatory'],
  bannerUrl: '/images/event-banner-1.jpg',
  featured: true,
  rules:
    '1. Registration exclusively via official Google Form (valid student/identity number required; Team Leader added to official WhatsApp group).\n2. Full Squad mandatory: exactly 4 players, zero unregistered players allowed. Bermuda and Purgatory must be pre-downloaded.\n3. Match Format: Battle Royale groups of max 12 teams, 2 matches per group; top 12 teams advance to further rounds / Grand Finals.\n4. Extreme Rules Scoring: 15 pts Booyah, 2 points per kill. Tie-breakers: total kills, then total damage.\n5. Score Submission: Team Leader must submit end-game stats screenshot with team name within 15 minutes of match end.',
};

export const DOMINATION_SCHEDULE = [
  {
    id: 'qualifiers',
    dayLabel: 'THIS SATURDAY · DEC 05',
    timeLabel: 'TIME TBA',
    title: 'GROUP QUALIFIERS',
    badge: 'MAX 12 TEAMS / GROUP · 2 MATCHES',
    summary:
      'All registered 4-player squads are divided into groups of up to 12 teams each. Every group plays 2 Battle Royale matches on Bermuda & Purgatory.',
    highlights: [
      'Maps required: Bermuda & Purgatory pre-downloaded by all 4 players',
      'Cumulative points decide group standings — top teams advance',
      '12 qualifying teams advance to further rounds & Sunday Grand Finale',
    ],
  },
  {
    id: 'finale',
    dayLabel: 'THIS SUNDAY · DEC 06',
    timeLabel: 'TIME TBA',
    title: 'GRAND FINALS',
    badge: 'TOP 12 SQUADS · LIVE STREAMED',
    summary:
      'The 12 qualified squads battle in the Sunday Grand Finale under Extreme Rules (15-pt Booyah + 2 pts per kill), streamed live with delay & commentary.',
    highlights: [
      'Extreme Rules scoring: 15 pts Booyah + 2 points per elimination',
      'Tie-breakers: higher total kills first, then higher total damage',
      'End-game stats screenshot due from Team Leader within 15 minutes',
    ],
  },
] as const;

export const DOMINATION_RULEBOOK_SECTIONS = [
  {
    code: '01. REGISTRATION & ELIGIBILITY',
    title: 'Registration & Squad Rules',
    points: [
      'Registration is done exclusively through the official Google Form.',
      'Open to all eligible participants with a valid student / identity number.',
      'After registration, the Team Leader is added to the official WhatsApp group for updates, room codes, and schedules.',
      'Full Squad mandatory: Team Size is exactly 4 players.',
      'All players must have Bermuda and Purgatory maps pre-downloaded.',
      'Any team attempting to play with unregistered members will be immediately disqualified.',
    ],
  },
  {
    code: '02. MATCH FORMAT',
    title: 'Battle Royale Bracket',
    points: [
      'Battle Royale format across all rounds.',
      'All registered teams are divided into groups of a maximum of 12 teams each.',
      'Each group plays 2 Battle Royale matches and qualifies based on cumulative points.',
      'Top teams from each group advance; 12 teams are selected for further rounds / Grand Finals.',
      'Total number of entries will be disclosed after registration closes; Grand Finals format informed separately.',
    ],
  },
  {
    code: '03. FAIR PLAY & CONDUCT',
    title: 'Fair Play & Stream Delay',
    points: [
      'Gameplay is continuously monitored by organizers and live streamed with commentary (with stream delay to prevent stream sniping).',
      'Hacks, mods, scripts, or unauthorized third-party software result in instant, permanent disqualification of the entire team.',
      'Collusion, teaming, glitch exploitation, intentional match manipulation, or abusive behavior result in strict disciplinary action and bans.',
    ],
  },
  {
    code: '04. SUBMISSION & TERMS',
    title: 'Score Proof & Organizers',
    points: [
      'Each Team Leader must submit end-game match statistics screenshots with the team name within 15 minutes of match completion.',
      'Failure to submit proof on time may result in the match score not being counted; organizers are not responsible for late or misdirected submissions.',
      'Organizers’ decisions regarding rules, scoring, penalties, and disputes are final and binding.',
      'Organizers reserve the right to disqualify any team at any stage for rule violations or misconduct.',
    ],
  },
] as const;

export const DOMINATION_SCORING_MATRIX = [
  { place: '1st Place (Booyah)', pts: 15 },
  { place: '2nd Place', pts: 12 },
  { place: '3rd Place', pts: 10 },
  { place: '4th Place', pts: 8 },
  { place: '5th Place', pts: 6 },
  { place: '6th Place', pts: 4 },
  { place: '7th Place', pts: 2 },
  { place: '8th Place', pts: 1 },
  { place: '9th – 12th Place', pts: 0 },
] as const;

export const DOMINATION_TIEBREAKERS = [
  'Tie-Breaker 1: Higher total kills across the tournament ranks higher.',
  'Tie-Breaker 2: If points and kills are equal, the team with higher total damage ranks higher.',
] as const;

export const DOMINATION_LEADERBOARD_QUALIFIERS: LeaderboardRow[] = [
  {
    rank: 1,
    teamId: 't-1',
    teamName: 'Crimson Vipers',
    teamTag: 'CVP',
    teamSlug: 'crimson-vipers',
    matchesPlayed: 2,
    booyahs: 1,
    placementPoints: 25,
    killPoints: 32,
    kills: 16,
    totalPoints: 57,
  },
  {
    rank: 2,
    teamId: 't-2',
    teamName: 'Apex Reapers',
    teamTag: 'APR',
    teamSlug: 'apex-reapers',
    matchesPlayed: 2,
    booyahs: 1,
    placementPoints: 23,
    killPoints: 28,
    kills: 14,
    totalPoints: 51,
  },
  {
    rank: 3,
    teamId: 't-4',
    teamName: 'Redline Syndicate',
    teamTag: 'RLS',
    teamSlug: 'redline-syndicate',
    matchesPlayed: 2,
    booyahs: 0,
    placementPoints: 18,
    killPoints: 24,
    kills: 12,
    totalPoints: 42,
  },
  {
    rank: 4,
    teamId: 't-3',
    teamName: 'Obsidian Nine',
    teamTag: 'OB9',
    teamSlug: 'obsidian-nine',
    matchesPlayed: 2,
    booyahs: 0,
    placementPoints: 16,
    killPoints: 20,
    kills: 10,
    totalPoints: 36,
  },
  {
    rank: 5,
    teamId: 't-5',
    teamName: 'Phantom Protocol',
    teamTag: 'PHP',
    teamSlug: 'phantom-protocol',
    matchesPlayed: 2,
    booyahs: 0,
    placementPoints: 12,
    killPoints: 18,
    kills: 9,
    totalPoints: 30,
  },
  {
    rank: 6,
    teamId: 't-6',
    teamName: 'Vanguard Zero',
    teamTag: 'VGZ',
    teamSlug: 'vanguard-zero',
    matchesPlayed: 2,
    booyahs: 0,
    placementPoints: 10,
    killPoints: 14,
    kills: 7,
    totalPoints: 24,
  },
];

export const DOMINATION_LEADERBOARD_FINALE: LeaderboardRow[] = [
  {
    rank: 1,
    teamId: 't-2',
    teamName: 'Apex Reapers',
    teamTag: 'APR',
    teamSlug: 'apex-reapers',
    matchesPlayed: 4,
    booyahs: 2,
    placementPoints: 46,
    killPoints: 56,
    kills: 28,
    totalPoints: 102,
  },
  {
    rank: 2,
    teamId: 't-1',
    teamName: 'Crimson Vipers',
    teamTag: 'CVP',
    teamSlug: 'crimson-vipers',
    matchesPlayed: 4,
    booyahs: 1,
    placementPoints: 41,
    killPoints: 50,
    kills: 25,
    totalPoints: 91,
  },
  {
    rank: 3,
    teamId: 't-3',
    teamName: 'Obsidian Nine',
    teamTag: 'OB9',
    teamSlug: 'obsidian-nine',
    matchesPlayed: 4,
    booyahs: 1,
    placementPoints: 35,
    killPoints: 42,
    kills: 21,
    totalPoints: 77,
  },
  {
    rank: 4,
    teamId: 't-4',
    teamName: 'Redline Syndicate',
    teamTag: 'RLS',
    teamSlug: 'redline-syndicate',
    matchesPlayed: 4,
    booyahs: 0,
    placementPoints: 30,
    killPoints: 36,
    kills: 18,
    totalPoints: 66,
  },
  {
    rank: 5,
    teamId: 't-6',
    teamName: 'Vanguard Zero',
    teamTag: 'VGZ',
    teamSlug: 'vanguard-zero',
    matchesPlayed: 4,
    booyahs: 0,
    placementPoints: 24,
    killPoints: 30,
    kills: 15,
    totalPoints: 54,
  },
];

export interface TournamentPool {
  id: string;
  name: string;
  squadCount: number;
  advancingCount: number;
  matchesCount: number;
  teams: Team[];
}

/**
 * Dynamically divides registered squads into pools of max 12 teams each.
 * Balances group sizes evenly so every pool plays 2 Battle Royale matches
 * and feeds into the 12-team Grand Finals bracket.
 */
export function buildTournamentPools(
  registeredTeams: Team[],
  totalRegisteredCount: number
): TournamentPool[] {
  const count = Math.max(1, totalRegisteredCount);
  const poolCount = Math.max(1, Math.ceil(count / MAX_SQUADS_PER_POOL));
  const baseSize = Math.floor(count / poolCount);
  const extraSize = count % poolCount;

  const baseAdvance = Math.max(1, Math.floor(FINALS_QUALIFIER_SLOTS / poolCount));
  const extraAdvance = FINALS_QUALIFIER_SLOTS % poolCount;

  const pools: TournamentPool[] = [];
  let cursor = 0;

  for (let i = 0; i < poolCount; i += 1) {
    const squadCount = baseSize + (i < extraSize ? 1 : 0);
    const advancingCount =
      poolCount === 1
        ? Math.min(squadCount, FINALS_QUALIFIER_SLOTS)
        : baseAdvance + (i < extraAdvance ? 1 : 0);

    const poolTeams: Team[] = [];
    for (let s = 0; s < squadCount; s += 1) {
      const realTeam = registeredTeams[cursor];
      if (realTeam) {
        poolTeams.push(realTeam);
      } else {
        const num = cursor + 1;
        poolTeams.push({
          id: `slot-${num}`,
          name: `Registered Squad #${String(num).padStart(2, '0')}`,
          tag: `SQ${String(num).padStart(2, '0')}`,
          slug: '',
          region: 'Verified Entry',
        });
      }
      cursor += 1;
    }

    pools.push({
      id: `pool-${String.fromCharCode(65 + i).toLowerCase()}`,
      name: `Pool ${String.fromCharCode(65 + i)}`,
      squadCount,
      advancingCount,
      matchesCount: 2,
      teams: poolTeams,
    });
  }

  return pools;
}

export const DOMINATION_SERIES_TEAMS: Team[] = [
  { id: 't-1', name: 'Crimson Vipers', tag: 'CVP', slug: 'crimson-vipers', region: 'BIT Sindri' },
  { id: 't-2', name: 'Apex Reapers', tag: 'APR', slug: 'apex-reapers', region: 'BIT Sindri' },
  { id: 't-3', name: 'Obsidian Nine', tag: 'OB9', slug: 'obsidian-nine', region: 'BIT Sindri' },
  { id: 't-4', name: 'Redline Syndicate', tag: 'RLS', slug: 'redline-syndicate', region: 'India' },
  { id: 't-5', name: 'Phantom Protocol', tag: 'PHP', slug: 'phantom-protocol', region: 'India' },
  { id: 't-6', name: 'Vanguard Zero', tag: 'VGZ', slug: 'vanguard-zero', region: 'India' },
];
