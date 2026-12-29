export type SponsorCategory =
  | 'all'
  | 'championship'
  | 'teams'
  | 'broadcast'
  | 'community';

export interface SponsorTier {
  id: string;
  name: string;
  category: Exclude<SponsorCategory, 'all'>;
  seriesScope: 'DSS1 & DSS2' | 'DSS1 / DSS2' | 'Season 1';
  availability: 'OPEN' | 'LIMITED';
  slotsLabel: string;
  summary: string;
  deliverables: string[];
  accentColor: string;
  isPaidMembership?: boolean;
  priceEur?: number;
}

export type CurrencyCode =
  | 'EUR'
  | 'GBP'
  | 'USD'
  | 'CAD'
  | 'AUD'
  | 'JPY'
  | 'CHF'
  | 'BRL'
  | 'PLN';

export interface CurrencyOption {
  code: CurrencyCode;
  label: string;
  decimals: number;
}

export const SUPPORTED_CURRENCIES: CurrencyOption[] = [
  { code: 'EUR', label: 'Euro', decimals: 2 },
  { code: 'GBP', label: 'British Pound', decimals: 2 },
  { code: 'USD', label: 'US Dollar', decimals: 2 },
  { code: 'CAD', label: 'Canadian Dollar', decimals: 2 },
  { code: 'AUD', label: 'Australian Dollar', decimals: 2 },
  { code: 'JPY', label: 'Japanese Yen', decimals: 0 },
  { code: 'CHF', label: 'Swiss Franc', decimals: 2 },
  { code: 'BRL', label: 'Brazilian Real', decimals: 2 },
  { code: 'PLN', label: 'Polish Złoty', decimals: 2 },
];

// Mid-December 2026 ECB reference fallback rates (1 EUR = X currency).
// Replaced automatically at runtime with live rates from api.frankfurter.app when available.
export const REFERENCE_EUR_RATES: Record<CurrencyCode, number> = {
  EUR: 1,
  GBP: 0.836,
  USD: 1.067,
  CAD: 1.545,
  AUD: 1.655,
  JPY: 172.87,
  CHF: 0.929,
  BRL: 6.075,
  PLN: 4.438,
};

export function formatCurrencyAmount(
  amountEur: number,
  code: CurrencyCode,
  rates: Record<CurrencyCode, number>
): string {
  const option = SUPPORTED_CURRENCIES.find((c) => c.code === code);
  const decimals = option?.decimals ?? 2;
  const converted = amountEur * (rates[code] ?? REFERENCE_EUR_RATES[code]);
  return new Intl.NumberFormat('en-IE', {
    style: 'currency',
    currency: code,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(converted);
}

export interface OfficialPartner {
  id: string;
  name: string;
  tier: string;
  url?: string;
  logo?: string;
}

export const SPONSOR_CATEGORIES: { id: SponsorCategory; label: string }[] = [
  { id: 'all', label: 'ALL TIERS' },
  { id: 'championship', label: 'CHAMPIONSHIP' },
  { id: 'teams', label: 'TEAMS & LIVERIES' },
  { id: 'broadcast', label: 'ROUNDS & BROADCAST' },
  { id: 'community', label: 'FANTASY & COMMUNITY' },
];

export interface MembershipPerk {
  title: string;
  detail: string;
}

export interface MembershipPackage {
  id: string;
  name: string;
  tagline: string;
  seriesScope: string;
  priceEur: number;
  billingPeriod: string;
  billingShort: string;
  summary: string;
  perks: MembershipPerk[];
  cancellationSteps: string[];
  noRefundNotice: string;
  accentColor: string;
}

export const MEMBERSHIP_PACKAGE: MembershipPackage = {
  id: 'premium-membership',
  name: 'Premium Member Package',
  tagline: 'VIP Membership · DSS1 & DSS2',
  seriesScope: 'DSS1 & DSS2',
  priceEur: 3,
  billingPeriod: 'per month',
  billingShort: '/ month',
  summary:
    'A monthly paid membership for dedicated Dallara Spec Series fans who want insider paddock access, live interview participation, early event intel, clothing discounts, rewards, and VIP status.',
  perks: [
    {
      title: 'Insider Paddock Intel',
      detail: 'Inside information and behind-the-scenes league updates before public release.',
    },
    {
      title: 'Live Interview Access',
      detail: 'Join in on driver and team interviews across DSS1 and DSS2 weekends.',
    },
    {
      title: 'Early Event Announcements',
      detail: 'First-to-know intel on upcoming events, calendars, and announcements.',
    },
    {
      title: '25–30% Off Store Clothing',
      detail: 'Save 25–30% on eligible store clothing drops and sales (preview under Store → Clothing).',
    },
    {
      title: 'Exclusive Rewards & Giveaways',
      detail: 'Eligibility for member-only rewards, drops, and community giveaways.',
    },
    {
      title: 'Member Community Badges',
      detail: 'Special community badges recognising your ongoing monthly support.',
    },
    {
      title: 'VIP Badge & VIP Access',
      detail: 'Stand out with an exclusive VIP badge and VIP member access.',
    },
  ],
  cancellationSteps: [
    'Email eonixsrt@gmail.com with the subject "Cancel VIP Membership" and include your account name or email address.',
    'League management confirms your cancellation before your next monthly renewal date.',
    'Your VIP badge and perks stay active until the end of the current paid month, after which billing stops.',
  ],
  noRefundNotice:
    'All monthly membership payments are final and non-refundable. Partial months, unused time, or cancellations sent after a monthly renewal date are not eligible for refunds or credits.',
  accentColor: '#F59E0B',
};

export const SPONSOR_TIERS: SponsorTier[] = [
  {
    id: 'title-partner',
    name: 'Title Partner',
    category: 'championship',
    seriesScope: 'DSS1 & DSS2',
    availability: 'LIMITED',
    slotsLabel: '1 Slot · Season 1',
    summary:
      'Headline naming rights across the entire Dallara Spec Series ecosystem — uniting both Sunday DSS1 and Saturday DSS2 calendars under one flagship partnership.',
    deliverables: [
      'Naming integration across championship branding and standings graphics',
      'Primary logo placement on the DSS web app, calendar, and social announcements',
      'Featured mention in every race preview and post-race recap article',
      'Dedicated partner spotlight card in the Official Partners directory',
      'Direct coordination with league management for Season 1 activations',
    ],
    accentColor: '#FF6B00',
  },
  {
    id: 'official-team-livery-partner',
    name: 'Official Team / Livery Partner',
    category: 'teams',
    seriesScope: 'DSS1 / DSS2',
    availability: 'OPEN',
    slotsLabel: 'Team-by-Team · Flexible',
    summary:
      'Align your brand directly with an SF23 team on the DSS1 or DSS2 grid with custom in-game livery placement and web directory exposure.',
    deliverables: [
      'Sponsor logo featured on partner team SF23 livery in Gran Turismo 7',
      'Logo and acknowledgement alongside team standings and driver cards',
      'Co-branded race weekend mentions when your team hits the podium',
      'Option to back a single DSS1 squad, DSS2 squad, or academy programme',
    ],
    accentColor: '#38BDF8',
  },
  {
    id: 'round-broadcast-partner',
    name: 'Round / Broadcast Partner',
    category: 'broadcast',
    seriesScope: 'DSS1 / DSS2',
    availability: 'OPEN',
    slotsLabel: 'Per Round or Multi-Round',
    summary:
      'Sponsor an individual Grand Prix weekend across our 12-round DSS1 or 8-round DSS2 calendar — ideal for targeted launches, events, and community campaigns.',
    deliverables: [
      '"Presented by" billing on the selected round page and race report',
      'Brand placement in race-day briefing graphics and countdown posts',
      'Fastest Lap / Pole Position award shout-out for your sponsored round',
      'Post-race classification graphic and results recap attribution',
    ],
    accentColor: '#F97316',
  },
  {
    id: 'fantasy-league-partner',
    name: 'Fantasy League Partner',
    category: 'community',
    seriesScope: 'DSS1 & DSS2',
    availability: 'LIMITED',
    slotsLabel: '1–2 Slots · Season 1',
    summary:
      'Power the interactive Dallara Spec Series Fantasy competitions where fans build $100M squads, pick captains, and climb the live DSS1 and DSS2 leaderboards.',
    deliverables: [
      'Partner branding across DSS1 and DSS2 Fantasy hubs and rules pages',
      'Custom community prize support or end-of-season trophy attribution',
      'Weekly leaderboard update mentions following every race weekend',
      'Direct engagement with the most active Dallara Spec Series fans',
    ],
    accentColor: '#A855F7',
  },
  {
    id: 'paddock-community-partner',
    name: 'Paddock & Community Partner',
    category: 'community',
    seriesScope: 'Season 1',
    availability: 'OPEN',
    slotsLabel: 'Open for Applications',
    summary:
      'Built for sim racing hardware makers, apparel labels, creators, and motorsport communities looking to support grassroots Gran Turismo 7 competition.',
    deliverables: [
      'Listing in the Official Partners catalogue with a link to your channel or store',
      'Opportunity to collaborate on community giveaways or member perks',
      'Cross-promotion across Dallara Spec Series social channels',
      'Early access to Season 2 partnership renewals and new series launches',
    ],
    accentColor: '#22C55E',
  },
];

// Intentionally empty until official Season 1 partners are confirmed.
export const CURRENT_PARTNERS: OfficialPartner[] = [];

export const SPONSOR_CONTACT_EMAIL = 'eonixsrt@gmail.com';
