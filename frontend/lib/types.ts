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
  bannerUrl: string;
  featured?: boolean;
  teams?: Team[];
}

export interface Team {
  id: string;
  name: string;
  tag: string;
  slug: string;
  logoUrl?: string;
  region: string;
  roster?: Player[];
}

export interface Player {
  id: string;
  ign: string;
  ffUid: string;
  role: 'IGL' | 'Rusher' | 'Support' | 'Sniper' | 'Flex';
  isSub?: boolean;
  photoUrl?: string;
}

export interface LeaderboardRow {
  rank: number;
  teamId: string;
  teamName: string;
  teamTag: string;
  teamSlug: string;
  logoUrl?: string;
  matchesPlayed: number;
  booyahs: number;
  placementPoints: number;
  killPoints: number;
  kills: number;
  totalPoints: number;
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
