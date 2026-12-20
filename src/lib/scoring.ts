import { D2_DRIVERS, D2_TEAMS, D2Driver, D2Team } from '../data/d2Data';
import { DRIVERS, TEAMS } from '../data/leagueData';
import {
  ConstructorStanding,
  DriverStanding,
  FantasyTeam,
  RaceResult,
} from '../types/league';

export interface D2DriverStanding {
  driver: D2Driver;
  team: D2Team;
  points: number;
  wins: number;
  podiums: number;
  poles: number;
  fastestLaps: number;
  bestFinish: number | null;
  raceCount: number;
  fantasyPoints: number;
}

export interface D2ConstructorStanding {
  team: D2Team;
  points: number;
  wins: number;
  podiums: number;
  poles: number;
  fantasyPoints: number;
}

export const RACE_POINTS = [30, 24, 18, 14, 11, 9, 6, 3, 1];
export const SPRINT_POINTS = [10, 8, 6, 4, 3, 2, 1];
export const POLE_POINTS = 1;

export function computeStandings(results: RaceResult[]): {
  driverStandings: DriverStanding[];
  constructorStandings: ConstructorStanding[];
  driverPointsMap: Record<string, number>;
  driverFantasyPointsMap: Record<string, number>;
  constructorFantasyPointsMap: Record<string, number>;
} {
  const driverMap = new Map<string, DriverStanding>();
  const constructorMap = new Map<string, ConstructorStanding>();

  for (const team of TEAMS) {
    constructorMap.set(team.id, {
      team,
      points: 0,
      wins: 0,
      podiums: 0,
      poles: 0,
      fantasyPoints: 0,
    });
  }

  for (const driver of DRIVERS) {
    const team = TEAMS.find((t) => t.id === driver.teamId)!;
    driverMap.set(driver.id, {
      driver,
      team,
      points: 0,
      wins: 0,
      podiums: 0,
      poles: 0,
      fastestLaps: 0,
      bestFinish: null,
      raceCount: 0,
      fantasyPoints: 0,
    });
  }

  const publishedResults = results.filter((r) => r.published);

  for (const result of publishedResults) {
    // Pole position: +1 championship point (and +1 fantasy point)
    if (result.poleDriverId && driverMap.has(result.poleDriverId)) {
      const poleEntry = driverMap.get(result.poleDriverId)!;
      poleEntry.poles += 1;
      poleEntry.points += POLE_POINTS;
      poleEntry.fantasyPoints += POLE_POINTS;
      const teamEntry = constructorMap.get(poleEntry.team.id);
      if (teamEntry) {
        teamEntry.poles += 1;
        teamEntry.points += POLE_POINTS;
        teamEntry.fantasyPoints += POLE_POINTS;
      }
    }

    // Sprint race classification
    result.sprintOrder.forEach((driverId, idx) => {
      const entry = driverMap.get(driverId);
      if (!entry) return;
      const sprintPts = idx < SPRINT_POINTS.length ? SPRINT_POINTS[idx] : 0;
      entry.points += sprintPts;
      entry.fantasyPoints += sprintPts;
      const teamEntry = constructorMap.get(entry.team.id);
      if (teamEntry) {
        teamEntry.points += sprintPts;
        teamEntry.fantasyPoints += sprintPts;
      }
    });

    // Feature race classification
    result.raceOrder.forEach((driverId, idx) => {
      const entry = driverMap.get(driverId);
      if (!entry) return;
      const pos = idx + 1;
      const racePts = idx < RACE_POINTS.length ? RACE_POINTS[idx] : 0;
      const finishBonus = 1; // +1 fantasy point for finishing the race

      entry.points += racePts;
      entry.raceCount += 1;
      entry.fantasyPoints += racePts + finishBonus;
      if (pos === 1) entry.wins += 1;
      if (pos <= 3) entry.podiums += 1;
      if (entry.bestFinish === null || pos < entry.bestFinish) {
        entry.bestFinish = pos;
      }

      const teamEntry = constructorMap.get(entry.team.id);
      if (teamEntry) {
        teamEntry.points += racePts;
        teamEntry.fantasyPoints += racePts;
        if (pos === 1) teamEntry.wins += 1;
        if (pos <= 3) teamEntry.podiums += 1;
      }
    });

    // Fastest lap: +1 stat & +2 Fantasy points (applies to Feature or Sprint-only rounds; 0 championship points)
    if (result.fastestLapDriverId && driverMap.has(result.fastestLapDriverId)) {
      const flEntry = driverMap.get(result.fastestLapDriverId)!;
      flEntry.fastestLaps += 1;
      flEntry.fantasyPoints += 2;
      const teamEntry = constructorMap.get(flEntry.team.id);
      if (teamEntry) teamEntry.fantasyPoints += 2;
    }
  }

  const driverStandings = Array.from(driverMap.values()).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.podiums !== a.podiums) return b.podiums - a.podiums;
    return a.driver.name.localeCompare(b.driver.name);
  });

  const constructorStandings = Array.from(constructorMap.values()).sort(
    (a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return a.team.name.localeCompare(b.team.name);
    }
  );

  const driverPointsMap: Record<string, number> = {};
  const driverFantasyPointsMap: Record<string, number> = {};
  for (const s of driverStandings) {
    driverPointsMap[s.driver.id] = s.points;
    driverFantasyPointsMap[s.driver.id] = s.fantasyPoints;
  }

  const constructorFantasyPointsMap: Record<string, number> = {};
  for (const c of constructorStandings) {
    constructorFantasyPointsMap[c.team.id] = c.fantasyPoints;
  }

  return {
    driverStandings,
    constructorStandings,
    driverPointsMap,
    driverFantasyPointsMap,
    constructorFantasyPointsMap,
  };
}

export function computeD2Standings(results: RaceResult[]): {
  driverStandings: D2DriverStanding[];
  constructorStandings: D2ConstructorStanding[];
  driverPointsMap: Record<string, number>;
  driverFantasyPointsMap: Record<string, number>;
  constructorFantasyPointsMap: Record<string, number>;
} {
  const driverMap = new Map<string, D2DriverStanding>();
  const constructorMap = new Map<string, D2ConstructorStanding>();

  for (const team of D2_TEAMS) {
    constructorMap.set(team.id, {
      team,
      points: 0,
      wins: 0,
      podiums: 0,
      poles: 0,
      fantasyPoints: 0,
    });
  }

  for (const driver of D2_DRIVERS) {
    const team = D2_TEAMS.find((t) => t.id === driver.teamId)!;
    driverMap.set(driver.id, {
      driver,
      team,
      points: 0,
      wins: 0,
      podiums: 0,
      poles: 0,
      fastestLaps: 0,
      bestFinish: null,
      raceCount: 0,
      fantasyPoints: 0,
    });
  }

  const publishedResults = results.filter((r) => r.published);

  for (const result of publishedResults) {
    if (result.poleDriverId && driverMap.has(result.poleDriverId)) {
      const poleEntry = driverMap.get(result.poleDriverId)!;
      poleEntry.poles += 1;
      poleEntry.points += POLE_POINTS;
      poleEntry.fantasyPoints += POLE_POINTS;
      const teamEntry = constructorMap.get(poleEntry.team.id);
      if (teamEntry) {
        teamEntry.poles += 1;
        teamEntry.points += POLE_POINTS;
        teamEntry.fantasyPoints += POLE_POINTS;
      }
    }

    result.sprintOrder.forEach((driverId, idx) => {
      const entry = driverMap.get(driverId);
      if (!entry) return;
      const sprintPts = idx < SPRINT_POINTS.length ? SPRINT_POINTS[idx] : 0;
      entry.points += sprintPts;
      entry.fantasyPoints += sprintPts;
      const teamEntry = constructorMap.get(entry.team.id);
      if (teamEntry) {
        teamEntry.points += sprintPts;
        teamEntry.fantasyPoints += sprintPts;
      }
    });

    result.raceOrder.forEach((driverId, idx) => {
      const entry = driverMap.get(driverId);
      if (!entry) return;
      const pos = idx + 1;
      const racePts = idx < RACE_POINTS.length ? RACE_POINTS[idx] : 0;
      const finishBonus = 1;

      entry.points += racePts;
      entry.raceCount += 1;
      entry.fantasyPoints += racePts + finishBonus;
      if (pos === 1) entry.wins += 1;
      if (pos <= 3) entry.podiums += 1;
      if (entry.bestFinish === null || pos < entry.bestFinish) {
        entry.bestFinish = pos;
      }

      const teamEntry = constructorMap.get(entry.team.id);
      if (teamEntry) {
        teamEntry.points += racePts;
        teamEntry.fantasyPoints += racePts;
        if (pos === 1) teamEntry.wins += 1;
        if (pos <= 3) teamEntry.podiums += 1;
      }
    });

    if (result.fastestLapDriverId && driverMap.has(result.fastestLapDriverId)) {
      const flEntry = driverMap.get(result.fastestLapDriverId)!;
      flEntry.fastestLaps += 1;
      flEntry.fantasyPoints += 2;
      const teamEntry = constructorMap.get(flEntry.team.id);
      if (teamEntry) teamEntry.fantasyPoints += 2;
    }
  }

  const driverStandings = Array.from(driverMap.values()).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.podiums !== a.podiums) return b.podiums - a.podiums;
    return a.driver.name.localeCompare(b.driver.name);
  });

  const constructorStandings = Array.from(constructorMap.values()).sort(
    (a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return a.team.name.localeCompare(b.team.name);
    }
  );

  const driverPointsMap: Record<string, number> = {};
  const driverFantasyPointsMap: Record<string, number> = {};
  for (const s of driverStandings) {
    driverPointsMap[s.driver.id] = s.points;
    driverFantasyPointsMap[s.driver.id] = s.fantasyPoints;
  }

  const constructorFantasyPointsMap: Record<string, number> = {};
  for (const c of constructorStandings) {
    constructorFantasyPointsMap[c.team.id] = c.fantasyPoints;
  }

  return {
    driverStandings,
    constructorStandings,
    driverPointsMap,
    driverFantasyPointsMap,
    constructorFantasyPointsMap,
  };
}

export function computeFantasySquadScore(
  squad: FantasyTeam,
  driverFantasyPointsMap: Record<string, number>,
  constructorFantasyPointsMap: Record<string, number>
): number {
  let total = 0;
  for (const dId of squad.driverIds) {
    const pts = driverFantasyPointsMap[dId] ?? 0;
    total += dId === squad.captainDriverId ? pts * 2 : pts;
  }
  total += constructorFantasyPointsMap[squad.constructorId] ?? 0;
  return total;
}

export function getNextRoundIndex(calendarDates: { dateISO: string; sprintDateISO?: string }[]): number {
  const today = new Date();
  const todayISO = today.toISOString().slice(0, 10);
  const idx = calendarDates.findIndex((r) => r.dateISO >= todayISO);
  return idx === -1 ? calendarDates.length - 1 : idx;
}

export function getCountdownText(targetDateISO: string): string {
  const now = new Date();
  const target = new Date(`${targetDateISO}T16:00:00Z`);
  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) return 'Race Day';
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
  if (days > 0) return `${days}d ${hours}h`;
  const mins = Math.floor((diffMs / (1000 * 60)) % 60);
  return `${hours}h ${mins}m`;
}
