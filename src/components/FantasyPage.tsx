import { User } from 'firebase/auth';
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  Crown,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  CALENDAR,
  DRIVERS,
  TEAMS,
} from '../data/leagueData';
import {
  computeFantasySquadBreakdown,
  DriverPriceQuote,
  PriceMover,
  RACE_POINTS,
  RoundRef,
  SPRINT_POINTS,
} from '../lib/scoring';
import { Driver, FANTASY_BUDGET, FantasyTeam, RaceResult, Team } from '../types/league';
import { PageBanner } from './PageBanner';
import { TeamLogo } from './TeamLogo';

interface FantasyPageProps {
  teams?: Team[];
  drivers?: Driver[];
  rosterLoaded?: boolean;
  results?: RaceResult[];
  rounds?: RoundRef[];
  user: User | null;
  mySquad: FantasyTeam | null;
  leaderboard: FantasyTeam[];
  driverFantasyPointsMap: Record<string, number>;
  constructorFantasyPointsMap: Record<string, number>;
  driverPrices?: Record<string, DriverPriceQuote>;
  teamPrices?: Record<string, DriverPriceQuote>;
  topRisers?: PriceMover[];
  topDrops?: PriceMover[];
  classifiedCount?: number;
  onOpenDriver?: (driverId: string) => void;
  onOpenTeam?: (teamId: string) => void;
  onSignIn: () => void;
  onSaveSquad: (data: {
    managerName: string;
    teamName: string;
    driverIds: string[];
    constructorId: string;
    captainDriverId: string;
    publicLeaderboard: boolean;
  }) => Promise<void>;
  onDeleteSquad: () => Promise<void>;
}

type FantasyTab = 'builder' | 'leaderboard' | 'rules';

function formatDelta(delta: number): string {
  const sign = delta > 0 ? '+' : '-';
  return `${sign}$${Math.abs(delta).toFixed(1)}M`;
}

export function FantasyPage({
  teams = TEAMS,
  drivers = DRIVERS,
  rosterLoaded = true,
  results = [],
  rounds = CALENDAR,
  user,
  mySquad,
  leaderboard,
  driverFantasyPointsMap,
  constructorFantasyPointsMap,
  driverPrices,
  teamPrices,
  topRisers = [],
  topDrops = [],
  classifiedCount = 0,
  onOpenDriver,
  onOpenTeam,
  onSignIn,
  onSaveSquad,
  onDeleteSquad,
}: FantasyPageProps) {
  const findDriver = (id: string) => drivers.find((d) => d.id === id);
  const findTeam = (id: string) => teams.find((t) => t.id === id);
  const getDriverPrice = (driver: Driver) =>
    driverPrices?.[driver.id]?.currentPrice ?? driver.fantasyPrice;
  const getTeamPrice = (team: Team) =>
    teamPrices?.[team.id]?.currentPrice ?? team.fantasyPrice;

  const [tab, setTab] = useState<FantasyTab>('builder');
  const [teamFilter, setTeamFilter] = useState<string>('all');
  const [expandedOwnerId, setExpandedOwnerId] = useState<string | null>(null);

  const [teamName, setTeamName] = useState(mySquad?.teamName || '');
  const [managerName, setManagerName] = useState(
    mySquad?.managerName || user?.displayName?.slice(0, 32) || ''
  );
  const [selectedDrivers, setSelectedDrivers] = useState<string[]>(
    mySquad?.driverIds || []
  );
  const [selectedConstructor, setSelectedConstructor] = useState<string>(
    mySquad?.constructorId || ''
  );
  const [captainId, setCaptainId] = useState<string>(
    mySquad?.captainDriverId || ''
  );
  const [publicLeaderboard, setPublicLeaderboard] = useState<boolean>(
    mySquad?.publicLeaderboard ?? true
  );

  const [saving, setSaving] = useState(false);
  const [swapDriverId, setSwapDriverId] = useState<string | null>(null);
  const squadPanelRef = useRef<HTMLDivElement | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const hydratedKeyRef = useRef<string>('');
  const prevUidRef = useRef<string>(user?.uid || '');
  const squadIdentityKey = mySquad
    ? `${rosterLoaded ? 'r' : 'w'}|${user?.uid || ''}|${mySquad.ownerId}|${mySquad.teamName}|${mySquad.managerName}|${mySquad.driverIds.join(',')}|${mySquad.constructorId}|${mySquad.captainDriverId}|${mySquad.publicLeaderboard ? '1' : '0'}|${mySquad.roundLineups?.length ?? 0}`
    : `${rosterLoaded ? 'r' : 'w'}|${user?.uid || ''}|none`;

  useEffect(() => {
    if (hydratedKeyRef.current === squadIdentityKey) return;
    hydratedKeyRef.current = squadIdentityKey;

    const currentUid = user?.uid || '';
    const wasGuestSigningIn = !prevUidRef.current && Boolean(currentUid);
    const sameNoSquadUser = prevUidRef.current === currentUid && !mySquad;
    prevUidRef.current = currentUid;

    if (mySquad) {
      const validDrivers = rosterLoaded
        ? mySquad.driverIds.filter((id) => Boolean(drivers.find((d) => d.id === id)))
        : [...mySquad.driverIds];
      const validConstructor = rosterLoaded
        ? teams.some((t) => t.id === mySquad.constructorId)
          ? mySquad.constructorId
          : ''
        : mySquad.constructorId;
      const validCaptain = validDrivers.includes(mySquad.captainDriverId)
        ? mySquad.captainDriverId
        : validDrivers[0] || '';
      const removedAny =
        rosterLoaded &&
        (validDrivers.length !== mySquad.driverIds.length ||
          Boolean(mySquad.constructorId && !validConstructor));

      setTeamName(mySquad.teamName);
      setManagerName(mySquad.managerName);
      setSelectedDrivers(validDrivers);
      setSelectedConstructor(validConstructor);
      setCaptainId(validCaptain);
      setPublicLeaderboard(mySquad.publicLeaderboard);
      setSwapDriverId(null);
      setFeedback(
        removedAny
          ? {
              type: 'error',
              text: 'A driver or team from your saved squad is no longer on the DSS1 grid. Pick a replacement and save your lineup.',
            }
          : null
      );
    } else if (wasGuestSigningIn || sameNoSquadUser) {
      if (wasGuestSigningIn && user?.displayName) {
        setManagerName((prev) => (prev.trim() ? prev : user.displayName!.slice(0, 32)));
      }
    } else {
      setTeamName('');
      setManagerName(user?.displayName?.slice(0, 32) || '');
      setSelectedDrivers([]);
      setSelectedConstructor('');
      setCaptainId('');
      setPublicLeaderboard(true);
      setSwapDriverId(null);
      setFeedback(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [squadIdentityKey, user?.displayName]);

  // Prune only genuinely removed roster IDs once overrides have loaded
  useEffect(() => {
    if (!rosterLoaded) return;
    setSelectedDrivers((prev) => {
      const next = prev.filter((id) => drivers.some((d) => d.id === id));
      return next.length === prev.length ? prev : next;
    });
    setSelectedConstructor((prev) =>
      prev && !teams.some((t) => t.id === prev) ? '' : prev
    );
  }, [drivers, teams, rosterLoaded]);

  useEffect(() => {
    setCaptainId((cap) => {
      if (selectedDrivers.length === 0) return cap ? '' : cap;
      return selectedDrivers.includes(cap) ? cap : selectedDrivers[0];
    });
  }, [selectedDrivers]);

  const totalCost = useMemo(() => {
    let sum = 0;
    for (const dId of selectedDrivers) {
      const drv = drivers.find((d) => d.id === dId);
      sum += drv ? driverPrices?.[drv.id]?.currentPrice ?? drv.fantasyPrice : 0;
    }
    if (selectedConstructor) {
      const tm = teams.find((t) => t.id === selectedConstructor);
      sum += tm ? teamPrices?.[tm.id]?.currentPrice ?? tm.fantasyPrice : 0;
    }
    return Number(sum.toFixed(1));
  }, [selectedDrivers, selectedConstructor, drivers, teams, driverPrices, teamPrices]);

  const remainingBudget = Number((FANTASY_BUDGET - totalCost).toFixed(1));

  const isOverBudget = totalCost > FANTASY_BUDGET + 0.001;

  const myBreakdown = useMemo(() => {
    if (!mySquad) return null;
    return computeFantasySquadBreakdown(
      mySquad,
      results,
      drivers,
      teams,
      driverPrices,
      teamPrices,
      rounds
    );
  }, [mySquad, results, drivers, teams, driverPrices, teamPrices, rounds]);

  const rankedLeaderboard = useMemo(() => {
    return leaderboard
      .map((entry) => {
        const breakdown = computeFantasySquadBreakdown(
          entry,
          results,
          drivers,
          teams,
          driverPrices,
          teamPrices,
          rounds
        );
        return {
          entry,
          score: breakdown.totalScore,
          breakdown,
        };
      })
      .sort((a, b) => b.score - a.score);
  }, [leaderboard, results, drivers, teams, driverPrices, teamPrices, rounds]);

  const toggleDriver = (driverId: string) => {
    setFeedback(null);
    if (selectedDrivers.includes(driverId)) {
      const next = selectedDrivers.filter((id) => id !== driverId);
      setSelectedDrivers(next);
      setSwapDriverId(null);
      if (captainId === driverId) {
        setCaptainId(next[0] || '');
      }
      const removed = findDriver(driverId);
      if (removed) {
        setFeedback({
          type: 'success',
          text: `Removed ${removed.name} (${next.length}/3 drivers picked).`,
        });
      }
      return;
    }
    const driver = findDriver(driverId);
    if (!driver) return;
    if (selectedDrivers.length >= 3) {
      setSwapDriverId((prev) => (prev === driverId ? null : driverId));
      return;
    }
    const next = [...selectedDrivers, driverId];
    const nextTotal = Number((totalCost + getDriverPrice(driver)).toFixed(1));
    setSelectedDrivers(next);
    setSwapDriverId(null);
    if (!captainId) setCaptainId(driverId);
    if (nextTotal > FANTASY_BUDGET + 0.001) {
      setFeedback({
        type: 'error',
        text: `Added ${driver.name} — $${(nextTotal - FANTASY_BUDGET).toFixed(1)}M over cap. Swap down to save.`,
      });
    } else {
      setFeedback({
        type: 'success',
        text: `Added ${driver.name} (${next.length}/3 drivers picked).`,
      });
    }
  };

  const swapDriver = (incomingId: string, outgoingId: string) => {
    const incoming = findDriver(incomingId);
    const outgoing = findDriver(outgoingId);
    if (!incoming || !outgoing) return;
    const next = selectedDrivers.map((id) => (id === outgoingId ? incomingId : id));
    const nextTotal = Number(
      (totalCost - getDriverPrice(outgoing) + getDriverPrice(incoming)).toFixed(1)
    );
    setSelectedDrivers(next);
    if (captainId === outgoingId) {
      setCaptainId(incomingId);
    }
    setSwapDriverId(null);
    if (nextTotal > FANTASY_BUDGET + 0.001) {
      setFeedback({
        type: 'error',
        text: `Swapped in ${incoming.name} for ${outgoing.name} — $${(nextTotal - FANTASY_BUDGET).toFixed(1)}M over cap. Swap down to save.`,
      });
    } else {
      setFeedback({
        type: 'success',
        text: `Swapped ${outgoing.name} for ${incoming.name}.`,
      });
    }
  };

  const selectConstructor = (teamId: string) => {
    setFeedback(null);
    if (selectedConstructor === teamId) {
      setSelectedConstructor('');
      return;
    }
    const team = findTeam(teamId);
    if (!team) return;
    const oldTeam = selectedConstructor ? findTeam(selectedConstructor) : undefined;
    const oldPrice = oldTeam ? getTeamPrice(oldTeam) : 0;
    const nextTotal = Number((totalCost - oldPrice + getTeamPrice(team)).toFixed(1));
    setSelectedConstructor(teamId);
    if (nextTotal > FANTASY_BUDGET + 0.001) {
      setFeedback({
        type: 'error',
        text: `Selected ${team.name} — $${(nextTotal - FANTASY_BUDGET).toFixed(1)}M over cap. Swap down to save.`,
      });
    } else {
      setFeedback({
        type: 'success',
        text: `Selected ${team.name} as your constructor.`,
      });
    }
  };

  const handleSave = async () => {
    setFeedback(null);
    if (!user) {
      onSignIn();
      return;
    }
    if (teamName.trim().length < 2 || teamName.trim().length > 48) {
      setFeedback({
        type: 'error',
        text: 'Enter a squad name between 2 and 48 characters.',
      });
      return;
    }
    if (managerName.trim().length < 2 || managerName.trim().length > 40) {
      setFeedback({
        type: 'error',
        text: 'Enter a manager handle between 2 and 40 characters.',
      });
      return;
    }
    if (selectedDrivers.length !== 3) {
      setFeedback({
        type: 'error',
        text: 'Select exactly 3 drivers to complete your lineup.',
      });
      return;
    }
    if (!selectedConstructor) {
      setFeedback({
        type: 'error',
        text: 'Select 1 constructor to complete your lineup.',
      });
      return;
    }
    if (totalCost > FANTASY_BUDGET + 0.001) {
      setFeedback({
        type: 'error',
        text: `Your squad is $${totalCost.toFixed(1)}M ($${(totalCost - FANTASY_BUDGET).toFixed(1)}M over the $${FANTASY_BUDGET.toFixed(1)}M cap). Swap a driver or constructor to get under budget before saving.`,
      });
      return;
    }
    const finalCaptain = selectedDrivers.includes(captainId)
      ? captainId
      : selectedDrivers[0];

    setSaving(true);
    try {
      await onSaveSquad({
        managerName: managerName.trim(),
        teamName: teamName.trim(),
        driverIds: selectedDrivers,
        constructorId: selectedConstructor,
        captainDriverId: finalCaptain,
        publicLeaderboard,
      });
      setCaptainId(finalCaptain);
      setFeedback({
        type: 'success',
        text: 'Fantasy lineup saved. Previous-round points stay locked and changes apply from the next race weekend.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error &&
          (err.message.includes('over the') || err.message.includes('verified'))
            ? err.message
            : 'Could not save your lineup. Please make sure you are signed in with a verified Google account email.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setFeedback(null);
    setSaving(true);
    try {
      await onDeleteSquad();
      setSelectedDrivers([]);
      setSelectedConstructor('');
      setCaptainId('');
      setTeamName('');
      setFeedback({ type: 'success', text: 'Fantasy lineup removed.' });
    } catch {
      setFeedback({ type: 'error', text: 'Unable to delete lineup.' });
    } finally {
      setSaving(false);
    }
  };

  const marketDrivers = drivers.filter((d) =>
    teamFilter === 'all' ? true : d.teamId === teamFilter
  );

  return (
    <div className="space-y-8">
      <PageBanner
        kicker="Season 1 · $100.0M Salary Cap · 3 Drivers + 1 Constructor"
        title="Fantasy"
        subtitle="Build your Dallara SF23 lineup inside budget, name your 2× Captain, and compete on the live leaderboard."
        rightSlot={
          <div className="flex items-center gap-1 p-1 bg-[#0A0B0E]/85 border border-white/12 rounded-sm">
            {(
              [
                { id: 'builder', label: 'MY TEAM' },
                { id: 'leaderboard', label: 'LEADERBOARD' },
                { id: 'rules', label: 'RULES' },
              ] as { id: FantasyTab; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-4 py-2 font-display italic font-bold text-xs tracking-[0.06em] rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-8">
        {/* Market Movers Strip */}
        {tab === 'builder' && (topRisers.length > 0 || topDrops.length > 0) && (
          <div className="border border-white/10 bg-[#12141A] rounded-md p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/8 pb-2.5">
              <p className="font-display italic font-bold text-lg uppercase text-[#F5F7FA]">
                Market Movers
              </p>
              <p className="text-xs text-[#9AA3B2]">
                Live prices after {classifiedCount} classified {classifiedCount === 1 ? 'round' : 'rounds'}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <p className="text-[11px] uppercase tracking-[0.08em] text-[#34A853] font-semibold">
                  Top Risers
                </p>
                <div className="divide-y divide-white/6">
                  {topRisers.length === 0 ? (
                    <p className="text-xs text-[#9AA3B2] py-1">No risers yet.</p>
                  ) : (
                    topRisers.map((m) => (
                      <button
                        key={`${m.kind}_${m.id}`}
                        type="button"
                        onClick={() =>
                          m.kind === 'driver' ? onOpenDriver?.(m.id) : onOpenTeam?.(m.id)
                        }
                        className="w-full py-1.5 flex items-center justify-between gap-2 text-xs hover:bg-white/[0.02] transition-colors cursor-pointer text-left"
                      >
                        <span className="text-[#F5F7FA] font-medium truncate">
                          {m.name}
                          <span className="text-[#9AA3B2] font-normal ml-1.5">
                            {m.kind === 'team' ? 'Constructor' : 'Driver'}
                          </span>
                        </span>
                        <span className="font-mono-num shrink-0 flex items-center gap-2">
                          <span className="text-[#D1D7E0]">${m.currentPrice.toFixed(1)}M</span>
                          <span className="text-[#34A853] font-semibold">
                            {formatDelta(m.delta)}
                          </span>
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] uppercase tracking-[0.08em] text-[#FF6B00] font-semibold">
                  Value Drops
                </p>
                <div className="divide-y divide-white/6">
                  {topDrops.length === 0 ? (
                    <p className="text-xs text-[#9AA3B2] py-1">No drops yet.</p>
                  ) : (
                    topDrops.map((m) => (
                      <button
                        key={`${m.kind}_${m.id}`}
                        type="button"
                        onClick={() =>
                          m.kind === 'driver' ? onOpenDriver?.(m.id) : onOpenTeam?.(m.id)
                        }
                        className="w-full py-1.5 flex items-center justify-between gap-2 text-xs hover:bg-white/[0.02] transition-colors cursor-pointer text-left"
                      >
                        <span className="text-[#F5F7FA] font-medium truncate">
                          {m.name}
                          <span className="text-[#9AA3B2] font-normal ml-1.5">
                            {m.kind === 'team' ? 'Constructor' : 'Driver'}
                          </span>
                        </span>
                        <span className="font-mono-num shrink-0 flex items-center gap-2">
                          <span className="text-[#D1D7E0]">${m.currentPrice.toFixed(1)}M</span>
                          <span className="text-[#FF6B00] font-semibold">
                            {formatDelta(m.delta)}
                          </span>
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MY TEAM BUILDER */}
        {tab === 'builder' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pb-24 lg:pb-0">
            {/* Left column: Squad panel */}
            <div
              ref={squadPanelRef}
              className="lg:col-span-5 border border-white/8 bg-[#13161D] rounded-lg p-6 space-y-6 lg:sticky lg:top-24 scroll-mt-24"
            >
              <div className="space-y-3 border-b border-white/8 pb-4">
                <div className="flex items-baseline justify-between">
                  <div>
                    <p className="text-xs text-[#9AA3B2]">Budget Remaining</p>
                    <p
                      className={`font-display text-4xl font-bold font-mono-num ${
                        remainingBudget < 0 ? 'text-[#FF6B00]' : 'text-[#F5F7FA]'
                      }`}
                    >
                      ${remainingBudget.toFixed(1)}M
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-[#9AA3B2]">Squad Points</p>
                    <p className="font-display text-4xl font-bold font-mono-num text-[#F5F7FA]">
                      {myBreakdown?.totalScore ?? 0}
                    </p>
                  </div>
                </div>
                {myBreakdown && myBreakdown.lockedRoundCount > 0 && (
                  <p className="text-xs text-[#9AA3B2]">
                    Previous {myBreakdown.lockedRoundCount}{' '}
                    {myBreakdown.lockedRoundCount === 1 ? 'round' : 'rounds'} locked:{' '}
                    <span className="font-mono-num text-[#F5F7FA] font-semibold">
                      {myBreakdown.lockedScore} pts
                    </span>
                    . Lineup changes apply from the next weekend.
                  </p>
                )}
                {isOverBudget && (
                  <p
                    role="alert"
                    className="text-xs px-3 py-2 rounded-md border bg-[#FF6B00]/12 border-[#FF6B00]/40 text-orange-200"
                  >
                    Over budget (${totalCost.toFixed(1)}M / ${FANTASY_BUDGET.toFixed(1)}M) — you earn 0 pts for any round entered above cap. Swap down to save.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="fantasy-team-name"
                    className="block text-xs text-[#9AA3B2] mb-1.5"
                  >
                    Squad Name
                  </label>
                  <input
                    id="fantasy-team-name"
                    type="text"
                    maxLength={48}
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="e.g. Apex SF23"
                    className="w-full px-3 py-2 bg-[#0B0D11] border border-white/12 rounded-md text-sm text-[#F5F7FA] placeholder:text-[#6B7485] focus:outline-none focus:border-[#FF6B00]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="fantasy-manager-name"
                    className="block text-xs text-[#9AA3B2] mb-1.5"
                  >
                    Manager Handle
                  </label>
                  <input
                    id="fantasy-manager-name"
                    type="text"
                    maxLength={40}
                    value={managerName}
                    onChange={(e) => setManagerName(e.target.value)}
                    placeholder="Public handle"
                    className="w-full px-3 py-2 bg-[#0B0D11] border border-white/12 rounded-md text-sm text-[#F5F7FA] placeholder:text-[#6B7485] focus:outline-none focus:border-[#FF6B00]"
                  />
                </div>
              </div>

              {/* 3 Driver slots */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-[#9AA3B2]">
                  <span>Drivers ({selectedDrivers.length} / 3)</span>
                  <span>Tap crown for 2× Captain</span>
                </div>
                {[0, 1, 2].map((slotIdx) => {
                  const driverId = selectedDrivers[slotIdx];
                  const driver = driverId ? findDriver(driverId) : undefined;
                  const team = driver ? findTeam(driver.teamId) : undefined;
                  const isCaptain = Boolean(driver && driver.id === captainId);

                  return (
                    <div
                      key={slotIdx}
                      className="flex items-center justify-between p-3 bg-[#0B0D11] border border-white/8 rounded-md min-h-[60px]"
                    >
                      {driver && team ? (
                        <>
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="w-2.5 h-8 rounded-[2px] shrink-0 border border-white/15"
                              style={{ backgroundColor: team.primaryColor }}
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#F5F7FA] truncate">
                                {driver.name}
                              </p>
                              <p className="text-xs text-[#9AA3B2]">
                                {team.name} ·{' '}
                                <span className="font-mono-num">
                                  ${getDriverPrice(driver).toFixed(1)}M
                                </span>{' '}
                                ·{' '}
                                <span className="font-mono-num">
                                  {(driverFantasyPointsMap[driver.id] ?? 0) *
                                    (isCaptain ? 2 : 1)}{' '}
                                  pts
                                </span>
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setCaptainId(driver.id)}
                              title="Set 2× Captain"
                              aria-label={`Set ${driver.name} as 2x captain`}
                              className={`px-2 py-1.5 rounded-sm text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                isCaptain
                                  ? 'bg-[#FF6B00] text-white'
                                  : 'bg-[#1A1E27] text-[#9AA3B2] hover:text-white'
                              }`}
                            >
                              <Crown className="w-3.5 h-3.5" />
                              2×
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleDriver(driver.id)}
                              aria-label={`Remove ${driver.name}`}
                              className="p-1.5 text-[#9AA3B2] hover:text-[#FF6B00] transition-colors cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </>
                      ) : (
                        <span className="text-xs text-[#6B7485]">
                          Driver slot {slotIdx + 1} — pick from market
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Constructor slot */}
              <div className="space-y-2.5">
                <p className="text-xs text-[#9AA3B2]">
                  Constructor ({selectedConstructor ? 1 : 0} / 1)
                </p>
                <div className="flex items-center justify-between p-3 bg-[#0B0D11] border border-white/8 rounded-md min-h-[60px]">
                  {selectedConstructor && findTeam(selectedConstructor) ? (
                    (() => {
                      const team = findTeam(selectedConstructor);
                      if (!team) return null;
                      return (
                        <>
                          <div className="flex items-center gap-3 min-w-0">
                            <TeamLogo team={team} size="sm" />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#F5F7FA] truncate">
                                {team.name}
                              </p>
                              <p className="text-xs text-[#9AA3B2]">
                                <span className="font-mono-num">
                                  ${getTeamPrice(team).toFixed(1)}M
                                </span>{' '}
                                ·{' '}
                                <span className="font-mono-num">
                                  {constructorFantasyPointsMap[team.id] ?? 0} pts
                                </span>
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedConstructor('')}
                            aria-label={`Remove ${team.name}`}
                            className="p-1.5 text-[#9AA3B2] hover:text-[#FF6B00] transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </>
                      );
                    })()
                  ) : (
                    <span className="text-xs text-[#6B7485]">
                      Constructor slot — pick one team
                    </span>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[#C7CEDB] cursor-pointer">
                <input
                  type="checkbox"
                  checked={publicLeaderboard}
                  onChange={(e) => setPublicLeaderboard(e.target.checked)}
                  className="accent-[#FF6B00] w-4 h-4 rounded-sm"
                />
                Show my squad on the public leaderboard (handle only, no email)
              </label>

              {feedback && (
                <p
                  role="status"
                  className={`text-xs px-3 py-2.5 rounded-md border ${
                    feedback.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-[#FF6B00]/10 border-[#FF6B00]/30 text-orange-200'
                  }`}
                >
                  {feedback.text}
                </p>
              )}

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={saving || isOverBudget}
                  onClick={handleSave}
                  className="flex-1 py-3 bg-[#FF6B00] text-white text-sm font-semibold rounded-md hover:bg-[#E05E00] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {!user
                    ? 'Sign In to Save Squad'
                    : saving
                    ? 'Saving…'
                    : mySquad
                    ? 'Update Squad'
                    : 'Save Squad'}
                </button>
                {mySquad && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleDelete}
                    aria-label="Delete saved squad"
                    className="p-3 border border-white/15 text-[#9AA3B2] hover:text-[#FF6B00] hover:border-[#FF6B00]/40 rounded-md transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Right column: Market */}
            <div className="lg:col-span-7 space-y-8">
              {/* Constructors market */}
              <div className="space-y-4">
                <h2 className="font-display text-2xl font-bold text-[#F5F7FA] border-b border-white/10 pb-2">
                  Constructors Market
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {teams.map((team) => {
                    const picked = selectedConstructor === team.id;
                    return (
                      <button
                        key={team.id}
                        type="button"
                        onClick={() => selectConstructor(team.id)}
                        className={`text-left border rounded-md overflow-hidden transition-colors cursor-pointer ${
                          picked
                            ? 'border-[#FF6B00] bg-[#1A1E27]'
                            : 'border-white/8 bg-[#13161D] hover:border-white/25'
                        }`}
                      >
                        <div className="flex h-1.5 w-full">
                          <span
                            className="flex-1"
                            style={{ backgroundColor: team.primaryColor }}
                          />
                          <span
                            className="flex-1"
                            style={{ backgroundColor: team.secondaryColor }}
                          />
                          {team.tertiaryColor && (
                            <span
                              className="flex-1"
                              style={{ backgroundColor: team.tertiaryColor }}
                            />
                          )}
                        </div>
                        <div className="p-4 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <TeamLogo team={team} size="sm" />
                            <div className="min-w-0">
                              <p className="font-display italic font-bold text-xl uppercase text-[#F5F7FA] leading-none truncate">
                                {team.name}
                              </p>
                              <p className="text-xs text-[#9AA3B2] mt-1">
                                <span className="font-mono-num">
                                  ${getTeamPrice(team).toFixed(1)}M
                                </span>
                                {(teamPrices?.[team.id]?.delta ?? 0) !== 0 && (
                                  <span
                                    className={`font-mono-num font-semibold ml-1.5 ${
                                      (teamPrices?.[team.id]?.delta ?? 0) > 0
                                        ? 'text-[#34A853]'
                                        : 'text-[#FF6B00]'
                                    }`}
                                  >
                                    {formatDelta(teamPrices?.[team.id]?.delta ?? 0)}
                                  </span>
                                )}{' '}
                                ·{' '}
                                <span className="font-mono-num">
                                  {constructorFantasyPointsMap[team.id] ?? 0} pts
                                </span>
                              </p>
                            </div>
                          </div>
                          <span
                            className={`w-7 h-7 rounded-sm flex items-center justify-center shrink-0 ${
                              picked
                                ? 'bg-[#FF6B00] text-white'
                                : 'bg-[#0B0D11] text-[#9AA3B2] border border-white/10'
                            }`}
                          >
                            {picked ? (
                              <Check className="w-4 h-4" />
                            ) : (
                              <Plus className="w-4 h-4" />
                            )}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Drivers market */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-2">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#F5F7FA]">
                      Drivers Market
                    </h2>
                    <p className="text-xs text-[#9AA3B2] mt-0.5 font-mono-num">
                      {selectedDrivers.length}/3 drivers ·{' '}
                      <span className={remainingBudget < 0 ? 'text-[#FF6B00] font-semibold' : 'text-[#D1D7E0]'}>
                        {remainingBudget < 0
                          ? `$${Math.abs(remainingBudget).toFixed(1)}M over cap`
                          : `$${remainingBudget.toFixed(1)}M left`}
                      </span>
                      {selectedDrivers.length >= 3 && ' · Tap Swap to replace a driver'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setTeamFilter('all')}
                      className={`px-2.5 py-1 text-xs rounded-sm cursor-pointer ${
                        teamFilter === 'all'
                          ? 'bg-[#1A1E27] text-[#F5F7FA]'
                          : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                      }`}
                    >
                      All
                    </button>
                    {teams.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTeamFilter(t.id)}
                        className={`px-2.5 py-1 text-xs rounded-sm cursor-pointer ${
                          teamFilter === t.id
                            ? 'bg-[#1A1E27] text-[#F5F7FA]'
                            : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                        }`}
                      >
                        {t.shortName}
                      </button>
                    ))}
                  </div>
                </div>

                {feedback && (
                  <p
                    role="status"
                    className={`text-xs px-3 py-2.5 rounded-md border ${
                      feedback.type === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : 'bg-[#FF6B00]/10 border-[#FF6B00]/30 text-orange-200'
                    }`}
                  >
                    {feedback.text}
                  </p>
                )}

                <div className="border border-white/8 bg-[#13161D] rounded-lg divide-y divide-white/8">
                  {marketDrivers.map((driver) => {
                    const team = findTeam(driver.teamId);
                    if (!team) return null;
                    const picked = selectedDrivers.includes(driver.id);
                    const squadFull = selectedDrivers.length >= 3;
                    const isSwappingThis = swapDriverId === driver.id;
                    const pts = driverFantasyPointsMap[driver.id] ?? 0;

                    return (
                      <div key={driver.id} className="transition-colors">
                        <div className="flex items-center justify-between gap-3 sm:gap-4 px-4 py-3.5 hover:bg-white/[0.02]">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/20"
                              style={{ backgroundColor: team.primaryColor }}
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              {onOpenDriver ? (
                                <button
                                  type="button"
                                  onClick={() => onOpenDriver(driver.id)}
                                  className="text-sm font-semibold text-[#F5F7FA] hover:text-[#FF6B00] transition-colors truncate block text-left cursor-pointer"
                                >
                                  {driver.name}
                                </button>
                              ) : (
                                <p className="text-sm font-semibold text-[#F5F7FA] truncate">
                                  {driver.name}
                                </p>
                              )}
                              <p className="text-xs text-[#9AA3B2] truncate">
                                {team.name} · {driver.role}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                            <span className="hidden sm:inline font-mono-num text-xs text-[#9AA3B2]">
                              {pts} pts
                            </span>
                            <div className="text-right min-w-[64px]">
                              <span className="font-mono-num text-sm font-semibold text-[#F5F7FA] block leading-tight">
                                ${getDriverPrice(driver).toFixed(1)}M
                              </span>
                              {(driverPrices?.[driver.id]?.delta ?? 0) !== 0 && (
                                <span
                                  className={`font-mono-num text-[11px] font-semibold block leading-tight ${
                                    (driverPrices?.[driver.id]?.delta ?? 0) > 0
                                      ? 'text-[#34A853]'
                                      : 'text-[#FF6B00]'
                                  }`}
                                >
                                  {formatDelta(driverPrices?.[driver.id]?.delta ?? 0)}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleDriver(driver.id)}
                              className={`relative z-10 min-h-[40px] min-w-[68px] px-3.5 py-2 text-xs font-semibold rounded-sm transition-colors whitespace-nowrap inline-flex items-center justify-center gap-1 cursor-pointer ${
                                picked
                                  ? 'bg-[#FF6B00] text-white hover:bg-[#E05E00]'
                                  : isSwappingThis
                                  ? 'bg-[#FF6B00]/15 text-[#FF8A3D] border border-[#FF6B00]'
                                  : 'bg-[#1A1E27] text-[#F5F7FA] border border-white/15 hover:border-[#FF6B00]/60'
                              }`}
                            >
                              {picked ? (
                                'Picked'
                              ) : squadFull ? (
                                <>
                                  <ArrowLeftRight className="w-3 h-3" />
                                  Swap
                                </>
                              ) : (
                                'Add'
                              )}
                            </button>
                          </div>
                        </div>

                        {isSwappingThis && (
                          <div className="px-4 pb-4 pt-2 bg-[#0B0D11] border-t border-white/8 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-[#F5F7FA]">
                                Replace which driver with {driver.name}?
                              </p>
                              <button
                                type="button"
                                onClick={() => setSwapDriverId(null)}
                                className="text-xs text-[#9AA3B2] hover:text-[#F5F7FA] px-2 py-1 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              {selectedDrivers.map((currentId) => {
                                const currentDrv = findDriver(currentId);
                                if (!currentDrv) return null;
                                const projectedTotal = Number(
                                  (
                                    totalCost -
                                    getDriverPrice(currentDrv) +
                                    getDriverPrice(driver)
                                  ).toFixed(1)
                                );
                                const projectedLeft = Number(
                                  (FANTASY_BUDGET - projectedTotal).toFixed(1)
                                );
                                return (
                                  <button
                                    key={currentId}
                                    type="button"
                                    onClick={() => swapDriver(driver.id, currentId)}
                                    className="text-left p-2.5 rounded-sm border border-white/12 bg-[#13161D] hover:border-[#FF6B00] transition-colors cursor-pointer"
                                  >
                                    <p className="text-xs font-semibold text-[#F5F7FA] truncate">
                                      Out: {currentDrv.name}
                                    </p>
                                    <p
                                      className={`text-[11px] font-mono-num mt-0.5 ${
                                        projectedLeft < 0 ? 'text-[#FF8A3D]' : 'text-[#34A853]'
                                      }`}
                                    >
                                      {projectedLeft < 0
                                        ? `$${Math.abs(projectedLeft).toFixed(1)}M over`
                                        : `$${projectedLeft.toFixed(1)}M left`}
                                    </p>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Sticky mobile summary bar so users always see squad & budget while scrolling the market */}
            <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-white/15 bg-[#0A0B0E]/95 backdrop-blur-md px-4 py-3 space-y-2">
              {feedback && (
                <p
                  role="status"
                  className={`text-[11px] px-2.5 py-1.5 rounded-sm border truncate ${
                    feedback.type === 'success'
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                      : 'bg-[#FF6B00]/15 border-[#FF6B00]/40 text-orange-200'
                  }`}
                >
                  {feedback.text}
                </p>
              )}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] text-[#9AA3B2] font-mono-num">
                    {selectedDrivers.length}/3 drivers · {selectedConstructor ? 1 : 0}/1 team
                  </p>
                  <p
                    className={`text-sm font-bold font-mono-num ${
                      remainingBudget < 0 ? 'text-[#FF6B00]' : 'text-[#F5F7FA]'
                    }`}
                  >
                    {remainingBudget < 0
                      ? `$${Math.abs(remainingBudget).toFixed(1)}M over cap`
                      : `$${remainingBudget.toFixed(1)}M left`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    squadPanelRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    })
                  }
                  className="min-h-[40px] px-4 py-2 bg-[#FF6B00] hover:bg-[#E05E00] text-white text-xs font-semibold rounded-sm whitespace-nowrap cursor-pointer"
                >
                  My Squad ({selectedDrivers.length}/3)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* LEADERBOARD */}
        {tab === 'leaderboard' && (
          <div className="border border-white/8 bg-[#13161D] rounded-lg overflow-x-auto">
            {rankedLeaderboard.length === 0 ? (
              <div className="p-12 text-center">
                <p className="font-display text-2xl font-bold text-[#F5F7FA] mb-2">
                  No squads entered yet
                </p>
                <p className="text-sm text-[#9AA3B2] mb-6 max-w-md mx-auto">
                  Sign in and save your Season 1 lineup in the My Team tab to claim the top spot on the league table.
                </p>
                <button
                  type="button"
                  onClick={() => setTab('builder')}
                  className="px-5 py-2.5 bg-[#FF6B00] text-white text-sm font-semibold rounded-md hover:bg-[#E05E00] transition-colors cursor-pointer"
                >
                  Build My Squad
                </button>
              </div>
            ) : (
              <table className="w-full text-sm text-left min-w-[700px]">
                <thead className="border-b border-white/10 text-xs text-[#9AA3B2]">
                  <tr>
                    <th className="py-3.5 px-5 font-medium w-14">Rank</th>
                    <th className="py-3.5 px-4 font-medium">Squad</th>
                    <th className="py-3.5 px-4 font-medium">Manager</th>
                    <th className="py-3.5 px-4 font-medium">Constructor</th>
                    <th className="py-3.5 px-4 font-medium">2× Captain</th>
                    <th className="py-3.5 px-4 font-medium text-right">Pts</th>
                    <th className="py-3.5 px-5 font-medium text-right w-28">Lineup</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {rankedLeaderboard.map(({ entry, score, breakdown }, idx) => {
                    const ctor = findTeam(entry.constructorId);
                    const cap = findDriver(entry.captainDriverId);
                    const isMine = user?.uid === entry.ownerId;
                    const isExpanded = expandedOwnerId === entry.ownerId;
                    const squadCost = breakdown.currentCost;
                    const budgetLeft = Number((FANTASY_BUDGET - squadCost).toFixed(1));
                    const ctorPts = constructorFantasyPointsMap[entry.constructorId] ?? 0;

                    return (
                      <Fragment key={entry.ownerId}>
                        <tr
                          onClick={() =>
                            setExpandedOwnerId((prev) =>
                              prev === entry.ownerId ? null : entry.ownerId
                            )
                          }
                          aria-expanded={isExpanded}
                          className={`cursor-pointer transition-colors ${
                            isExpanded
                              ? 'bg-[#FF6B00]/10'
                              : isMine
                                ? 'bg-[#FF6B00]/8 hover:bg-[#FF6B00]/12'
                                : 'hover:bg-white/[0.03]'
                          }`}
                        >
                          <td className="py-3.5 px-5 font-mono-num text-[#9AA3B2]">
                            {idx + 1}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-[#F5F7FA]">
                            <span>
                              {entry.teamName}
                              {isMine ? ' (You)' : ''}
                            </span>
                            {breakdown.isCurrentlyOverBudget && (
                              <span className="ml-2 inline-block px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.04em] rounded-xs bg-[#FF6B00]/20 text-[#FF8A3D] border border-[#FF6B00]/40 align-middle">
                                Over cap
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-[#C7CEDB]">
                            {entry.managerName}
                          </td>
                          <td className="py-3.5 px-4 text-[#C7CEDB]">
                            {ctor?.name || entry.constructorId}
                          </td>
                          <td className="py-3.5 px-4 text-[#C7CEDB]">
                            {cap?.name || entry.captainDriverId}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-[#F5F7FA]">
                            {score}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedOwnerId((prev) =>
                                  prev === entry.ownerId ? null : entry.ownerId
                                );
                              }}
                              aria-label={
                                isExpanded
                                  ? `Hide ${entry.teamName} lineup`
                                  : `View ${entry.teamName} lineup`
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border border-white/15 bg-[#0B0D11] text-[11px] font-semibold text-[#D1D7E0] hover:border-[#FF6B00] hover:text-[#FF6B00] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              {isExpanded ? 'Hide' : 'View'}
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-[#0B0D11]/90">
                            <td colSpan={7} className="p-4 sm:p-5">
                              <div className="space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                                  <div>
                                    <p className="font-display italic font-bold text-lg uppercase text-[#F5F7FA] leading-none">
                                      {entry.teamName} — Lineup Breakdown
                                    </p>
                                    <p className="text-xs text-[#9AA3B2] mt-1">
                                      Managed by {entry.managerName} · Current value{' '}
                                      <span
                                        className={`font-mono-num ${
                                          breakdown.isCurrentlyOverBudget
                                            ? 'text-[#FF6B00] font-semibold'
                                            : 'text-[#F5F7FA]'
                                        }`}
                                      >
                                        ${squadCost.toFixed(1)}M / ${FANTASY_BUDGET.toFixed(1)}M
                                      </span>{' '}
                                      (
                                      <span className="font-mono-num">
                                        {budgetLeft < 0
                                          ? `+$${Math.abs(budgetLeft).toFixed(1)}M over`
                                          : `$${budgetLeft.toFixed(1)}M left`}
                                      </span>
                                      )
                                    </p>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-[11px] uppercase tracking-[0.08em] text-[#9AA3B2]">
                                      Total Squad Score
                                    </p>
                                    <p className="font-display italic font-bold text-2xl text-[#FF6B00] font-mono-num leading-none mt-0.5">
                                      {score} pts
                                    </p>
                                  </div>
                                </div>

                                {breakdown.rounds.length > 0 && (
                                  <div className="space-y-2">
                                    <p className="text-[11px] uppercase tracking-[0.08em] text-[#9AA3B2] font-semibold">
                                      Points by Round (Locked Weekly)
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                      {breakdown.rounds.map((rb) => (
                                        <div
                                          key={rb.roundId}
                                          className={`px-3 py-2 rounded-md border text-xs min-w-[110px] ${
                                            rb.overBudget
                                              ? 'border-[#FF6B00]/45 bg-[#FF6B00]/10 text-orange-200'
                                              : 'border-white/10 bg-[#13161D] text-[#F5F7FA]'
                                          }`}
                                        >
                                          <p className="text-[10px] uppercase tracking-[0.06em] text-[#9AA3B2]">
                                            {rb.label} · {rb.circuit}
                                          </p>
                                          <p className="font-mono-num font-semibold mt-0.5">
                                            {rb.missedBeforeJoin
                                              ? '— (joined later)'
                                              : rb.overBudget
                                                ? '0 pts (over cap)'
                                                : `${rb.earnedPoints} pts`}
                                          </p>
                                        </div>
                                      ))}
                                    </div>
                                    <p className="text-[11px] text-[#9AA3B2]">
                                      Current lineup cards below show each driver and constructor&apos;s season total for reference.
                                    </p>
                                  </div>
                                )}

                                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                                  {entry.driverIds.map((dId) => {
                                    const drv = findDriver(dId);
                                    const drvTeam = drv ? findTeam(drv.teamId) : undefined;
                                    const isCaptain = dId === entry.captainDriverId;
                                    const basePts = driverFantasyPointsMap[dId] ?? 0;
                                    const earnedPts = isCaptain ? basePts * 2 : basePts;

                                    return (
                                      <div
                                        key={dId}
                                        className={`p-3.5 rounded-md border flex flex-col justify-between gap-3 ${
                                          isCaptain
                                            ? 'border-[#FF6B00]/60 bg-[#FF6B00]/8'
                                            : 'border-white/10 bg-[#13161D]'
                                        }`}
                                      >
                                        <div className="flex items-start justify-between gap-2">
                                          <div className="flex items-center gap-2.5 min-w-0">
                                            <span
                                              className="w-1.5 h-8 rounded-xs shrink-0"
                                              style={{
                                                backgroundColor:
                                                  drvTeam?.primaryColor || '#FF6B00',
                                              }}
                                              aria-hidden="true"
                                            />
                                            <div className="min-w-0">
                                              <p className="text-sm font-semibold text-[#F5F7FA] truncate">
                                                {drv?.name || dId}
                                              </p>
                                              <p className="text-[11px] text-[#9AA3B2] truncate">
                                                {drvTeam?.name || 'DSS1 Team'}
                                                {drv?.number ? ` · #${drv.number}` : ''}
                                              </p>
                                            </div>
                                          </div>
                                          {isCaptain && (
                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs bg-[#FF6B00] text-white text-[10px] font-bold uppercase shrink-0">
                                              <Crown className="w-3 h-3" />
                                              2×
                                            </span>
                                          )}
                                        </div>

                                        <div className="flex items-center justify-between text-xs pt-2 border-t border-white/8">
                                          <span className="font-mono-num text-[#9AA3B2]">
                                            ${(drv ? getDriverPrice(drv) : 0).toFixed(1)}M
                                          </span>
                                          <span className="font-mono-num font-semibold text-[#F5F7FA]">
                                            {earnedPts} pts
                                            {isCaptain ? (
                                              <span className="text-[10px] font-normal text-[#9AA3B2] ml-1">
                                                ({basePts}×2)
                                              </span>
                                            ) : null}
                                          </span>
                                        </div>
                                      </div>
                                    );
                                  })}

                                  <div className="p-3.5 rounded-md border border-white/10 bg-[#13161D] flex flex-col justify-between gap-3">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      {ctor ? (
                                        <TeamLogo team={ctor} size="sm" />
                                      ) : (
                                        <div className="w-8 h-8 rounded-sm bg-[#1A1E27] border border-white/10 shrink-0" />
                                      )}
                                      <div className="min-w-0">
                                        <p className="text-[10px] uppercase tracking-[0.08em] text-[#FF6B00] font-semibold">
                                          Constructor
                                        </p>
                                        <p className="text-sm font-semibold text-[#F5F7FA] truncate">
                                          {ctor?.name || entry.constructorId}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="flex items-center justify-between text-xs pt-2 border-t border-white/8">
                                      <span className="font-mono-num text-[#9AA3B2]">
                                        ${(ctor ? getTeamPrice(ctor) : 0).toFixed(1)}M
                                      </span>
                                      <span className="font-mono-num font-semibold text-[#F5F7FA]">
                                        {ctorPts} pts
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* SCORING RULES */}
        {tab === 'rules' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="border border-white/10 bg-[#12141A] rounded-md p-6 space-y-4">
              <h2 className="font-display-italic text-2xl uppercase text-[#F5F7FA]">
                Official Point System
              </h2>
              <p className="text-sm text-[#9AA3B2] leading-relaxed">
                Every official classification updates both Championship standings and Fantasy squads automatically.
              </p>
              <div className="space-y-3 pt-2 text-sm">
                <div className="flex justify-between gap-4 border-b border-white/8 pb-2">
                  <span className="text-[#9AA3B2]">Feature Race (P1–P9)</span>
                  <span className="font-mono-num text-[#F5F7FA] text-right">
                    {RACE_POINTS.join(' · ')}
                  </span>
                </div>
                <div className="flex justify-between gap-4 border-b border-white/8 pb-2">
                  <span className="text-[#9AA3B2]">Feature Race (P10–P14)</span>
                  <span className="font-mono-num text-[#9AA3B2]">0 pts</span>
                </div>
                <div className="flex justify-between gap-4 border-b border-white/8 pb-2">
                  <span className="text-[#9AA3B2]">Sprint Race (P1–P7)</span>
                  <span className="font-mono-num text-[#F5F7FA] text-right">
                    {SPRINT_POINTS.join(' · ')}
                  </span>
                </div>
                <div className="flex justify-between gap-4 border-b border-white/8 pb-2">
                  <span className="text-[#9AA3B2]">Sprint Race (P8–P14)</span>
                  <span className="font-mono-num text-[#9AA3B2]">0 pts</span>
                </div>
                <div className="flex justify-between border-b border-white/8 pb-2">
                  <span className="text-[#9AA3B2]">Pole Position</span>
                  <span className="font-mono-num text-[#F5F7FA]">+1 pt</span>
                </div>
                <div className="flex justify-between border-b border-white/8 pb-2">
                  <span className="text-[#9AA3B2]">Fastest Lap (Fantasy)</span>
                  <span className="font-mono-num text-[#F5F7FA]">+2 pts</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9AA3B2]">Race Finish Bonus (Fantasy)</span>
                  <span className="font-mono-num text-[#F5F7FA]">+1 pt</span>
                </div>
              </div>
            </div>

            <div className="border border-white/8 bg-[#13161D] rounded-lg p-6 space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#F5F7FA]">
                Roster Rules and Integrity
              </h2>
              <ul className="space-y-3 text-sm text-[#C7CEDB] leading-relaxed">
                <li>
                  <strong className="text-[#F5F7FA]">$100.0M Salary Cap:</strong>{' '}
                  Select exactly 3 distinct drivers and 1 constructor within budget. Squads entering a round over $100.0M (including after Market Mover price rises) earn 0 pts until brought back under budget.
                </li>
                <li>
                  <strong className="text-[#F5F7FA]">Locked Round Points:</strong>{' '}
                  Points update every race weekend. Changing your lineup keeps all points already earned from previous rounds and only applies from the next weekend.
                </li>
                <li>
                  <strong className="text-[#F5F7FA]">2× Captain Multiplier:</strong>{' '}
                  Designate one of your three drivers as Captain to double their weekend points (including Pole Position, Fastest Lap, and Sprint points).
                </li>
                <li>
                  <strong className="text-[#F5F7FA]">Constructor Scoring:</strong>{' '}
                  Your chosen constructor earns the combined championship and bonus points of all its competing drivers.
                </li>
                <li>
                  <strong className="text-[#F5F7FA]">Live Verified Scoring:</strong>{' '}
                  Leaderboard totals are computed directly from official classified results — never client-editable scores.
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
