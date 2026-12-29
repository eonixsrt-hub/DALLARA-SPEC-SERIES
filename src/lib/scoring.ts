import { D2_DRIVERS, D2_TEAMS, D2Driver, D2Team } from '../data/d2Data';
import { DRIVERS, TEAMS } from '../data/leagueData';
import {
  ConstructorStanding,
  Driver,
  DriverStanding,
  FANTASY_BUDGET,
  FantasyRoundSnapshot,
  FantasyTeam,
  RaceResult,
  Team,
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

export function computeStandings(
  results: RaceResult[],
  teamsList: Team[] = TEAMS,
  driversList: Driver[] = DRIVERS
): {
  driverStandings: DriverStanding[];
  constructorStandings: ConstructorStanding[];
  driverPointsMap: Record<string, number>;
  driverFantasyPointsMap: Record<string, number>;
  constructorFantasyPointsMap: Record<string, number>;
} {
  const driverMap = new Map<string, DriverStanding>();
  const constructorMap = new Map<string, ConstructorStanding>();

  for (const team of teamsList) {
    constructorMap.set(team.id, {
      team,
      points: 0,
      wins: 0,
      podiums: 0,
      poles: 0,
      fantasyPoints: 0,
    });
  }

  for (const driver of driversList) {
    const team = teamsList.find((t) => t.id === driver.teamId);
    if (!team) continue;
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

    // Sprint race classification (deduplicated so malformed orders cannot double-count)
    const uniqueSprintOrder = Array.from(new Set(result.sprintOrder));
    uniqueSprintOrder.forEach((driverId, idx) => {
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

    // Feature race classification (deduplicated)
    const uniqueRaceOrder = Array.from(new Set(result.raceOrder));
    uniqueRaceOrder.forEach((driverId, idx) => {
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

export function computeD2Standings(
  results: RaceResult[],
  teamsList: D2Team[] = D2_TEAMS,
  driversList: D2Driver[] = D2_DRIVERS
): {
  driverStandings: D2DriverStanding[];
  constructorStandings: D2ConstructorStanding[];
  driverPointsMap: Record<string, number>;
  driverFantasyPointsMap: Record<string, number>;
  constructorFantasyPointsMap: Record<string, number>;
} {
  const driverMap = new Map<string, D2DriverStanding>();
  const constructorMap = new Map<string, D2ConstructorStanding>();

  for (const team of teamsList) {
    constructorMap.set(team.id, {
      team,
      points: 0,
      wins: 0,
      podiums: 0,
      poles: 0,
      fantasyPoints: 0,
    });
  }

  for (const driver of driversList) {
    const team = teamsList.find((t) => t.id === driver.teamId);
    if (!team) continue;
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

    const uniqueSprintOrder = Array.from(new Set(result.sprintOrder));
    uniqueSprintOrder.forEach((driverId, idx) => {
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

    const uniqueRaceOrder = Array.from(new Set(result.raceOrder));
    uniqueRaceOrder.forEach((driverId, idx) => {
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

export interface RoundFantasyPointsEntry {
  roundId: string;
  roundNumber: number;
  driverPts: Record<string, number>;
  constructorPts: Record<string, number>;
}

export interface FantasyRoundScoreBreakdown {
  roundId: string;
  roundNumber: number;
  label: string;
  circuit: string;
  locked: boolean;
  missedBeforeJoin: boolean;
  costAtStart: number;
  overBudget: boolean;
  rawPoints: number;
  earnedPoints: number;
  driverIds: string[];
  constructorId: string;
  captainDriverId: string;
}

export interface FantasySquadBreakdown {
  totalScore: number;
  lockedScore: number;
  lockedRoundCount: number;
  currentCost: number;
  isCurrentlyOverBudget: boolean;
  rounds: FantasyRoundScoreBreakdown[];
}

export function getPublishedScoringResults(results: RaceResult[]): RaceResult[] {
  return [...results]
    .filter((r) => r.published && (r.raceOrder.length > 0 || r.sprintOrder.length > 0))
    .sort((a, b) => a.roundNumber - b.roundNumber);
}

/**
 * Preserves previously locked round snapshots and locks any newly published rounds
 * using the manager's previous lineup (or an empty lineup if joining late after a round finished).
 */
export function buildLockedRoundLineups(
  existingSquad: FantasyTeam | null,
  results: RaceResult[]
): FantasyRoundSnapshot[] {
  const existingList: FantasyRoundSnapshot[] = Array.isArray(existingSquad?.roundLineups)
    ? existingSquad!.roundLineups
        .filter((s) => s && typeof s.roundId === 'string' && Array.isArray(s.driverIds))
        .map((s) => ({
          roundId: s.roundId,
          driverIds: [...s.driverIds],
          constructorId: s.constructorId || '',
          captainDriverId: s.captainDriverId || '',
        }))
    : [];

  const lockedIds = new Set(existingList.map((s) => s.roundId));
  const published = getPublishedScoringResults(results);
  const next = [...existingList];

  for (const r of published) {
    if (lockedIds.has(r.roundId)) continue;
    if (existingSquad && existingSquad.driverIds.length === 3 && existingSquad.constructorId) {
      const cap = existingSquad.driverIds.includes(existingSquad.captainDriverId)
        ? existingSquad.captainDriverId
        : existingSquad.driverIds[0];
      next.push({
        roundId: r.roundId,
        driverIds: [...existingSquad.driverIds],
        constructorId: existingSquad.constructorId,
        captainDriverId: cap,
      });
    } else {
      next.push({
        roundId: r.roundId,
        driverIds: [],
        constructorId: '',
        captainDriverId: '',
      });
    }
    lockedIds.add(r.roundId);
  }

  return next.slice(0, 15);
}

export function computePerRoundFantasyPoints(
  results: RaceResult[],
  driversList: { id: string; teamId: string }[]
): RoundFantasyPointsEntry[] {
  const driverTeamMap = new Map(driversList.map((d) => [d.id, d.teamId]));
  const published = getPublishedScoringResults(results);

  return published.map((result) => {
    const driverPts: Record<string, number> = {};
    const constructorPts: Record<string, number> = {};

    const addDriverPts = (dId: string, pts: number) => {
      driverPts[dId] = (driverPts[dId] ?? 0) + pts;
    };
    const addTeamPts = (tId: string | undefined, pts: number) => {
      if (!tId) return;
      constructorPts[tId] = (constructorPts[tId] ?? 0) + pts;
    };

    if (result.poleDriverId && driverTeamMap.has(result.poleDriverId)) {
      addDriverPts(result.poleDriverId, POLE_POINTS);
      addTeamPts(driverTeamMap.get(result.poleDriverId), POLE_POINTS);
    }

    const uniqueSprintOrder = Array.from(new Set(result.sprintOrder));
    uniqueSprintOrder.forEach((driverId, idx) => {
      if (!driverTeamMap.has(driverId)) return;
      const sprintPts = idx < SPRINT_POINTS.length ? SPRINT_POINTS[idx] : 0;
      addDriverPts(driverId, sprintPts);
      addTeamPts(driverTeamMap.get(driverId), sprintPts);
    });

    const uniqueRaceOrder = Array.from(new Set(result.raceOrder));
    uniqueRaceOrder.forEach((driverId, idx) => {
      if (!driverTeamMap.has(driverId)) return;
      const racePts = idx < RACE_POINTS.length ? RACE_POINTS[idx] : 0;
      const finishBonus = 1;
      addDriverPts(driverId, racePts + finishBonus);
      addTeamPts(driverTeamMap.get(driverId), racePts);
    });

    if (result.fastestLapDriverId && driverTeamMap.has(result.fastestLapDriverId)) {
      addDriverPts(result.fastestLapDriverId, 2);
      addTeamPts(driverTeamMap.get(result.fastestLapDriverId), 2);
    }

    return {
      roundId: result.roundId,
      roundNumber: result.roundNumber,
      driverPts,
      constructorPts,
    };
  });
}

function getPriceEnteringRound(
  quote: DriverPriceQuote | undefined,
  fallbackPrice: number,
  roundNumber: number
): number {
  if (!quote || !quote.history || quote.history.length === 0) {
    return roundToTenth(fallbackPrice);
  }
  let chosen = quote.history[0].price;
  for (const h of quote.history) {
    if (h.roundNumber < roundNumber) {
      chosen = h.price;
    }
  }
  return roundToTenth(chosen);
}

export function computeSquadCurrentCost(
  driverIds: string[],
  constructorId: string,
  driversList: PriceableDriver[],
  teamsList: PriceableTeam[],
  driverPrices?: Record<string, DriverPriceQuote>,
  teamPrices?: Record<string, DriverPriceQuote>
): number {
  let sum = 0;
  for (const dId of driverIds) {
    const drv = driversList.find((d) => d.id === dId);
    sum += drv ? driverPrices?.[drv.id]?.currentPrice ?? drv.fantasyPrice : 0;
  }
  if (constructorId) {
    const tm = teamsList.find((t) => t.id === constructorId);
    sum += tm ? teamPrices?.[tm.id]?.currentPrice ?? tm.fantasyPrice : 0;
  }
  return roundToTenth(sum);
}

export function computeFantasySquadBreakdown(
  squad: FantasyTeam,
  results: RaceResult[],
  driversList: PriceableDriver[],
  teamsList: PriceableTeam[],
  driverPrices?: Record<string, DriverPriceQuote>,
  teamPrices?: Record<string, DriverPriceQuote>,
  roundsList: RoundRef[] = []
): FantasySquadBreakdown {
  const perRound = computePerRoundFantasyPoints(results, driversList);
  const roundRefMap = new Map(roundsList.map((r) => [r.id, r]));
  const snapshotMap = new Map<string, FantasyRoundSnapshot>();
  if (Array.isArray(squad.roundLineups)) {
    for (const s of squad.roundLineups) {
      if (s && typeof s.roundId === 'string') {
        snapshotMap.set(s.roundId, s);
      }
    }
  }

  let totalScore = 0;
  let lockedScore = 0;
  let lockedRoundCount = 0;
  const rounds: FantasyRoundScoreBreakdown[] = [];

  for (const entry of perRound) {
    const snapshot = snapshotMap.get(entry.roundId);
    const activeDriverIds = snapshot ? snapshot.driverIds : squad.driverIds;
    const activeConstructorId = snapshot ? snapshot.constructorId : squad.constructorId;
    const activeCaptainId = snapshot ? snapshot.captainDriverId : squad.captainDriverId;
    const missedBeforeJoin = activeDriverIds.length === 0 && !activeConstructorId;

    let costAtStart = 0;
    if (!missedBeforeJoin) {
      for (const dId of activeDriverIds) {
        const drv = driversList.find((d) => d.id === dId);
        if (drv) {
          costAtStart += getPriceEnteringRound(
            driverPrices?.[drv.id],
            drv.fantasyPrice,
            entry.roundNumber
          );
        }
      }
      if (activeConstructorId) {
        const tm = teamsList.find((t) => t.id === activeConstructorId);
        if (tm) {
          costAtStart += getPriceEnteringRound(
            teamPrices?.[tm.id],
            tm.fantasyPrice,
            entry.roundNumber
          );
        }
      }
      costAtStart = roundToTenth(costAtStart);
    }

    const overBudget = !missedBeforeJoin && costAtStart > FANTASY_BUDGET + 0.001;

    let rawPoints = 0;
    if (!missedBeforeJoin) {
      for (const dId of activeDriverIds) {
        const base = entry.driverPts[dId] ?? 0;
        rawPoints += dId === activeCaptainId ? base * 2 : base;
      }
      rawPoints += entry.constructorPts[activeConstructorId] ?? 0;
    }

    const earnedPoints = overBudget || missedBeforeJoin ? 0 : rawPoints;
    totalScore += earnedPoints;
    lockedScore += earnedPoints;
    lockedRoundCount += 1;

    const ref = roundRefMap.get(entry.roundId);
    rounds.push({
      roundId: entry.roundId,
      roundNumber: entry.roundNumber,
      label: `R${entry.roundNumber}`,
      circuit: ref?.shortName || ref?.circuit || `Round ${entry.roundNumber}`,
      locked: Boolean(snapshot),
      missedBeforeJoin,
      costAtStart,
      overBudget,
      rawPoints,
      earnedPoints,
      driverIds: [...activeDriverIds],
      constructorId: activeConstructorId,
      captainDriverId: activeCaptainId,
    });
  }

  const currentCost = computeSquadCurrentCost(
    squad.driverIds,
    squad.constructorId,
    driversList,
    teamsList,
    driverPrices,
    teamPrices
  );

  return {
    totalScore,
    lockedScore,
    lockedRoundCount,
    currentCost,
    isCurrentlyOverBudget: currentCost > FANTASY_BUDGET + 0.001,
    rounds,
  };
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

export interface PriceableDriver {
  id: string;
  name: string;
  teamId: string;
  role: string;
  fantasyPrice: number;
}

export interface PriceableTeam {
  id: string;
  name: string;
  fantasyPrice: number;
}

export interface RoundRef {
  id: string;
  roundNumber: number;
  shortName: string;
  circuit: string;
}

export interface DriverPriceQuote {
  id: string;
  basePrice: number;
  currentPrice: number;
  delta: number;
  lastDelta: number;
  history: { roundNumber: number; label: string; price: number }[];
  recentForm: (number | null)[];
}

export interface PriceMover {
  id: string;
  name: string;
  kind: 'driver' | 'team';
  currentPrice: number;
  delta: number;
  lastDelta: number;
}

function roundToTenth(val: number): number {
  return Math.round(val * 10) / 10;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Computes deterministic, live Fantasy market prices from published race results.
 * Strong finishes, wins, podiums, poles, and fastest laps nudge value up;
 * missed rounds or low finishes nudge value down gently to reward bargain hunting.
 */
export function computeDynamicFantasyPrices(
  results: RaceResult[],
  driversList: PriceableDriver[],
  teamsList: PriceableTeam[],
  roundsList: RoundRef[]
): {
  driverPrices: Record<string, DriverPriceQuote>;
  teamPrices: Record<string, DriverPriceQuote>;
  topRisers: PriceMover[];
  topDrops: PriceMover[];
  classifiedCount: number;
} {
  const published = [...results]
    .filter((r) => r.published && (r.raceOrder.length > 0 || r.sprintOrder.length > 0))
    .sort((a, b) => a.roundNumber - b.roundNumber);

  const driverPrices: Record<string, DriverPriceQuote> = {};
  const teamPrices: Record<string, DriverPriceQuote> = {};

  const roundLookup = new Map(roundsList.map((r) => [r.id, r]));

  for (const d of driversList) {
    let price = roundToTenth(d.fantasyPrice);
    let lastDelta = 0;
    const history: { roundNumber: number; label: string; price: number }[] = [
      { roundNumber: 0, label: 'Base', price },
    ];
    const allPositions: (number | null)[] = [];

    for (const r of published) {
      const uniqueRace = Array.from(new Set(r.raceOrder));
      const raceIdx = uniqueRace.indexOf(d.id);
      const uniqueSprint = Array.from(new Set(r.sprintOrder));
      const sprintIdx = uniqueSprint.indexOf(d.id);
      let step = 0;

      if (raceIdx >= 0) {
        const pos = raceIdx + 1;
        allPositions.push(pos);
        if (pos === 1) step += 0.7;
        else if (pos === 2) step += 0.5;
        else if (pos === 3) step += 0.3;
        else if (pos <= 5) step += 0.1;
        else if (pos <= 7) step -= 0.1;
        else step -= 0.3;
      } else if (uniqueRace.length > 0 && d.role !== 'Reserve') {
        allPositions.push(null);
        step -= 0.2;
      }

      if (sprintIdx >= 0 && sprintIdx < 3) step += 0.2;
      if (r.poleDriverId === d.id) step += 0.2;
      if (r.fastestLapDriverId === d.id) step += 0.2;

      const minPrice = d.role === 'Reserve' ? 2.0 : Math.max(4.0, roundToTenth(d.fantasyPrice - 4.0));
      const maxPrice = d.role === 'Reserve' ? Math.min(40.0, roundToTenth(d.fantasyPrice + 3.0)) : Math.min(40.0, roundToTenth(d.fantasyPrice + 6.0));
      const nextPrice = roundToTenth(clamp(price + step, minPrice, maxPrice));
      lastDelta = roundToTenth(nextPrice - price);
      price = nextPrice;

      const ref = roundLookup.get(r.roundId);
      history.push({
        roundNumber: r.roundNumber,
        label: ref ? `R${r.roundNumber}` : `R${r.roundNumber}`,
        price,
      });
    }

    driverPrices[d.id] = {
      id: d.id,
      basePrice: roundToTenth(d.fantasyPrice),
      currentPrice: price,
      delta: roundToTenth(price - roundToTenth(d.fantasyPrice)),
      lastDelta,
      history,
      recentForm: allPositions.slice(-3),
    };
  }

  for (const t of teamsList) {
    let price = roundToTenth(t.fantasyPrice);
    let lastDelta = 0;
    const history: { roundNumber: number; label: string; price: number }[] = [
      { roundNumber: 0, label: 'Base', price },
    ];
    const teamDriverIds = new Set(driversList.filter((d) => d.teamId === t.id).map((d) => d.id));
    const bestPositions: (number | null)[] = [];

    for (const r of published) {
      const uniqueRace = Array.from(new Set(r.raceOrder));
      let roundPts = 0;
      let bestPos: number | null = null;
      uniqueRace.forEach((dId, idx) => {
        if (!teamDriverIds.has(dId)) return;
        roundPts += idx < RACE_POINTS.length ? RACE_POINTS[idx] : 0;
        if (bestPos === null || idx + 1 < bestPos) bestPos = idx + 1;
      });
      if (uniqueRace.length > 0) {
        bestPositions.push(bestPos);
      }

      let step = 0;
      if (uniqueRace.length > 0) {
        if (roundPts >= 40) step = 0.8;
        else if (roundPts >= 28) step = 0.5;
        else if (roundPts >= 18) step = 0.3;
        else if (roundPts >= 10) step = 0.1;
        else if (roundPts >= 4) step = -0.1;
        else step = -0.3;
      } else {
        // Sprint-only round: nudge upward for strong sprint finishes without penalising unrun feature races
        const uniqueSprint = Array.from(new Set(r.sprintOrder));
        let sprintPts = 0;
        uniqueSprint.forEach((dId, idx) => {
          if (!teamDriverIds.has(dId)) return;
          sprintPts += idx < SPRINT_POINTS.length ? SPRINT_POINTS[idx] : 0;
        });
        if (sprintPts >= 10) step = 0.3;
        else if (sprintPts >= 5) step = 0.1;
      }

      const minPrice = Math.max(4.0, roundToTenth(t.fantasyPrice - 5.0));
      const maxPrice = Math.min(45.0, roundToTenth(t.fantasyPrice + 7.0));
      const nextPrice = roundToTenth(clamp(price + step, minPrice, maxPrice));
      lastDelta = roundToTenth(nextPrice - price);
      price = nextPrice;

      history.push({
        roundNumber: r.roundNumber,
        label: `R${r.roundNumber}`,
        price,
      });
    }

    teamPrices[t.id] = {
      id: t.id,
      basePrice: roundToTenth(t.fantasyPrice),
      currentPrice: price,
      delta: roundToTenth(price - roundToTenth(t.fantasyPrice)),
      lastDelta,
      history,
      recentForm: bestPositions.slice(-3),
    };
  }

  const allMovers: PriceMover[] = [
    ...driversList.map((d) => ({
      id: d.id,
      name: d.name,
      kind: 'driver' as const,
      currentPrice: driverPrices[d.id].currentPrice,
      delta: driverPrices[d.id].delta,
      lastDelta: driverPrices[d.id].lastDelta,
    })),
    ...teamsList.map((t) => ({
      id: t.id,
      name: t.name,
      kind: 'team' as const,
      currentPrice: teamPrices[t.id].currentPrice,
      delta: teamPrices[t.id].delta,
      lastDelta: teamPrices[t.id].lastDelta,
    })),
  ];

  const topRisers = allMovers
    .filter((m) => m.delta > 0)
    .sort((a, b) => b.delta - a.delta || b.lastDelta - a.lastDelta)
    .slice(0, 4);

  const topDrops = allMovers
    .filter((m) => m.delta < 0)
    .sort((a, b) => a.delta - b.delta || a.lastDelta - b.lastDelta)
    .slice(0, 4);

  return {
    driverPrices,
    teamPrices,
    topRisers,
    topDrops,
    classifiedCount: published.length,
  };
}

export interface RoundBreakdown {
  roundId: string;
  roundNumber: number;
  label: string;
  circuit: string;
  finishPos: number | null;
  sprintPos: number | null;
  isPole: boolean;
  isFastestLap: boolean;
  pointsEarned: number;
  cumulativePoints: number;
}

export interface DriverCareerSummary {
  totalPoints: number;
  wins: number;
  podiums: number;
  poles: number;
  fastestLaps: number;
  races: number;
  bestFinish: number | null;
  avgFinish: number | null;
  history: RoundBreakdown[];
}

export function computeDriverCareer(
  driverId: string,
  results: RaceResult[],
  roundsList: RoundRef[]
): DriverCareerSummary {
  const published = [...results]
    .filter(
      (r) =>
        r.published &&
        (r.raceOrder.length > 0 ||
          r.sprintOrder.length > 0 ||
          Boolean(r.poleDriverId) ||
          Boolean(r.fastestLapDriverId))
    )
    .sort((a, b) => a.roundNumber - b.roundNumber);
  const roundMap = new Map(roundsList.map((r) => [r.id, r]));

  let totalPoints = 0;
  let wins = 0;
  let podiums = 0;
  let poles = 0;
  let fastestLaps = 0;
  let races = 0;
  let posSum = 0;
  let bestFinish: number | null = null;
  const history: RoundBreakdown[] = [];

  for (const r of published) {
    const uniqueRace = Array.from(new Set(r.raceOrder));
    const uniqueSprint = Array.from(new Set(r.sprintOrder));
    const rIdx = uniqueRace.indexOf(driverId);
    const sIdx = uniqueSprint.indexOf(driverId);
    const isPole = r.poleDriverId === driverId;
    const isFastestLap = r.fastestLapDriverId === driverId;

    let roundPts = 0;
    let finishPos: number | null = null;
    let sprintPos: number | null = null;

    if (isPole) {
      poles += 1;
      roundPts += POLE_POINTS;
    }
    if (isFastestLap) {
      fastestLaps += 1;
    }
    if (sIdx >= 0) {
      sprintPos = sIdx + 1;
      roundPts += sIdx < SPRINT_POINTS.length ? SPRINT_POINTS[sIdx] : 0;
    }
    if (rIdx >= 0) {
      finishPos = rIdx + 1;
      races += 1;
      posSum += finishPos;
      roundPts += rIdx < RACE_POINTS.length ? RACE_POINTS[rIdx] : 0;
      if (finishPos === 1) wins += 1;
      if (finishPos <= 3) podiums += 1;
      if (bestFinish === null || finishPos < bestFinish) bestFinish = finishPos;
    }

    totalPoints += roundPts;
    const ref = roundMap.get(r.roundId);
    history.push({
      roundId: r.roundId,
      roundNumber: r.roundNumber,
      label: ref ? `R${r.roundNumber}` : `R${r.roundNumber}`,
      circuit: ref?.circuit || `Round ${r.roundNumber}`,
      finishPos,
      sprintPos,
      isPole,
      isFastestLap,
      pointsEarned: roundPts,
      cumulativePoints: totalPoints,
    });
  }

  return {
    totalPoints,
    wins,
    podiums,
    poles,
    fastestLaps,
    races,
    bestFinish,
    avgFinish: races > 0 ? Math.round((posSum / races) * 10) / 10 : null,
    history,
  };
}

export interface TeamCareerSummary {
  totalPoints: number;
  wins: number;
  podiums: number;
  poles: number;
  fastestLaps: number;
  roundsRaced: number;
  history: {
    roundId: string;
    roundNumber: number;
    label: string;
    circuit: string;
    pointsEarned: number;
    cumulativePoints: number;
    bestFinish: number | null;
  }[];
}

export function computeTeamCareer(
  teamId: string,
  driversList: { id: string; teamId: string }[],
  results: RaceResult[],
  roundsList: RoundRef[]
): TeamCareerSummary {
  const memberIds = new Set(driversList.filter((d) => d.teamId === teamId).map((d) => d.id));
  const published = [...results]
    .filter(
      (r) =>
        r.published &&
        (r.raceOrder.length > 0 ||
          r.sprintOrder.length > 0 ||
          Boolean(r.poleDriverId) ||
          Boolean(r.fastestLapDriverId))
    )
    .sort((a, b) => a.roundNumber - b.roundNumber);
  const roundMap = new Map(roundsList.map((r) => [r.id, r]));

  let totalPoints = 0;
  let wins = 0;
  let podiums = 0;
  let poles = 0;
  let fastestLaps = 0;
  let roundsRaced = 0;
  const history: TeamCareerSummary['history'] = [];

  for (const r of published) {
    const uniqueRace = Array.from(new Set(r.raceOrder));
    const uniqueSprint = Array.from(new Set(r.sprintOrder));
    let roundPts = 0;
    let bestFinish: number | null = null;
    let participated = false;

    if (r.poleDriverId && memberIds.has(r.poleDriverId)) {
      poles += 1;
      roundPts += POLE_POINTS;
      participated = true;
    }
    if (r.fastestLapDriverId && memberIds.has(r.fastestLapDriverId)) {
      fastestLaps += 1;
    }

    uniqueSprint.forEach((dId, idx) => {
      if (!memberIds.has(dId)) return;
      participated = true;
      roundPts += idx < SPRINT_POINTS.length ? SPRINT_POINTS[idx] : 0;
    });

    uniqueRace.forEach((dId, idx) => {
      if (!memberIds.has(dId)) return;
      participated = true;
      const pos = idx + 1;
      roundPts += idx < RACE_POINTS.length ? RACE_POINTS[idx] : 0;
      if (pos === 1) wins += 1;
      if (pos <= 3) podiums += 1;
      if (bestFinish === null || pos < bestFinish) bestFinish = pos;
    });

    if (participated) roundsRaced += 1;
    totalPoints += roundPts;
    const ref = roundMap.get(r.roundId);
    history.push({
      roundId: r.roundId,
      roundNumber: r.roundNumber,
      label: `R${r.roundNumber}`,
      circuit: ref?.circuit || `Round ${r.roundNumber}`,
      pointsEarned: roundPts,
      cumulativePoints: totalPoints,
      bestFinish,
    });
  }

  return {
    totalPoints,
    wins,
    podiums,
    poles,
    fastestLaps,
    roundsRaced,
    history,
  };
}

export interface HeadToHeadSummary {
  a: DriverCareerSummary;
  b: DriverCareerSummary;
  raceAheadA: number;
  raceAheadB: number;
  sharedRaces: number;
  rounds: {
    roundId: string;
    roundNumber: number;
    circuit: string;
    posA: number | null;
    posB: number | null;
    ptsA: number;
    ptsB: number;
    winner: 'a' | 'b' | 'tie' | null;
  }[];
}

export function computeHeadToHead(
  driverAId: string,
  driverBId: string,
  results: RaceResult[],
  roundsList: RoundRef[]
): HeadToHeadSummary {
  const a = computeDriverCareer(driverAId, results, roundsList);
  const b = computeDriverCareer(driverBId, results, roundsList);
  const bMap = new Map(b.history.map((h) => [h.roundId, h]));

  let raceAheadA = 0;
  let raceAheadB = 0;
  let sharedRaces = 0;
  const rounds: HeadToHeadSummary['rounds'] = [];

  for (const hA of a.history) {
    const hB = bMap.get(hA.roundId);
    const posA = hA.finishPos;
    const posB = hB?.finishPos ?? null;
    let winner: 'a' | 'b' | 'tie' | null = null;

    if (posA !== null && posB !== null) {
      sharedRaces += 1;
      if (posA < posB) {
        raceAheadA += 1;
        winner = 'a';
      } else if (posB < posA) {
        raceAheadB += 1;
        winner = 'b';
      } else {
        winner = 'tie';
      }
    }

    rounds.push({
      roundId: hA.roundId,
      roundNumber: hA.roundNumber,
      circuit: hA.circuit,
      posA,
      posB,
      ptsA: hA.pointsEarned,
      ptsB: hB?.pointsEarned ?? 0,
      winner,
    });
  }

  return { a, b, raceAheadA, raceAheadB, sharedRaces, rounds };
}
