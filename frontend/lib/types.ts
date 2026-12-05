export type UserRole = 'public' | 'admin';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  displayName: string;
  verifiedAt?: string | null;
}

export type EventStatus =
  | 'draft'
  | 'registration_open'
  | 'registration_closed'
  | 'live'
  | 'completed'
  | 'archived';

export interface EventPool {
  id: string;
  groupNo?: number;
  name: string;
  squadCount: number;
  advancingCount: number;
  matchesCount: number;
  teams: Team[];
}

export interface TournamentEvent {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  status: EventStatus;
  mode: 'squad' | 'duo' | 'solo';
  squadSize: number;
  subsAllowed: number;
  slots: number;
  approvedTeamsCount?: number;
  startsAt: string;
  endsAt?: string | null;
  prizePool: string;
  maps?: string[];
  rules?: string;
  streamUrl?: string;
  registrationUrl?: string;
  bannerUrl: string;
  featured?: boolean;
  teamsPublished?: boolean;
  poolsPublished?: boolean;
  leaderboardPublished?: boolean;
  pollsPublished?: boolean;
  maxTeamsPerPool?: number;
  scoringConfig?: {
    killPoints?: number;
    placementPoints?: Record<string, number>;
    tieBreakers?: string[];
  };
  teams?: Team[];
  pools?: EventPool[];
}

export interface TeamMatchRecord {
  matchNo: number;
  day: number;
  map: string;
  stage?: string;
  placement: number;
  kills: number;
  damage?: number;
  points: number;
  playerStats?: Array<{ ign: string; kills: number; damage?: number }>;
}

export interface Team {
  id: string;
  name: string;
  tag: string;
  slug: string;
  logoUrl?: string;
  region: string;
  leaderName?: string;
  isPublished?: boolean;
  groupNo?: number | null;
  slotNo?: number | null;
  poolName?: string;
  registrationId?: string;
  registrationStatus?: string;
  roster?: Player[];
  stats?: {
    matchesPlayed: number;
    booyahs: number;
    totalKills: number;
    totalDamage: number;
    totalPoints: number;
  };
  recentMatches?: TeamMatchRecord[];
}

export interface Player {
  id: string;
  ign: string;
  ffUid: string;
  role: 'IGL' | 'Rusher' | 'Support' | 'Sniper' | 'Flex';
  isSub?: boolean;
  photoUrl?: string;
  totalKills?: number;
  totalDamage?: number;
  matchesPlayed?: number;
}

export interface LeaderboardRow {
  rank: number;
  teamId: string;
  teamName: string;
  teamTag: string;
  teamSlug: string;
  logoUrl?: string;
  groupNo?: number;
  poolName?: string;
  qualified?: boolean;
  matchesPlayed: number;
  booyahs: number;
  placementPoints: number;
  killPoints: number;
  kills: number;
  totalDamage?: number;
  totalPoints: number;
  matchHistory?: TeamMatchRecord[];
}

export interface PoolLeaderboard {
  id: string;
  groupNo: number;
  poolName: string;
  advancingCount: number;
  squadCount: number;
  rows: LeaderboardRow[];
}

export interface PollOption {
  id: string;
  label: string;
  votesCount: number | null;
  percentage: number;
}

export interface Poll {
  id: string;
  question: string;
  type: 'single' | 'multiple' | 'rating' | 'prediction' | 'mvp' | 'yes_no';
  maxChoices: number;
  endsAt: string;
  isClosed: boolean;
  totalVotes: number;
  userOptionIds: string[];
  canSeeResults: boolean;
  pinned?: boolean;
  options: PollOption[];
}
