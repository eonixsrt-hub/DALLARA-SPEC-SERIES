import { CALENDAR } from './leagueData';

export interface D2Team {
  id: string;
  name: string;
  shortName: string;
  type: 'Academy Team' | 'Independent Team';
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
  colorsConfirmed: boolean;
  fantasyPrice: number;
}

export interface D2Driver {
  id: string;
  name: string;
  number: string;
  teamId: string;
  role: 'Main Driver' | 'Reserve';
  academyAffiliation?: string;
  fantasyPrice: number;
}

export interface D2Round {
  id: string;
  roundNumber: number;
  name: string;
  shortName: string;
  circuit: string;
  country: string;
  city: string;
  dateISO: string;
  dateLabel: string;
  isSeasonFinale?: boolean;
  lengthKm: string;
  turns: number;
  trackPathSvg: string;
}

export const D2_RACE_TIME_LABEL = 'Saturdays · 4:00 PM GMT';

function getD1Track(d1RoundId: string) {
  return CALENDAR.find((r) => r.id === d1RoundId)!;
}

export const D2_TEAMS: D2Team[] = [
  {
    id: 'eonix-academy',
    name: 'EÔNIX ACADEMY',
    shortName: 'ENX',
    type: 'Academy Team',
    primaryColor: '#DC2626',
    secondaryColor: '#F5F7FA',
    logoUrl: '/assets/aistudio/7D91CF8C-7B45-412A-BFE8-76C923F4BF8F_e8746bc2.jpeg',
    colorsConfirmed: true,
    fantasyPrice: 28.0,
  },
  {
    id: 'palith',
    name: 'PALITH',
    shortName: 'PLT',
    type: 'Independent Team',
    primaryColor: '#0052FF',
    secondaryColor: '#F5F7FA',
    logoUrl: '/assets/aistudio/IMG_3095_3067b7ee.jpeg',
    colorsConfirmed: true,
    fantasyPrice: 25.0,
  },
  {
    id: 'oved-zulu',
    name: 'OVED ZULU',
    shortName: 'OVZ',
    type: 'Independent Team',
    primaryColor: '#B8E31F',
    secondaryColor: '#DF1F1B',
    logoUrl: '/assets/aistudio/577afd44-eff4-4f42-8e7d-c95bc0336d13_d1380ae6.jpeg',
    colorsConfirmed: true,
    fantasyPrice: 24.0,
  },
  {
    id: 'lynix-gp',
    name: 'LYNIX GP',
    shortName: 'LYX',
    type: 'Independent Team',
    primaryColor: '#0F3D8A',
    secondaryColor: '#F5F7FA',
    logoUrl: '/assets/aistudio/IMG_3628_fa740f8a.jpeg',
    colorsConfirmed: true,
    fantasyPrice: 22.5,
  },
  {
    id: 'team-vra',
    name: 'TEAM VRA',
    shortName: 'VRA',
    type: 'Independent Team',
    primaryColor: '#0EA5FF',
    secondaryColor: '#FFFFFF',
    logoUrl: '/assets/aistudio/IMG_3627_434b4b1e.jpeg',
    colorsConfirmed: true,
    fantasyPrice: 21.5,
  },
  {
    id: 'dpr-academy',
    name: 'DPR ACADEMY',
    shortName: 'DPR',
    type: 'Academy Team',
    primaryColor: '#F97316',
    secondaryColor: '#111318',
    logoUrl: '/assets/aistudio/IMG_3624_aa06d5b9.jpeg',
    colorsConfirmed: true,
    fantasyPrice: 22.0,
  },
  {
    id: 'crosscourt',
    name: 'CROSSCOURT',
    shortName: 'CCR',
    type: 'Independent Team',
    primaryColor: '#FF5F14',
    secondaryColor: '#0018A8',
    logoUrl: '/assets/aistudio/CrossCourt_Logo_UPDATED_e71ecde6.png',
    colorsConfirmed: true,
    fantasyPrice: 23.0,
  },
];

export const D2_DRIVERS: D2Driver[] = [
  // EÔNIX ACADEMY
  {
    id: 'd2-jason',
    name: 'JASON',
    number: '33',
    teamId: 'eonix-academy',
    role: 'Main Driver',
    academyAffiliation: 'EÔNIX ACADEMY',
    fantasyPrice: 29.0,
  },
  {
    id: 'd2-allanski',
    name: 'ALLANSKI',
    number: '17',
    teamId: 'eonix-academy',
    role: 'Main Driver',
    academyAffiliation: 'EÔNIX ACADEMY',
    fantasyPrice: 27.5,
  },
  {
    id: 'd2-jeonsaux',
    name: 'JEONSAUX',
    number: '44',
    teamId: 'eonix-academy',
    role: 'Reserve',
    fantasyPrice: 8.5,
  },

  // PALITH
  {
    id: 'd2-kami',
    name: 'KAMI',
    number: '19',
    teamId: 'palith',
    role: 'Main Driver',
    academyAffiliation: 'EÔNIX ACADEMY',
    fantasyPrice: 26.5,
  },
  {
    id: 'd2-kszymczak',
    name: 'K. SZYMCZAK',
    number: '68',
    teamId: 'palith',
    role: 'Main Driver',
    fantasyPrice: 23.5,
  },

  // OVED ZULU
  {
    id: 'd2-prezydent',
    name: 'PREZYDENT',
    number: '10',
    teamId: 'oved-zulu',
    role: 'Main Driver',
    fantasyPrice: 23.5,
  },
  {
    id: 'd2-ashackel',
    name: 'ASHACKELL',
    number: '5',
    teamId: 'oved-zulu',
    role: 'Main Driver',
    academyAffiliation: 'EÔNIX ACADEMY',
    fantasyPrice: 25.5,
  },

  // LYNIX GP
  {
    id: 'd2-saletti',
    name: 'SALETTI',
    number: '14',
    teamId: 'lynix-gp',
    role: 'Main Driver',
    fantasyPrice: 22.5,
  },
  {
    id: 'd2-maurixx',
    name: 'MAURIXX',
    number: '41',
    teamId: 'lynix-gp',
    role: 'Main Driver',
    fantasyPrice: 21.5,
  },

  // TEAM VRA
  {
    id: 'd2-monty',
    name: 'MONTY',
    number: '36',
    teamId: 'team-vra',
    role: 'Main Driver',
    fantasyPrice: 21.0,
  },
  {
    id: 'd2-kolosgaming',
    name: 'KOLOSGAMING',
    number: '79',
    teamId: 'team-vra',
    role: 'Main Driver',
    fantasyPrice: 20.5,
  },

  // DPR ACADEMY
  {
    id: 'd2-fynni',
    name: 'FYNNI',
    number: '86',
    teamId: 'dpr-academy',
    role: 'Main Driver',
    academyAffiliation: 'DPR ACADEMY',
    fantasyPrice: 21.5,
  },

  // CROSSCOURT
  {
    id: 'd2-ludde',
    name: 'LUDDE',
    number: '43',
    teamId: 'crosscourt',
    role: 'Main Driver',
    fantasyPrice: 22.0,
  },
  {
    id: 'd2-rikk',
    name: 'RIKK',
    number: '21',
    teamId: 'crosscourt',
    role: 'Main Driver',
    fantasyPrice: 21.5,
  },
];

export const D2_CALENDAR: D2Round[] = [
  {
    id: 'd2-round-1',
    roundNumber: 1,
    name: 'Japanese Grand Prix',
    shortName: 'Suzuka',
    circuit: getD1Track('round-2').circuit,
    country: getD1Track('round-2').country,
    city: getD1Track('round-2').city,
    dateISO: '2027-01-02',
    dateLabel: '02/01/27',
    lengthKm: getD1Track('round-2').lengthKm,
    turns: getD1Track('round-2').turns,
    trackPathSvg: getD1Track('round-2').trackPathSvg,
  },
  {
    id: 'd2-round-2',
    roundNumber: 2,
    name: 'Spanish Grand Prix',
    shortName: 'Barcelona',
    circuit: getD1Track('round-4').circuit,
    country: getD1Track('round-4').country,
    city: getD1Track('round-4').city,
    dateISO: '2027-01-09',
    dateLabel: '09/01/27',
    lengthKm: getD1Track('round-4').lengthKm,
    turns: getD1Track('round-4').turns,
    trackPathSvg: getD1Track('round-4').trackPathSvg,
  },
  {
    id: 'd2-round-3',
    roundNumber: 3,
    name: 'Austrian Grand Prix',
    shortName: 'Red Bull Ring',
    circuit: getD1Track('round-5').circuit,
    country: getD1Track('round-5').country,
    city: getD1Track('round-5').city,
    dateISO: '2027-01-16',
    dateLabel: '16/01/27',
    lengthKm: getD1Track('round-5').lengthKm,
    turns: getD1Track('round-5').turns,
    trackPathSvg: getD1Track('round-5').trackPathSvg,
  },
  {
    id: 'd2-round-4',
    roundNumber: 4,
    name: 'Belgian Grand Prix',
    shortName: 'Spa',
    circuit: getD1Track('round-7').circuit,
    country: getD1Track('round-7').country,
    city: getD1Track('round-7').city,
    dateISO: '2027-01-30',
    dateLabel: '30/01/27',
    lengthKm: getD1Track('round-7').lengthKm,
    turns: getD1Track('round-7').turns,
    trackPathSvg: getD1Track('round-7').trackPathSvg,
  },
  {
    id: 'd2-round-5',
    roundNumber: 5,
    name: 'Italian Grand Prix',
    shortName: 'Monza',
    circuit: getD1Track('round-8').circuit,
    country: getD1Track('round-8').country,
    city: getD1Track('round-8').city,
    dateISO: '2027-02-06',
    dateLabel: '06/02/27',
    lengthKm: getD1Track('round-8').lengthKm,
    turns: getD1Track('round-8').turns,
    trackPathSvg: getD1Track('round-8').trackPathSvg,
  },
  {
    id: 'd2-round-6',
    roundNumber: 6,
    name: 'São Paulo Grand Prix',
    shortName: 'Interlagos',
    circuit: getD1Track('round-10').circuit,
    country: getD1Track('round-10').country,
    city: getD1Track('round-10').city,
    dateISO: '2027-02-13',
    dateLabel: '13/02/27',
    lengthKm: getD1Track('round-10').lengthKm,
    turns: getD1Track('round-10').turns,
    trackPathSvg: getD1Track('round-10').trackPathSvg,
  },
  {
    id: 'd2-round-7',
    roundNumber: 7,
    name: 'United States Grand Prix',
    shortName: 'Watkins Glen',
    circuit: getD1Track('round-9').circuit,
    country: getD1Track('round-9').country,
    city: getD1Track('round-9').city,
    dateISO: '2027-02-20',
    dateLabel: '20/02/27',
    lengthKm: getD1Track('round-9').lengthKm,
    turns: getD1Track('round-9').turns,
    trackPathSvg: getD1Track('round-9').trackPathSvg,
  },
  {
    id: 'd2-round-8',
    roundNumber: 8,
    name: 'Abu Dhabi Grand Prix',
    shortName: 'Yas Marina',
    circuit: getD1Track('round-12').circuit,
    country: getD1Track('round-12').country,
    city: getD1Track('round-12').city,
    dateISO: '2027-03-06',
    dateLabel: '06/03/27',
    isSeasonFinale: true,
    lengthKm: getD1Track('round-12').lengthKm,
    turns: getD1Track('round-12').turns,
    trackPathSvg: getD1Track('round-12').trackPathSvg,
  },
];

export function getD2TeamById(id: string): D2Team | undefined {
  return D2_TEAMS.find((t) => t.id === id);
}
