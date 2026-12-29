import { User } from 'firebase/auth';
import { ArrowLeft, BookOpen, CalendarPlus, Check, Copy, Download, Pencil, Star, Trophy } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  D2_CALENDAR,
  D2_DRIVERS,
  D2_RACE_TIME_LABEL,
  D2_TEAMS,
  D2Driver,
  D2Round,
  D2Team,
} from '../data/d2Data';
import {
  buildD2CalendarIcs,
  D2_CALENDAR_FEED_PATH,
  downloadIcsFile,
  getCalendarFeedUrl,
  getD2GoogleCalendarUrl,
  getWebcalUrl,
} from '../lib/calendar';
import {
  computeD2Standings,
  computeDynamicFantasyPrices,
  getCountdownText,
  getNextRoundIndex,
} from '../lib/scoring';
import {
  DotdVote,
  FantasyTeam,
  PageRoute,
  RaceResult,
  SeasonArchive,
  TierMode,
} from '../types/league';
import { CalendarCarousel } from './CalendarCarousel';
import { D2FantasySection } from './D2FantasySection';
import { D2RaceResultModal } from './D2RaceResultModal';
import { DriverOfTheDayBox } from './DriverOfTheDayBox';
import { RevealLine } from './MotionText';
import { HeadToHeadSection, SeasonArchiveSection } from './HeadToHeadArchiveSection';
import { PageBanner } from './PageBanner';
import { RewardsSection } from './RewardsSection';

export type D2Tab =
  | 'overview'
  | 'calendar'
  | 'teams'
  | 'standings'
  | 'rewards'
  | 'fantasy'
  | 'h2h'
  | 'archive';

interface D2PageProps {
  d2Teams?: D2Team[];
  d2Drivers?: D2Driver[];
  rosterLoaded?: boolean;
  onOpenTeamEditor?: (target?: { section: 'teams' | 'drivers'; id: string }) => void;
  onSwitchToD1: () => void;
  onNavigate: (page: PageRoute) => void;
  user: User | null;
  isAdmin: boolean;
  d2Results: RaceResult[];
  d2MySquad: FantasyTeam | null;
  d2Leaderboard: FantasyTeam[];
  dotdVotes?: DotdVote[];
  archives?: SeasonArchive[];
  requestedTab?: D2Tab | null;
  onClearRequestedTab?: () => void;
  initialH2HDriverId?: string | null;
  onVoteDotd?: (roundId: string, driverId: string) => Promise<void>;
  onSaveArchive?: (payload: {
    id: string;
    tier: TierMode;
    seasonLabel: string;
    yearLabel: string;
    roundsCompleted: number;
    notes: string;
    topDrivers: {
      driverId: string;
      name: string;
      teamName: string;
      points: number;
      wins: number;
      podiums: number;
      poles: number;
    }[];
    topConstructors: {
      teamId: string;
      name: string;
      points: number;
      wins: number;
      podiums: number;
      poles: number;
    }[];
  }) => Promise<void>;
  onDeleteArchive?: (archiveId: string) => Promise<void>;
  onOpenDriver?: (driverId: string) => void;
  onOpenTeam?: (teamId: string) => void;
  onSignIn: () => void;
  onSaveD2Result: (payload: {
    roundId: string;
    roundNumber: number;
    published: boolean;
    poleDriverId: string;
    fastestLapDriverId: string;
    fastestLapTime: string;
    raceOrder: string[];
    sprintOrder: string[];
  }) => Promise<void>;
  onSaveD2Squad: (data: {
    managerName: string;
    teamName: string;
    driverIds: string[];
    constructorId: string;
    captainDriverId: string;
    publicLeaderboard: boolean;
  }) => Promise<void>;
  onDeleteD2Squad: () => Promise<void>;
  isFollowing: (driverId: string) => boolean;
  onToggleFollow: (driverId: string) => void;
}

const D2_TABS: { id: D2Tab; label: string }[] = [
  { id: 'overview', label: 'OVERVIEW' },
  { id: 'calendar', label: 'CALENDAR (8)' },
  { id: 'teams', label: 'TEAMS & DRIVERS' },
  { id: 'standings', label: 'STANDINGS' },
  { id: 'rewards', label: 'REWARDS' },
  { id: 'fantasy', label: 'FANTASY' },
  { id: 'h2h', label: 'H2H' },
  { id: 'archive', label: 'ARCHIVE' },
];

function getBadgeTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '#FFFFFF';
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0A0B0E' : '#FFFFFF';
}

function D2TeamBadge({ team, size = 'md' }: { team: D2Team; size?: 'xs' | 'sm' | 'md' }) {
  const dim =
    size === 'xs' ? 'w-6 h-6 text-[9px]' : size === 'sm' ? 'w-8 h-8 text-[10px]' : 'w-12 h-12 text-xs';

  if (team.logoUrl) {
    const isWhiteBg = team.id === 'lynix-gp';
    const isContain =
      isWhiteBg ||
      team.id === 'palith' ||
      team.id === 'crosscourt' ||
      team.id === 'oved-zulu';
    return (
      <div
        data-keep-dark={!isWhiteBg ? '' : undefined}
        className={`${dim} rounded-sm border border-white/15 overflow-hidden shrink-0 ${
          isWhiteBg ? 'bg-white' : 'bg-[#0A0B0E]'
        }`}
      >
        <img
          src={team.logoUrl}
          alt={`${team.name} logo`}
          className={`w-full h-full ${isContain ? 'object-contain p-0.5' : 'object-cover'}`}
        />
      </div>
    );
  }

  return (
    <div
      className={`${dim} rounded-sm border border-white/15 shrink-0 flex items-center justify-center font-display italic font-bold`}
      style={{
        backgroundColor: team.primaryColor,
        color: getBadgeTextColor(team.primaryColor),
      }}
    >
      {team.shortName}
    </div>
  );
}

export function D2Page({
  d2Teams = D2_TEAMS,
  d2Drivers = D2_DRIVERS,
  rosterLoaded = true,
  onOpenTeamEditor,
  onSwitchToD1,
  onNavigate,
  user,
  isAdmin,
  d2Results,
  d2MySquad,
  d2Leaderboard,
  dotdVotes = [],
  archives = [],
  requestedTab = null,
  onClearRequestedTab,
  initialH2HDriverId = null,
  onVoteDotd,
  onSaveArchive,
  onDeleteArchive,
  onOpenDriver,
  onOpenTeam,
  onSignIn,
  onSaveD2Result,
  onSaveD2Squad,
  onDeleteD2Squad,
  isFollowing,
  onToggleFollow,
}: D2PageProps) {
  const [tab, setTab] = useState<D2Tab>('overview');
  const [standingsView, setStandingsView] = useState<'drivers' | 'constructors'>('drivers');
  const [copiedFeed, setCopiedFeed] = useState(false);
  const [selectedRound, setSelectedRound] = useState<D2Round | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (requestedTab) {
      setTab(requestedTab);
      onClearRequestedTab?.();
    }
  }, [requestedTab, onClearRequestedTab]);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const d2Standings = useMemo(
    () => computeD2Standings(d2Results, d2Teams, d2Drivers),
    [d2Results, d2Teams, d2Drivers]
  );
  const d2Prices = useMemo(
    () => computeDynamicFantasyPrices(d2Results, d2Drivers, d2Teams, D2_CALENDAR),
    [d2Results, d2Drivers, d2Teams]
  );
  const d2ResultsByRound = useMemo(() => {
    const map: Record<string, RaceResult> = {};
    for (const r of d2Results) {
      map[r.roundId] = r;
    }
    return map;
  }, [d2Results]);
  const completedCount = d2Results.filter((r) => r.published && r.raceOrder.length > 0).length;

  const nextIdx = getNextRoundIndex(D2_CALENDAR);
  const nextRound = D2_CALENDAR[nextIdx];
  const todayISO = new Date().toISOString().slice(0, 10);
  const isRaceDay = nextRound.dateISO === todayISO;
  const countdown = getCountdownText(nextRound.dateISO);
  const latestCompletedRound = [...D2_CALENDAR]
    .reverse()
    .find((r) => Boolean(d2ResultsByRound[r.id]?.published && d2ResultsByRound[r.id].raceOrder.length > 0));
  const dotdRound = isRaceDay ? nextRound : latestCompletedRound || nextRound;

  const handleCopyFeedUrl = async () => {
    const url = getCalendarFeedUrl(D2_CALENDAR_FEED_PATH);
    const scheduleReset = () => {
      setCopiedFeed(true);
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
      copiedTimerRef.current = window.setTimeout(() => {
        setCopiedFeed(false);
        copiedTimerRef.current = null;
      }, 2500);
    };
    try {
      await navigator.clipboard.writeText(url);
      scheduleReset();
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      scheduleReset();
    }
  };

  const handleDownloadSeason = () => {
    const ics = buildD2CalendarIcs(D2_CALENDAR, 'Dallara Spec Series (DSS2) — Season 1');
    downloadIcsFile(ics, 'dallara-spec-series-dss2-s1.ics');
  };

  return (
    <div>
      <PageBanner
        kicker="Dallara Spec Series · Tier 2"
        title="Dallara 2"
        subtitle={`${d2Teams.length} ${d2Teams.length === 1 ? 'team' : 'teams'}, ${d2Drivers.length} ${d2Drivers.length === 1 ? 'driver' : 'drivers'}, and 8 rounds from Suzuka to Yas Marina for drivers below rating B.`}
        rightSlot={
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0A0B0E]/85 border border-white/12 rounded-sm">
            {D2_TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-2 font-display italic font-bold text-xs tracking-[0.06em] rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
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

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* OVERVIEW */}
        {tab === 'overview' && (
          <>
            <section className="f1-panel-bg border border-white/12 rounded-sm p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="min-w-0 max-w-3xl">
                <RevealLine delayMs={30}>
                  <p className="font-mono-num text-xs font-semibold tracking-[0.08em] text-[#FF6B00] mb-2">
                    {nextRound.roundNumber === 1 ? 'Season 1 opener' : 'Next race'} · Round{' '}
                    {nextRound.roundNumber}
                  </p>
                </RevealLine>
                <RevealLine delayMs={100}>
                  <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-[#F5F7FA] leading-none mb-3 text-balance">
                    {nextRound.circuit}
                  </h2>
                </RevealLine>
                <p className="text-sm sm:text-base text-[#B6BDC9] leading-relaxed">
                  {nextRound.country} · {nextRound.dateLabel} · {D2_RACE_TIME_LABEL} ·{' '}
                  {nextRound.lengthKm} km · {nextRound.turns} turns. Dallara 2 drivers
                  need to race in at least 6 of 8 rounds.
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setTab('calendar')}
                    className="px-4 py-2 bg-[#FF6B00] hover:bg-[#E05E00] text-white text-xs font-semibold rounded-sm transition-colors cursor-pointer"
                  >
                    View 8-Round Calendar
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('fantasy')}
                    className="px-4 py-2 bg-[#1A1E27] hover:bg-[#232936] border border-white/12 text-[#F5F7FA] text-xs font-semibold rounded-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5 text-[#FF6B00]" />
                    DSS2 Fantasy
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('rules')}
                    className="px-4 py-2 bg-[#1A1E27] hover:bg-[#232936] border border-white/12 text-[#F5F7FA] text-xs font-semibold rounded-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Rulebook
                  </button>
                  <button
                    type="button"
                    onClick={onSwitchToD1}
                    className="px-4 py-2 bg-[#0A0B0E] hover:bg-[#1A1E27] border border-white/12 text-[#D1D7E0] text-xs font-semibold rounded-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Switch to D1
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-4 shrink-0">
                <div className="border border-white/12 bg-[#0A0B0E]/85 rounded-sm px-7 py-4 text-center min-w-[200px]">
                  <RevealLine delayMs={120}>
                    <p className="font-display font-extrabold font-mono-num text-4xl text-[#F5F7FA] leading-none">
                      {isRaceDay ? 'On Now' : countdown}
                    </p>
                  </RevealLine>
                  <p className="text-xs font-medium text-[#9AA3B2] mt-1.5">
                    {isRaceDay ? 'Race day' : 'Lights out in'}
                  </p>
                </div>
                <svg
                  viewBox="0 0 100 80"
                  className="w-36 h-24 self-center lg:self-end opacity-90"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d={nextRound.trackPathSvg}
                    stroke="#FF6B00"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </section>

            {/* Compact DSS2 Driver of the Day Voting Strip */}
            {onVoteDotd && (
              <DriverOfTheDayBox
                tier="d2"
                roundId={dotdRound.id}
                roundNumber={dotdRound.roundNumber}
                circuitName={dotdRound.circuit}
                drivers={d2Drivers.map((d) => {
                  const tm = d2Teams.find((tItem) => tItem.id === d.teamId);
                  return {
                    id: d.id,
                    name: d.name,
                    number: d.number,
                    teamName: tm?.name || 'DSS2 Team',
                    primaryColor: tm?.primaryColor || '#FF6B00',
                  };
                })}
                votes={dotdVotes}
                user={user}
                onSignIn={onSignIn}
                onVoteDotd={onVoteDotd}
                onOpenDriver={onOpenDriver}
              />
            )}

            {/* Quick Stats */}
            <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Rounds', value: `${D2_CALENDAR.length}` },
                { label: 'Teams', value: `${d2Teams.length}` },
                { label: 'Drivers', value: `${d2Drivers.length}` },
                { label: 'Rounds run', value: `${completedCount} / ${D2_CALENDAR.length}` },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="border border-white/10 bg-[#12141A] rounded-sm px-5 py-4"
                >
                  <p className="text-xs font-medium text-[#9AA3B2]">
                    {stat.label}
                  </p>
                  <p className="font-display font-bold font-mono-num text-3xl sm:text-4xl text-[#F5F7FA] mt-1">
                    {stat.value}
                  </p>
                </div>
              ))}
            </section>

            {/* Grid Preview */}
            <section className="space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA]">
                  Season 1 DSS2 Grid
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('teams')}
                  className="font-display italic font-bold text-xs tracking-[0.08em] uppercase text-[#9AA3B2] hover:text-[#FF6B00] transition-colors cursor-pointer"
                >
                  Full Lineups →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {d2Teams.map((team) => {
                  const members = d2Drivers.filter((d) => d.teamId === team.id);
                  return (
                    <button
                      key={team.id}
                      type="button"
                      onClick={() => setTab('teams')}
                      className="text-left border border-white/10 bg-[#12141A] rounded-sm overflow-hidden hover:border-[#FF6B00]/60 transition-colors cursor-pointer"
                    >
                      <div
                        className="h-1.5"
                        style={{ backgroundColor: team.primaryColor }}
                      />
                      <div className="p-5 space-y-4">
                        <div className="flex items-center gap-3">
                          <D2TeamBadge team={team} size="sm" />
                          <div className="min-w-0">
                            <p className="font-display-italic text-xl uppercase text-[#F5F7FA] truncate">
                              {team.name}
                            </p>
                            <p className="text-[11px] text-[#9AA3B2]">
                              {team.type}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#D1D7E0] pt-3 border-t border-white/8">
                          {members.map((d) => (
                            <span key={d.id} className="font-mono-num">
                              <span className="text-[#9AA3B2] mr-1">
                                {d.number === 'TBC' ? '—' : `#${d.number}`}
                              </span>
                              <span className="font-semibold text-[#F5F7FA]">
                                {d.name}
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* CALENDAR (8 ROUNDS) */}
        {tab === 'calendar' && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA]">
                DSS2 Season 1 Calendar
              </h2>
              <span className="text-xs text-[#9AA3B2]">
                8 rounds · {D2_RACE_TIME_LABEL} · Tap any round for results{isAdmin ? ' / edit' : ''}
              </span>
            </div>

            <div className="border border-white/10 bg-[#12141A] rounded-md px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <CalendarPlus className="w-5 h-5 text-[#FF6B00] shrink-0" />
                <div className="min-w-0">
                  <p className="font-display italic font-bold text-sm uppercase tracking-[0.06em] text-[#F5F7FA]">
                    Sync DSS2 to Your Calendar
                  </p>
                  <p className="text-xs text-[#9AA3B2]">
                    All 8 rounds · {D2_RACE_TIME_LABEL} · Works with Apple, Google &amp; Outlook
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href={getWebcalUrl(D2_CALENDAR_FEED_PATH)}
                  className="px-3.5 py-2 bg-[#FF6B00] hover:bg-[#E05E00] text-white font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm transition-colors whitespace-nowrap"
                >
                  Subscribe
                </a>
                <button
                  type="button"
                  onClick={handleCopyFeedUrl}
                  className="px-3.5 py-2 bg-[#1A1E27] hover:bg-[#232936] border border-white/12 text-[#F5F7FA] font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  {copiedFeed ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#34A853]" />
                      Copied Link
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy URL
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSeason}
                  className="px-3.5 py-2 bg-[#0A0B0E] hover:bg-[#1A1E27] border border-white/12 text-[#D1D7E0] font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download .ics
                </button>
              </div>
            </div>

            <CalendarCarousel
              rounds={D2_CALENDAR}
              onSelectRound={(round) => setSelectedRound(round)}
              variant="calendar"
              label="DSS2 Season 1 calendar"
              initialRoundId={nextRound.id}
              highlightRoundId={nextRound.id}
              datePrefix="SAT "
              getStatusLabel={(round) => {
                const res = d2ResultsByRound[round.id];
                const hasResult = Boolean(
                  res?.published && res.raceOrder.length > 0
                );
                if (!hasResult) return null;
                return (
                  <span className="text-emerald-400 font-semibold">
                    Classified
                  </span>
                );
              }}
              renderFooterRight={(round) => (
                <div className="flex items-center gap-3">
                  <span className="text-[#9AA3B2]">
                    {round.lengthKm} km · {round.turns} turns
                  </span>
                  <a
                    href={getD2GoogleCalendarUrl(round)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="text-[#FF6B00] hover:text-[#E05E00] font-semibold inline-flex items-center gap-1 transition-colors"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    Add
                  </a>
                </div>
              )}
            />
          </section>
        )}

        {/* TEAMS & DRIVERS */}
        {tab === 'teams' && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA]">
                  DSS2 Teams &amp; Academy Roster
                </h2>
                <span className="text-xs text-[#9AA3B2]">
                  {d2Teams.length} {d2Teams.length === 1 ? 'team' : 'teams'} · {d2Drivers.length} {d2Drivers.length === 1 ? 'driver' : 'drivers'} · Star drivers to follow them
                </span>
              </div>
              {isAdmin && onOpenTeamEditor && (
                <button
                  type="button"
                  onClick={() => onOpenTeamEditor()}
                  className="px-3.5 py-2 bg-[#161820] hover:bg-[#1E222D] border border-[#FF6B00]/60 text-[#F5F7FA] font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#FF6B00]" />
                  Edit DSS2 Teams
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {d2Teams.map((team) => {
                const members = d2Drivers.filter((d) => d.teamId === team.id);
                return (
                  <div
                    key={team.id}
                    className="border border-white/10 bg-[#12141A] rounded-md overflow-hidden flex flex-col"
                  >
                    <div
                      className="h-1.5"
                      style={{ backgroundColor: team.primaryColor }}
                    />
                    <div className="p-6 space-y-5 flex-1">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <D2TeamBadge team={team} size="md" />
                          <div className="min-w-0">
                            {onOpenTeam ? (
                              <button
                                type="button"
                                onClick={() => onOpenTeam(team.id)}
                                className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA] hover:text-[#FF6B00] transition-colors truncate block text-left cursor-pointer"
                              >
                                {team.name}
                              </button>
                            ) : (
                              <h3 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA] truncate">
                                {team.name}
                              </h3>
                            )}
                            <p className="text-xs text-[#9AA3B2]">
                              {team.type} ·{' '}
                              <span className="font-mono-num">
                                ${team.fantasyPrice.toFixed(1)}M
                              </span>
                            </p>
                          </div>
                        </div>
                        {isAdmin && onOpenTeamEditor && (
                          <button
                            type="button"
                            onClick={() => onOpenTeamEditor({ section: 'teams', id: team.id })}
                            aria-label={`Edit ${team.name}`}
                            className="px-2.5 py-1.5 bg-[#0A0B0E] hover:bg-[#1A1E27] border border-white/15 hover:border-[#FF6B00]/60 text-[11px] font-semibold text-[#D1D7E0] hover:text-white rounded-sm inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                          >
                            <Pencil className="w-3 h-3 text-[#FF6B00]" />
                            Edit
                          </button>
                        )}
                      </div>

                      <div className="border-t border-white/8 divide-y divide-white/6">
                        {members.map((driver) => {
                          const followed = isFollowing(driver.id);
                          return (
                            <div
                              key={driver.id}
                              className="py-3 flex items-center justify-between gap-3 text-sm"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="font-display-italic text-xl text-[#FF6B00] w-9 shrink-0">
                                  {driver.number === 'TBC' ? '—' : driver.number}
                                </span>
                                <div className="min-w-0">
                                  {onOpenDriver ? (
                                    <button
                                      type="button"
                                      onClick={() => onOpenDriver(driver.id)}
                                      className="font-semibold text-[#F5F7FA] hover:text-[#FF6B00] transition-colors truncate block text-left cursor-pointer"
                                    >
                                      {driver.name}
                                    </button>
                                  ) : (
                                    <p className="font-semibold text-[#F5F7FA] truncate">
                                      {driver.name}
                                    </p>
                                  )}
                                  <p className="text-[11px] text-[#9AA3B2]">
                                    {driver.role} ·{' '}
                                    <span className="font-mono-num">
                                      ${driver.fantasyPrice.toFixed(1)}M
                                    </span>
                                    {driver.academyAffiliation && (
                                      <span className="text-[#FF6B00] font-semibold">
                                        {' '}
                                        · {driver.academyAffiliation}
                                      </span>
                                    )}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {isAdmin && onOpenTeamEditor && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenTeamEditor({ section: 'drivers', id: driver.id })}
                                    aria-label={`Edit ${driver.name}`}
                                    className="px-2 py-1.5 rounded-sm border border-white/12 hover:border-[#FF6B00]/60 bg-[#0A0B0E] hover:bg-[#1A1E27] text-[11px] font-semibold text-[#D1D7E0] hover:text-white inline-flex items-center gap-1 transition-colors cursor-pointer"
                                  >
                                    <Pencil className="w-3 h-3 text-[#FF6B00]" />
                                    Edit
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onToggleFollow(driver.id)}
                                  aria-label={followed ? `Unfollow ${driver.name}` : `Follow ${driver.name}`}
                                  aria-pressed={followed}
                                  className={`px-2.5 py-1.5 rounded-sm border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors shrink-0 cursor-pointer ${
                                    followed
                                      ? 'bg-[#FF6B00]/15 border-[#FF6B00] text-[#FF6B00]'
                                      : 'bg-[#0A0B0E] border-white/12 text-[#9AA3B2] hover:text-[#F5F7FA]'
                                  }`}
                                >
                                  <Star className={`w-3.5 h-3.5 ${followed ? 'fill-[#FF6B00]' : ''}`} />
                                  {followed ? 'Following' : 'Follow'}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* STANDINGS */}
        {tab === 'standings' && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA]">
                  DSS2 Season 1 Standings
                </h2>
                <p className="text-xs text-[#9AA3B2] mt-1">
                  {completedCount === 0
                    ? 'Pre-season table · Updates automatically once Round 1 Suzuka results are entered.'
                    : `Live standings after ${completedCount} classified ${completedCount === 1 ? 'round' : 'rounds'}.`}
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-[#12141A] border border-white/12 rounded-sm">
                {(['drivers', 'constructors'] as const).map((view) => (
                  <button
                    key={view}
                    type="button"
                    onClick={() => setStandingsView(view)}
                    className={`px-3.5 py-1.5 font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm transition-colors cursor-pointer ${
                      standingsView === view
                        ? 'bg-[#FF6B00] text-white'
                        : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                    }`}
                  >
                    {view}
                  </button>
                ))}
              </div>
            </div>

            {standingsView === 'drivers' ? (
              <div className="border border-white/10 bg-[#12141A] rounded-md overflow-x-auto">
                <table className="w-full text-sm min-w-[680px]">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] font-display italic uppercase tracking-[0.08em] text-[#9AA3B2]">
                      <th className="py-3 px-4 text-left w-14">Pos</th>
                      <th className="py-3 px-4 text-left">Driver</th>
                      <th className="py-3 px-4 text-left">Team</th>
                      <th className="py-3 px-4 text-right w-16">Wins</th>
                      <th className="py-3 px-4 text-right w-20">Podiums</th>
                      <th className="py-3 px-4 text-right w-16">Poles</th>
                      <th className="py-3 px-4 text-right w-20">Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6">
                    {d2Standings.driverStandings.map((row, idx) => {
                      const followed = isFollowing(row.driver.id);
                      return (
                        <tr key={row.driver.id} className="hover:bg-white/[0.02]">
                          <td className="py-3 px-4 font-mono-num text-[#9AA3B2]">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onToggleFollow(row.driver.id)}
                                aria-label={followed ? `Unfollow ${row.driver.name}` : `Follow ${row.driver.name}`}
                                aria-pressed={followed}
                                className="text-[#6B7485] hover:text-[#FF6B00] transition-colors cursor-pointer shrink-0"
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    followed ? 'text-[#FF6B00] fill-[#FF6B00]' : ''
                                  }`}
                                />
                              </button>
                              {onOpenDriver ? (
                                <button
                                  type="button"
                                  onClick={() => onOpenDriver(row.driver.id)}
                                  className="font-semibold text-[#F5F7FA] hover:text-[#FF6B00] transition-colors cursor-pointer text-left"
                                >
                                  {row.driver.name}
                                </button>
                              ) : (
                                <span className="font-semibold text-[#F5F7FA]">
                                  {row.driver.name}
                                </span>
                              )}
                              {row.driver.academyAffiliation && (
                                <span className="text-[11px] text-[#FF6B00] font-medium">
                                  ({row.driver.academyAffiliation})
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2 text-[#D1D7E0]">
                              <D2TeamBadge team={row.team} size="xs" />
                              <span>{row.team.name}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num text-[#D1D7E0]">
                            {row.wins}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num text-[#D1D7E0]">
                            {row.podiums}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num text-[#D1D7E0]">
                            {row.poles}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-bold text-[#F5F7FA]">
                            {row.points}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="border border-white/10 bg-[#12141A] rounded-md overflow-x-auto">
                <table className="w-full text-sm min-w-[600px]">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] font-display italic uppercase tracking-[0.08em] text-[#9AA3B2]">
                      <th className="py-3 px-4 text-left w-14">Pos</th>
                      <th className="py-3 px-4 text-left">Constructor</th>
                      <th className="py-3 px-4 text-left">Type</th>
                      <th className="py-3 px-4 text-right w-16">Wins</th>
                      <th className="py-3 px-4 text-right w-20">Podiums</th>
                      <th className="py-3 px-4 text-right w-16">Poles</th>
                      <th className="py-3 px-4 text-right w-20">Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6">
                    {d2Standings.constructorStandings.map((row, idx) => (
                      <tr key={row.team.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4 font-mono-num text-[#9AA3B2]">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <D2TeamBadge team={row.team} size="xs" />
                            {onOpenTeam ? (
                              <button
                                type="button"
                                onClick={() => onOpenTeam(row.team.id)}
                                className="font-semibold text-[#F5F7FA] hover:text-[#FF6B00] transition-colors cursor-pointer text-left"
                              >
                                {row.team.name}
                              </button>
                            ) : (
                              <span className="font-semibold text-[#F5F7FA]">
                                {row.team.name}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[#B6BDC9]">
                          {row.team.type}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-[#D1D7E0]">
                          {row.wins}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-[#D1D7E0]">
                          {row.podiums}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-[#D1D7E0]">
                          {row.poles}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-bold text-[#F5F7FA]">
                          {row.points}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* FANTASY */}
        {tab === 'fantasy' && (
          <D2FantasySection
            d2Teams={d2Teams}
            d2Drivers={d2Drivers}
            rosterLoaded={rosterLoaded}
            results={d2Results}
            rounds={D2_CALENDAR}
            user={user}
            mySquad={d2MySquad}
            leaderboard={d2Leaderboard}
            driverFantasyPointsMap={d2Standings.driverFantasyPointsMap}
            constructorFantasyPointsMap={d2Standings.constructorFantasyPointsMap}
            driverPrices={d2Prices.driverPrices}
            teamPrices={d2Prices.teamPrices}
            topRisers={d2Prices.topRisers}
            topDrops={d2Prices.topDrops}
            classifiedCount={d2Prices.classifiedCount}
            onOpenDriver={onOpenDriver}
            onOpenTeam={onOpenTeam}
            onSignIn={onSignIn}
            onSaveSquad={onSaveD2Squad}
            onDeleteSquad={onDeleteD2Squad}
          />
        )}

        {/* REWARDS */}
        {tab === 'rewards' && (
          <RewardsSection
            tier="d2"
            rounds={D2_CALENDAR}
            drivers={d2Drivers.map((d) => {
              const t = d2Teams.find((tm) => tm.id === d.teamId);
              return {
                id: d.id,
                name: d.name,
                number: d.number,
                teamId: d.teamId,
                teamName: t?.name || 'DSS2 Team',
                primaryColor: t?.primaryColor || '#FF6B00',
              };
            })}
            results={d2Results}
            dotdVotes={dotdVotes}
            onOpenDriver={onOpenDriver}
          />
        )}

        {/* HEAD-TO-HEAD */}
        {tab === 'h2h' && (
          <HeadToHeadSection
            drivers={d2Drivers.map((d) => {
              const t = d2Teams.find((tm) => tm.id === d.teamId);
              return {
                id: d.id,
                name: d.name,
                number: d.number,
                teamId: d.teamId,
                teamName: t?.name || 'DSS2 Team',
                primaryColor: t?.primaryColor || '#FF6B00',
              };
            })}
            results={d2Results}
            rounds={D2_CALENDAR}
            initialDriverAId={initialH2HDriverId}
            onOpenDriver={onOpenDriver}
          />
        )}

        {/* SEASON ARCHIVE */}
        {tab === 'archive' && onSaveArchive && onDeleteArchive && (
          <SeasonArchiveSection
            tier="d2"
            archives={archives}
            roundsCompleted={completedCount}
            driverStandings={d2Standings.driverStandings.map((s) => ({
              driverId: s.driver.id,
              name: s.driver.name,
              teamName: s.team.name,
              points: s.points,
              wins: s.wins,
              podiums: s.podiums,
              poles: s.poles,
            }))}
            constructorStandings={d2Standings.constructorStandings.map((c) => ({
              teamId: c.team.id,
              name: c.team.name,
              points: c.points,
              wins: c.wins,
              podiums: c.podiums,
              poles: c.poles,
            }))}
            isAdmin={isAdmin}
            onSaveArchive={onSaveArchive}
            onDeleteArchive={onDeleteArchive}
          />
        )}
      </div>

      <D2RaceResultModal
        d2Teams={d2Teams}
        d2Drivers={d2Drivers}
        round={selectedRound}
        result={selectedRound ? d2ResultsByRound[selectedRound.id] : undefined}
        isAdmin={isAdmin}
        onClose={() => setSelectedRound(null)}
        onSaveResult={onSaveD2Result}
      />
    </div>
  );
}
