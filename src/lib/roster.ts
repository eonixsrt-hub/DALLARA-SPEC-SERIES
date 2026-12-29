import { D2_DRIVERS, D2_TEAMS, D2Driver, D2Team } from '../data/d2Data';
import { DRIVERS, TEAMS } from '../data/leagueData';
import { Driver, DriverRole, Team, TierMode } from '../types/league';

export interface LeagueTeamOverride {
  entryId: string; // `${tier}_${teamId}`
  tier: TierMode;
  teamId: string;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  tertiaryColor?: string;
  colorLabels: string;
  engineSpec: string;
  base: string;
  teamType: 'Academy Team' | 'Independent Team';
  description: string;
  logoUrl: string;
  fantasyPrice: number;
  active: boolean;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeagueDriverOverride {
  entryId: string; // `${tier}_${driverId}`
  tier: TierMode;
  driverId: string;
  teamId: string;
  name: string;
  shortCode: string;
  number: string;
  role: DriverRole;
  fantasyPrice: number;
  nationality: string;
  chassis: string;
  academyAffiliation: string;
  active: boolean;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export function slugifyRosterId(raw: string, prefix: string): string {
  const clean = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const suffix = Date.now().toString(36).slice(-4);
  return `${clean || prefix}-${suffix}`;
}

export function mergeD1Roster(
  teamOverrides: LeagueTeamOverride[],
  driverOverrides: LeagueDriverOverride[]
): { teams: Team[]; drivers: Driver[] } {
  const teamMap = new Map<string, LeagueTeamOverride>();
  for (const ov of teamOverrides) {
    if (ov.tier === 'd1') teamMap.set(ov.teamId, ov);
  }
  const driverMap = new Map<string, LeagueDriverOverride>();
  for (const ov of driverOverrides) {
    if (ov.tier === 'd1') driverMap.set(ov.driverId, ov);
  }

  const teams: Team[] = [];
  const seenTeamIds = new Set<string>();

  for (const base of TEAMS) {
    seenTeamIds.add(base.id);
    const ov = teamMap.get(base.id);
    if (ov && !ov.active) continue;
    if (ov) {
      teams.push({
        id: base.id,
        name: ov.name,
        shortName: ov.shortName,
        logoUrl: ov.logoUrl || undefined,
        primaryColor: ov.primaryColor,
        secondaryColor: ov.secondaryColor,
        tertiaryColor: ov.tertiaryColor || undefined,
        colorLabels: ov.colorLabels,
        engineSpec: ov.engineSpec,
        base: ov.base,
        fantasyPrice: ov.fantasyPrice,
        driverIds: [],
        description: ov.description,
      });
    } else {
      teams.push({ ...base, driverIds: [] });
    }
  }

  for (const ov of teamMap.values()) {
    if (seenTeamIds.has(ov.teamId) || !ov.active) continue;
    teams.push({
      id: ov.teamId,
      name: ov.name,
      shortName: ov.shortName,
      logoUrl: ov.logoUrl || undefined,
      primaryColor: ov.primaryColor,
      secondaryColor: ov.secondaryColor,
      tertiaryColor: ov.tertiaryColor || undefined,
      colorLabels: ov.colorLabels,
      engineSpec: ov.engineSpec,
      base: ov.base,
      fantasyPrice: ov.fantasyPrice,
      driverIds: [],
      description: ov.description,
    });
  }

  const activeTeamIds = new Set(teams.map((t) => t.id));
  const drivers: Driver[] = [];
  const seenDriverIds = new Set<string>();

  for (const base of DRIVERS) {
    seenDriverIds.add(base.id);
    const ov = driverMap.get(base.id);
    if (ov && !ov.active) continue;
    const nextDriver: Driver = ov
      ? {
          id: base.id,
          name: ov.name,
          shortCode: ov.shortCode || base.shortCode,
          number: ov.number || 'TBC',
          teamId: ov.teamId,
          role: ov.role,
          fantasyPrice: ov.fantasyPrice,
          nationality: ov.nationality || base.nationality,
          chassis: ov.chassis || base.chassis,
        }
      : { ...base };
    if (activeTeamIds.has(nextDriver.teamId)) {
      drivers.push(nextDriver);
    }
  }

  for (const ov of driverMap.values()) {
    if (seenDriverIds.has(ov.driverId) || !ov.active) continue;
    if (!activeTeamIds.has(ov.teamId)) continue;
    drivers.push({
      id: ov.driverId,
      name: ov.name,
      shortCode: ov.shortCode || ov.name.slice(0, 3).toUpperCase(),
      number: ov.number || 'TBC',
      teamId: ov.teamId,
      role: ov.role,
      fantasyPrice: ov.fantasyPrice,
      nationality: ov.nationality || 'International',
      chassis: ov.chassis || 'Dallara SF23',
    });
  }

  for (const team of teams) {
    team.driverIds = drivers
      .filter((d) => d.teamId === team.id)
      .map((d) => d.id);
  }

  return { teams, drivers };
}

export function mergeD2Roster(
  teamOverrides: LeagueTeamOverride[],
  driverOverrides: LeagueDriverOverride[]
): { teams: D2Team[]; drivers: D2Driver[] } {
  const teamMap = new Map<string, LeagueTeamOverride>();
  for (const ov of teamOverrides) {
    if (ov.tier === 'd2') teamMap.set(ov.teamId, ov);
  }
  const driverMap = new Map<string, LeagueDriverOverride>();
  for (const ov of driverOverrides) {
    if (ov.tier === 'd2') driverMap.set(ov.driverId, ov);
  }

  const teams: D2Team[] = [];
  const seenTeamIds = new Set<string>();

  for (const base of D2_TEAMS) {
    seenTeamIds.add(base.id);
    const ov = teamMap.get(base.id);
    if (ov && !ov.active) continue;
    if (ov) {
      teams.push({
        id: base.id,
        name: ov.name,
        shortName: ov.shortName,
        type: ov.teamType,
        primaryColor: ov.primaryColor,
        secondaryColor: ov.secondaryColor,
        logoUrl: ov.logoUrl || undefined,
        colorsConfirmed: true,
        fantasyPrice: ov.fantasyPrice,
      });
    } else {
      teams.push({ ...base });
    }
  }

  for (const ov of teamMap.values()) {
    if (seenTeamIds.has(ov.teamId) || !ov.active) continue;
    teams.push({
      id: ov.teamId,
      name: ov.name,
      shortName: ov.shortName,
      type: ov.teamType,
      primaryColor: ov.primaryColor,
      secondaryColor: ov.secondaryColor,
      logoUrl: ov.logoUrl || undefined,
      colorsConfirmed: true,
      fantasyPrice: ov.fantasyPrice,
    });
  }

  const activeTeamIds = new Set(teams.map((t) => t.id));
  const resolveTeamId = (teamId: string): string =>
    teamId === 'brawn-egp' &&
    !activeTeamIds.has('brawn-egp') &&
    activeTeamIds.has('oved-zulu')
      ? 'oved-zulu'
      : teamId;

  const drivers: D2Driver[] = [];
  const seenDriverIds = new Set<string>();

  for (const base of D2_DRIVERS) {
    seenDriverIds.add(base.id);
    const ov = driverMap.get(base.id);
    if (ov && !ov.active) continue;
    const role: 'Main Driver' | 'Reserve' =
      (ov ? ov.role : base.role) === 'Reserve' ? 'Reserve' : 'Main Driver';
    const nextDriver: D2Driver = ov
      ? {
          id: base.id,
          name: ov.name,
          number: ov.number || 'TBC',
          teamId: resolveTeamId(ov.teamId),
          role,
          academyAffiliation: ov.academyAffiliation || undefined,
          fantasyPrice: ov.fantasyPrice,
        }
      : { ...base };
    if (activeTeamIds.has(nextDriver.teamId)) {
      drivers.push(nextDriver);
    }
  }

  for (const ov of driverMap.values()) {
    if (seenDriverIds.has(ov.driverId) || !ov.active) continue;
    const resolvedTeamId = resolveTeamId(ov.teamId);
    if (!activeTeamIds.has(resolvedTeamId)) continue;
    drivers.push({
      id: ov.driverId,
      name: ov.name,
      number: ov.number || 'TBC',
      teamId: resolvedTeamId,
      role: ov.role === 'Reserve' ? 'Reserve' : 'Main Driver',
      academyAffiliation: ov.academyAffiliation || undefined,
      fantasyPrice: ov.fantasyPrice,
    });
  }

  return { teams, drivers };
}
