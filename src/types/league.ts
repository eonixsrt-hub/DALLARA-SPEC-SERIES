export type PageRoute =
  | 'home'
  | 'news'
  | 'standings'
  | 'calendar'
  | 'drivers'
  | 'teams'
  | 'store'
  | 'sponsors'
  | 'membership'
  | 'rules'
  | 'fantasy'
  | 'settings'
  | 'bugs';

export type TierMode = 'd1' | 'd2';

export type DriverRole = 'Main Driver' | 'Reserve' | 'Roster Driver';

export type ImageKey =
  | 'hero_fuji'
  | 'paddock_launch'
  | 'suzuka_action'
  | 'garage_detail'
  | 'fantasy_pitwall';

export type NewsCategory =
  | 'Championship'
  | 'Race Report'
  | 'Team News'
  | 'Technical'
  | 'Weekend Preview';

export interface Driver {
  id: string;
  name: string;
  shortCode: string;
  number: string;
  teamId: string;
  role: DriverRole;
  fantasyPrice: number; // in millions ($M)
  nationality: string;
  chassis: string;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  tertiaryColor?: string;
  colorLabels: string;
  engineSpec: string;
  base: string;
  fantasyPrice: number; // in millions ($M)
  driverIds: string[];
  description: string;
}

export interface RaceRound {
  id: string;
  roundNumber: number;
  name: string;
  shortName: string;
  circuit: string;
  country: string;
  city: string;
  dateISO: string; // main race date YYYY-MM-DD
  dateLabel: string; // formatted DD/MM/YY
  sprintDateISO?: string;
  sprintDateLabel?: string;
  isSprintWeekend: boolean;
  isSeasonFinale?: boolean;
  lengthKm: string;
  laps: number;
  sprintLaps?: number;
  turns: number;
  distanceKm: string;
  trackPathSvg: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  excerpt: string;
  body: string;
  category: NewsCategory;
  authorName: string;
  imageKey: ImageKey;
  imageUrl?: string;
  status: 'published' | 'draft';
  featured: boolean;
  readMinutes: number;
  publishedDateLabel: string;
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RaceResult {
  roundId: string;
  roundNumber: number;
  published: boolean;
  poleDriverId: string;
  fastestLapDriverId: string;
  fastestLapTime: string;
  qualifyingOrder?: string[];
  sprintQualifyingOrder?: string[];
  raceOrder: string[];
  sprintOrder: string[];
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FantasyTeam {
  ownerId: string;
  managerName: string;
  teamName: string;
  driverIds: string[];
  constructorId: string;
  captainDriverId: string;
  publicLeaderboard: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DriverStanding {
  driver: Driver;
  team: Team;
  points: number;
  wins: number;
  podiums: number;
  poles: number;
  fastestLaps: number;
  bestFinish: number | null;
  raceCount: number;
  fantasyPoints: number;
}

export interface ConstructorStanding {
  team: Team;
  points: number;
  wins: number;
  podiums: number;
  poles: number;
  fantasyPoints: number;
}

export type BugCategory =
  | 'UI / Layout'
  | 'Standings / Results'
  | 'Fantasy'
  | 'Settings / Language'
  | 'Account / Sign In'
  | 'Performance / Offline'
  | 'Other';

export type BugSeverity = 'low' | 'medium' | 'high';

export type BugStatus = 'open' | 'investigating' | 'resolved';

export interface BugReport {
  id: string;
  title: string;
  description: string;
  category: BugCategory;
  severity: BugSeverity;
  pageArea: string;
  appVersion: string;
  reporterName: string;
  reporterId: string;
  status: BugStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const ADMIN_EMAIL = 'eonixsrt@gmail.com';
export const FANTASY_BUDGET = 100.0; // $100.0M salary cap
export const APP_VERSION = 'Beta version 1.2';
