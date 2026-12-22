import { CalendarPlus, Check, Copy, Download } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CALENDAR, DRIVERS, TEAMS } from '../data/leagueData';
import {
  buildCalendarIcs,
  downloadIcsFile,
  getCalendarFeedUrl,
  getWebcalUrl,
} from '../lib/calendar';
import { getCountdownText, getNextRoundIndex } from '../lib/scoring';
import { Driver, RaceResult, RaceRound, Team } from '../types/league';
import { PageBanner } from './PageBanner';

interface CalendarPageProps {
  teams?: Team[];
  drivers?: Driver[];
  resultsByRound: Record<string, RaceResult>;
  onOpenRound: (round: RaceRound) => void;
}

type FilterMode = 'all' | 'upcoming' | 'completed' | 'sprint';

export function CalendarPage({
  teams = TEAMS,
  drivers = DRIVERS,
  resultsByRound,
  onOpenRound,
}: CalendarPageProps) {
  const findDriver = (id: string) => drivers.find((d) => d.id === id);
  const findTeam = (id: string) => teams.find((t) => t.id === id);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [copiedFeed, setCopiedFeed] = useState(false);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);
  const nextIdx = getNextRoundIndex(CALENDAR);
  const todayISO = new Date().toISOString().slice(0, 10);

  const handleCopyFeedUrl = async () => {
    const url = getCalendarFeedUrl();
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
    const ics = buildCalendarIcs(CALENDAR, 'Dallara Spec Series — Season 1');
    downloadIcsFile(ics, 'dallara-spec-series-s1.ics');
  };

  const filteredRounds = CALENDAR.filter((round) => {
    const result = resultsByRound[round.id];
    const hasCompletedResult = Boolean(
      result?.published && result.raceOrder.length > 0
    );
    const isPastDate = round.dateISO < todayISO;
    if (filter === 'upcoming') return !isPastDate && !hasCompletedResult;
    if (filter === 'completed') return isPastDate || hasCompletedResult;
    if (filter === 'sprint') return round.isSprintWeekend;
    return true;
  });

  const featuredRound = CALENDAR[nextIdx];
  const isRaceWeekendLive =
    featuredRound.sprintDateISO === todayISO ||
    featuredRound.dateISO === todayISO;
  const countdown = getCountdownText(featuredRound.dateISO);

  return (
    <div>
      <PageBanner
        kicker="Season 1"
        title="Calendar"
        subtitle="12 rounds from December to March · Sundays 4:00 PM GMT."
        rightSlot={
          <div className="flex items-center gap-1 p-1 bg-[#0A0B0E]/85 border border-white/12 rounded-sm">
            {(
              [
                { id: 'all', label: 'ALL ROUNDS' },
                { id: 'upcoming', label: 'UPCOMING' },
                { id: 'completed', label: 'PAST' },
                { id: 'sprint', label: 'SPRINT' },
              ] as { id: FilterMode; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`px-3.5 py-2 font-display italic font-bold text-xs tracking-[0.06em] rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                  filter === item.id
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

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* NEXT RACE · ROUND 3 / ON NOW Panel matching screenshot */}
        {filter === 'all' && (
          <button
            type="button"
            onClick={() => onOpenRound(featuredRound)}
            className="w-full text-left f1-panel-bg border border-white/12 rounded-sm p-6 sm:p-8 hover:border-[#FF6B00]/70 transition-colors cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-6"
          >
            <div className="min-w-0">
              <p className="font-display italic font-bold text-xs sm:text-sm tracking-[0.12em] uppercase text-[#FF6B00] mb-2">
                NEXT RACE · ROUND {featuredRound.roundNumber}
                {featuredRound.isSprintWeekend ? ' · SPRINT WEEKEND' : ''}
              </p>
              <h2 className="font-display-italic text-4xl sm:text-5xl lg:text-6xl uppercase text-[#F5F7FA] leading-none">
                {featuredRound.circuit}
              </h2>
              <p className="text-sm sm:text-base text-[#B6BDC9] mt-3">
                {featuredRound.isSprintWeekend
                  ? `Sprint ${featuredRound.sprintDateLabel} (${featuredRound.sprintLaps} laps) · Race ${featuredRound.dateLabel} (${featuredRound.laps} laps) · 4:00 PM GMT`
                  : `${featuredRound.country} · ${featuredRound.dateLabel} · 4:00 PM GMT · ${featuredRound.laps} laps`}
              </p>
            </div>

            <div className="border border-white/12 bg-[#0A0B0E]/90 rounded-sm px-8 py-5 text-center shrink-0 min-w-[200px]">
              <p className="font-display-italic text-4xl uppercase text-[#F5F7FA] leading-none">
                {isRaceWeekendLive ? 'ON NOW' : countdown}
              </p>
              <p className="font-display italic font-bold text-[11px] tracking-[0.14em] uppercase text-[#9AA3B2] mt-2">
                {isRaceWeekendLive ? 'RACE WEEKEND' : 'LIGHTS OUT IN'}
              </p>
            </div>
          </button>
        )}

        {/* Sync Season 1 Calendar Strip */}
        <div className="border border-white/10 bg-[#12141A] rounded-sm px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <CalendarPlus className="w-5 h-5 text-[#FF6B00] shrink-0" />
            <div className="min-w-0">
              <p className="font-display italic font-bold text-sm uppercase tracking-[0.06em] text-[#F5F7FA]">
                Sync Season 1 to Your Calendar
              </p>
              <p className="text-xs text-[#9AA3B2]">
                All 12 rounds including Fuji Sprint · 4:00 PM GMT · Works with Apple, Google &amp; Outlook
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={getWebcalUrl()}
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

        {/* Calendar Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRounds.map((round) => {
            const result = resultsByRound[round.id];
            const isPublished = Boolean(result?.published);
          const winner =
            isPublished && result.raceOrder.length > 0
              ? findDriver(result.raceOrder[0])
              : undefined;
          const sprintWinner =
            !winner && isPublished && result.sprintOrder.length > 0
              ? findDriver(result.sprintOrder[0])
              : undefined;
          const displayWinner = winner || sprintWinner;
          const winnerTeam = displayWinner
            ? findTeam(displayWinner.teamId)
            : undefined;
          const isPastDate = round.dateISO < todayISO;

          return (
            <button
              key={round.id}
              type="button"
              onClick={() => onOpenRound(round)}
              className="text-left border border-white/10 bg-[#12141A] rounded-sm p-6 hover:border-[#FF6B00]/60 transition-colors cursor-pointer flex flex-col justify-between gap-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA3B2] mb-2">
                    <span className="font-display italic font-bold tracking-[0.08em] uppercase text-[#FF6B00]">
                      Round {round.roundNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{round.country}</span>
                    {round.isSprintWeekend && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#F5F7FA] font-semibold">
                          Sprint Weekend
                        </span>
                      </>
                    )}
                    {round.isSeasonFinale && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#F5F7FA] font-semibold">
                          Season Finale
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA] leading-tight">
                    {round.circuit}
                  </h3>
                  <p className="text-sm text-[#9AA3B2] mt-1">{round.name}</p>
                </div>

                <svg
                  viewBox="0 0 100 80"
                  className="w-28 h-20 shrink-0"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d={round.trackPathSvg}
                    stroke={isPublished ? '#9AA3B2' : '#F5F7FA'}
                    strokeOpacity={isPublished ? '0.68' : '0.88'}
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <div className="pt-4 border-t border-white/8 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="font-mono-num text-[#D1D7E0]">
                  {round.isSprintWeekend
                    ? `SPRINT ${round.sprintDateLabel} · RACE ${round.dateLabel} · 4:00 PM GMT`
                    : `${round.dateLabel} · 4:00 PM GMT`}
                </span>

                {displayWinner && winnerTeam ? (
                  <div className="flex items-center gap-2 text-[#F5F7FA] font-semibold">
                    <span
                      className="w-1 h-3.5 rounded-[1px]"
                      style={{ backgroundColor: winnerTeam.primaryColor }}
                      aria-hidden="true"
                    />
                    <span className="font-display italic uppercase tracking-wide">
                      {winner ? 'Winner' : 'Sprint Winner'}:{' '}
                      {displayWinner.name}
                    </span>
                  </div>
                ) : (
                  <span className="text-[#9AA3B2]">
                    {isPastDate
                      ? 'Results pending'
                      : `${round.laps} laps · ${round.lengthKm} km`}
                  </span>
                )}
              </div>
            </button>
          );
          })}
        </div>

        {filteredRounds.length === 0 && (
          <div className="border border-white/10 bg-[#12141A] rounded-md p-12 text-center">
            <p className="font-display-italic text-2xl uppercase text-[#F5F7FA] mb-2">
              No Rounds Match This Filter
            </p>
            <p className="text-sm text-[#9AA3B2]">
              Switch back to All Rounds to view the full Season 1 calendar.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
