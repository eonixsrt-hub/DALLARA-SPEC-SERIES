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
import { CalendarCarousel } from './CalendarCarousel';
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
                { id: 'all', label: 'All Rounds' },
                { id: 'upcoming', label: 'Upcoming' },
                { id: 'completed', label: 'Past' },
                { id: 'sprint', label: 'Sprint' },
              ] as { id: FilterMode; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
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
              <p className="font-mono-num text-xs font-semibold tracking-[0.1em] uppercase text-[#FF6B00] mb-2">
                Next Race · Round {featuredRound.roundNumber}
                {featuredRound.isSprintWeekend ? ' · Sprint Weekend' : ''}
              </p>
              <h2 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl text-[#F5F7FA] leading-none">
                {featuredRound.circuit}
              </h2>
              <p className="text-sm sm:text-base text-[#B6BDC9] mt-3">
                {featuredRound.isSprintWeekend
                  ? `Sprint ${featuredRound.sprintDateLabel} (${featuredRound.sprintLaps} laps) · Race ${featuredRound.dateLabel} (${featuredRound.laps} laps) · 4:00 PM GMT`
                  : `${featuredRound.country} · ${featuredRound.dateLabel} · 4:00 PM GMT · ${featuredRound.laps} laps`}
              </p>
            </div>

            <div className="border border-white/12 bg-[#0A0B0E]/90 rounded-sm px-8 py-5 text-center shrink-0 min-w-[200px]">
              <p className="font-display font-extrabold font-mono-num text-4xl text-[#F5F7FA] leading-none">
                {isRaceWeekendLive ? 'On Now' : countdown}
              </p>
              <p className="font-mono-num text-[11px] font-medium tracking-[0.12em] uppercase text-[#9AA3B2] mt-2">
                {isRaceWeekendLive ? 'Race Weekend' : 'Lights Out In'}
              </p>
            </div>
          </button>
        )}

        {/* Sync Season 1 Calendar Strip */}
        <div className="border border-white/10 bg-[#12141A] rounded-sm px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <CalendarPlus className="w-5 h-5 text-[#FF6B00] shrink-0" />
            <div className="min-w-0">
              <p className="font-display font-bold text-base text-[#F5F7FA]">
                Sync Season 1 to your calendar
              </p>
              <p className="text-xs text-[#9AA3B2]">
                All 12 rounds including Fuji Sprint · 4:00 PM GMT · Works with Apple, Google &amp; Outlook
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={getWebcalUrl()}
              className="px-3.5 py-2 bg-[#FF6B00] hover:bg-[#E05E00] text-white text-xs font-semibold rounded-sm transition-colors whitespace-nowrap"
            >
              Subscribe
            </a>
            <button
              type="button"
              onClick={handleCopyFeedUrl}
              className="px-3.5 py-2 bg-[#1A1E27] hover:bg-[#232936] border border-white/12 text-[#F5F7FA] text-xs font-semibold rounded-sm transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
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
              className="px-3.5 py-2 bg-[#0A0B0E] hover:bg-[#1A1E27] border border-white/12 text-[#D1D7E0] text-xs font-semibold rounded-sm transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download .ics
            </button>
          </div>
        </div>

        {/* Swipeable Calendar Carousel */}
        {filteredRounds.length > 0 ? (
          <CalendarCarousel
            rounds={filteredRounds}
            onSelectRound={onOpenRound}
            variant="calendar"
            label="Season 1 calendar"
            initialRoundId={filter === 'all' ? featuredRound.id : undefined}
            highlightRoundId={featuredRound.id}
            renderFooterRight={(round, isPastDate) => {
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

              if (displayWinner && winnerTeam) {
                return (
                  <div className="flex items-center gap-2 text-[#F5F7FA] font-semibold">
                    <span
                      className="w-1 h-3.5 rounded-[1px]"
                      style={{ backgroundColor: winnerTeam.primaryColor }}
                      aria-hidden="true"
                    />
                    <span className="font-display font-bold text-sm">
                      {winner ? 'Winner' : 'Sprint Winner'}:{' '}
                      {displayWinner.name}
                    </span>
                  </div>
                );
              }

              return (
                <span className="text-[#9AA3B2]">
                  {isPastDate
                    ? 'Results pending'
                    : `${round.laps} laps · ${round.lengthKm} km`}
                </span>
              );
            }}
          />
        ) : (
          <div className="border border-white/10 bg-[#12141A] rounded-md p-12 text-center">
            <p className="font-display font-bold text-2xl text-[#F5F7FA] mb-2">
              No rounds match this filter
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
