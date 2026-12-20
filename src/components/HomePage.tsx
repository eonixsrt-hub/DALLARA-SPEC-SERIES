import { ArrowRight, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { CALENDAR, DRIVERS, TEAMS } from '../data/leagueData';
import { getCountdownText, getNextRoundIndex } from '../lib/scoring';
import {
  ConstructorStanding,
  DriverStanding,
  NewsArticle,
  PageRoute,
  RaceRound,
} from '../types/league';
import { TeamLogo } from './TeamLogo';

interface HomePageProps {
  news: NewsArticle[];
  driverStandings: DriverStanding[];
  constructorStandings: ConstructorStanding[];
  completedRoundIds: Set<string>;
  onNavigate: (page: PageRoute) => void;
  onOpenRound: (round: RaceRound) => void;
  onOpenArticle: (article: NewsArticle) => void;
  onSelectTeam: (teamId: string) => void;
}

export function HomePage({
  news,
  driverStandings,
  constructorStandings,
  completedRoundIds,
  onNavigate,
  onOpenRound,
  onOpenArticle,
  onSelectTeam,
}: HomePageProps) {
  const [standingsTab, setStandingsTab] = useState<'drivers' | 'constructors'>(
    'drivers'
  );

  const nextIdx = getNextRoundIndex(CALENDAR);
  const nextRound = CALENDAR[nextIdx];
  const upcomingRounds = CALENDAR.slice(nextIdx, nextIdx + 4);
  const leadStory = news[0];
  const secondaryStories = news.slice(1, 4);

  const todayISO = new Date().toISOString().slice(0, 10);
  const isRaceWeekendLive =
    nextRound.sprintDateISO === todayISO || nextRound.dateISO === todayISO;
  const countdown = getCountdownText(nextRound.dateISO);
  const publishedCount = completedRoundIds.size;

  return (
    <div className="space-y-14">
      {/* F1-Style Diagonal Carbon & Racing-Red Broadcast Header */}
      <section className="relative overflow-hidden f1-hero-banner border-b border-white/10">
        <img
          src="/assets/aistudio/IMG_3273_c3d594b9.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute right-[-6%] top-1/2 -translate-y-1/2 h-[140%] w-auto object-contain mix-blend-screen opacity-[0.06]"
        />
        <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 pt-12 pb-10 space-y-8">
          {/* Next Race / On Now Broadcast Card matching user reference */}
          <div className="f1-panel-bg border border-white/12 rounded-md p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="min-w-0 flex-1">
              <p className="font-display italic font-bold text-xs sm:text-sm tracking-[0.12em] uppercase text-[#FF6B00] mb-2">
                {isRaceWeekendLive ? 'RACE WEEKEND · ' : 'NEXT RACE · '}
                ROUND {nextRound.roundNumber}
                {nextRound.isSprintWeekend ? ' · SPRINT FORMAT' : ''}
              </p>

              <h1 className="font-display-italic text-5xl sm:text-6xl lg:text-7xl uppercase text-[#F5F7FA] leading-[0.92] tracking-tight text-balance">
                {nextRound.circuit}
              </h1>

              <p className="text-sm sm:text-base text-[#B6BDC9] mt-3 max-w-2xl">
                {nextRound.isSprintWeekend
                  ? `Sprint ${nextRound.sprintDateLabel} (${nextRound.sprintLaps} laps) · Feature Race ${nextRound.dateLabel} (${nextRound.laps} laps) · 4:00 PM GMT`
                  : `${nextRound.country} · ${nextRound.dateLabel} · 4:00 PM GMT · ${nextRound.laps} laps · ${nextRound.distanceKm} km`}
              </p>

              <div className="flex flex-wrap items-center gap-4 mt-7">
                <button
                  type="button"
                  onClick={() => onOpenRound(nextRound)}
                  className="px-6 py-2.5 bg-[#FF6B00] text-white font-display italic font-bold text-sm tracking-[0.06em] uppercase rounded-sm hover:bg-[#E05E00] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  Open Race Weekend
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('fantasy')}
                  className="px-5 py-2.5 border border-white/20 text-[#F5F7FA] font-display italic font-bold text-sm tracking-[0.06em] uppercase rounded-sm hover:border-white/40 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Fantasy Lineup
                </button>
              </div>
            </div>

            {/* Right Status Block ("ON NOW" / Countdown) + Circuit Outline */}
            <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-5 shrink-0">
              <div className="border border-white/12 bg-[#0A0B0E]/85 rounded-sm px-8 py-5 text-center min-w-[210px]">
                <p className="font-display-italic text-4xl sm:text-5xl uppercase text-[#F5F7FA] leading-none">
                  {isRaceWeekendLive ? 'ON NOW' : countdown}
                </p>
                <p className="font-display italic font-bold text-xs tracking-[0.14em] uppercase text-[#9AA3B2] mt-2">
                  {isRaceWeekendLive ? 'RACE WEEKEND' : 'LIGHTS OUT IN'}
                </p>
              </div>

              <svg
                viewBox="0 0 100 80"
                className="w-40 h-20 self-center lg:self-end opacity-85"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d={nextRound.trackPathSvg}
                  stroke="#FF6B00"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>

          {/* Compact 4-column Championship Stat Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 border border-white/10 bg-[#0E1015] rounded-sm divide-y md:divide-y-0 md:divide-x divide-white/10">
            <div className="px-5 py-4">
              <p className="font-display italic font-bold text-[11px] tracking-[0.12em] uppercase text-[#9AA3B2]">
                Season 1 Calendar
              </p>
              <p className="font-display-italic text-3xl text-[#F5F7FA] font-mono-num mt-0.5">
                {CALENDAR.length} ROUNDS
              </p>
            </div>
            <div className="px-5 py-4">
              <p className="font-display italic font-bold text-[11px] tracking-[0.12em] uppercase text-[#9AA3B2]">
                Constructors
              </p>
              <p className="font-display-italic text-3xl text-[#F5F7FA] font-mono-num mt-0.5">
                {TEAMS.length} TEAMS
              </p>
            </div>
            <div className="px-5 py-4">
              <p className="font-display italic font-bold text-[11px] tracking-[0.12em] uppercase text-[#9AA3B2]">
                Registered Grid
              </p>
              <p className="font-display-italic text-3xl text-[#F5F7FA] font-mono-num mt-0.5">
                {DRIVERS.length} DRIVERS
              </p>
            </div>
            <div className="px-5 py-4">
              <p className="font-display italic font-bold text-[11px] tracking-[0.12em] uppercase text-[#9AA3B2]">
                Classified Rounds
              </p>
              <p className="font-display-italic text-3xl text-[#F5F7FA] font-mono-num mt-0.5">
                {publishedCount} / {CALENDAR.length}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Grid: News & Standings */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* News Column */}
          <div className="lg:col-span-8 space-y-5">
            <div className="flex items-end justify-between border-b border-white/10 pb-2.5">
              <h2 className="font-display-italic text-3xl sm:text-4xl uppercase text-[#F5F7FA]">
                Latest News
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('news')}
                className="font-display italic font-bold text-xs tracking-[0.08em] uppercase text-[#9AA3B2] hover:text-[#FF6B00] inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                All News
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {leadStory && (
              <article
                onClick={() => onOpenArticle(leadStory)}
                className="group cursor-pointer f1-panel-bg border border-white/10 rounded-md p-6 sm:p-8 hover:border-[#FF6B00]/60 transition-colors"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA3B2] mb-3">
                  <span className="font-display italic font-bold tracking-[0.08em] uppercase text-[#FF6B00]">
                    {leadStory.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">
                    {leadStory.publishedDateLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{leadStory.readMinutes} min read</span>
                </div>
                <h3 className="font-display-italic text-3xl sm:text-4xl uppercase text-[#F5F7FA] leading-tight group-hover:text-white text-balance">
                  {leadStory.title}
                </h3>
                <p className="text-sm sm:text-base text-[#B6BDC9] mt-3 leading-relaxed max-w-2xl">
                  {leadStory.excerpt}
                </p>
                <p className="text-xs text-[#9AA3B2] mt-5">
                  By {leadStory.authorName}
                </p>
              </article>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {secondaryStories.map((story) => (
                <article
                  key={story.id}
                  onClick={() => onOpenArticle(story)}
                  className="group cursor-pointer flex flex-col border border-white/10 bg-[#12141A] rounded-md p-5 hover:border-[#FF6B00]/60 transition-colors"
                >
                  <p className="text-xs text-[#9AA3B2] mb-2">
                    <span className="font-display italic font-bold tracking-[0.08em] uppercase text-[#FF6B00]">
                      {story.category}
                    </span>{' '}
                    ·{' '}
                    <span className="font-mono-num">
                      {story.publishedDateLabel}
                    </span>
                  </p>
                  <h4 className="font-display-italic text-xl uppercase text-[#F5F7FA] leading-snug group-hover:text-white line-clamp-3 flex-1">
                    {story.title}
                  </h4>
                  <p className="text-xs text-[#6B7485] mt-4 pt-3 border-t border-white/8">
                    {story.readMinutes} min read
                  </p>
                </article>
              ))}
            </div>
          </div>

          {/* Standings Column */}
          <div className="lg:col-span-4 space-y-5">
            <div className="flex items-end justify-between border-b border-white/10 pb-2.5">
              <h2 className="font-display-italic text-3xl sm:text-4xl uppercase text-[#F5F7FA]">
                Standings
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('standings')}
                className="font-display italic font-bold text-xs tracking-[0.08em] uppercase text-[#9AA3B2] hover:text-[#FF6B00] inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                Full Table
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="border border-white/10 bg-[#12141A] rounded-md p-5">
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#0A0B0E] rounded-sm mb-4">
                <button
                  type="button"
                  onClick={() => setStandingsTab('drivers')}
                  className={`py-2 font-display italic font-bold text-xs tracking-[0.08em] uppercase rounded-sm transition-colors cursor-pointer ${
                    standingsTab === 'drivers'
                      ? 'bg-[#FF6B00] text-white'
                      : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                  }`}
                >
                  Drivers
                </button>
                <button
                  type="button"
                  onClick={() => setStandingsTab('constructors')}
                  className={`py-2 font-display italic font-bold text-xs tracking-[0.08em] uppercase rounded-sm transition-colors cursor-pointer ${
                    standingsTab === 'constructors'
                      ? 'bg-[#FF6B00] text-white'
                      : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                  }`}
                >
                  Constructors
                </button>
              </div>

              {standingsTab === 'drivers' ? (
                <div className="divide-y divide-white/8">
                  {driverStandings.slice(0, 8).map((row, idx) => (
                    <div
                      key={row.driver.id}
                      onClick={() => onSelectTeam(row.team.id)}
                      className="flex items-center justify-between py-2.5 cursor-pointer hover:bg-white/[0.02] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono-num text-xs text-[#9AA3B2] w-5 shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/20"
                          style={{ backgroundColor: row.team.primaryColor }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="font-display italic font-bold text-base uppercase text-[#F5F7FA] leading-none truncate">
                            {row.driver.name}
                          </p>
                          <p className="text-[11px] text-[#9AA3B2] mt-0.5 truncate">
                            {row.team.name}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono-num text-sm font-semibold text-[#F5F7FA] shrink-0 pl-2">
                        {row.points} PTS
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="divide-y divide-white/8">
                  {constructorStandings.map((row, idx) => (
                    <div
                      key={row.team.id}
                      onClick={() => onSelectTeam(row.team.id)}
                      className="flex items-center justify-between py-3 cursor-pointer hover:bg-white/[0.02] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono-num text-xs text-[#9AA3B2] w-5 shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <TeamLogo team={row.team} size="xs" />
                        <div className="min-w-0">
                          <p className="font-display italic font-bold text-base uppercase text-[#F5F7FA] leading-none truncate">
                            {row.team.name}
                          </p>
                          <p className="text-[11px] text-[#9AA3B2] mt-0.5">
                            {row.wins} {row.wins === 1 ? 'win' : 'wins'} ·{' '}
                            {row.podiums}{' '}
                            {row.podiums === 1 ? 'podium' : 'podiums'}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono-num text-sm font-semibold text-[#F5F7FA] shrink-0 pl-2">
                        {row.points} PTS
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {publishedCount === 0 && (
                <p className="text-xs text-[#9AA3B2] pt-3 mt-3 border-t border-white/8 leading-relaxed">
                  Standings update automatically as Race Direction publishes official round results in Calendar.
                </p>
              )}
            </div>

            <div className="f1-panel-bg border border-white/10 rounded-md p-5">
              <p className="font-display italic font-bold text-xs tracking-[0.1em] uppercase text-[#FF6B00] mb-1">
                Fantasy League
              </p>
              <h3 className="font-display-italic text-2xl uppercase text-[#F5F7FA] mb-2">
                Build Your Season 1 Lineup
              </h3>
              <p className="text-sm text-[#9AA3B2] mb-4 leading-relaxed">
                Manage a $100.0M budget, select 3 drivers and 1 constructor, and double your captain’s score every weekend.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('fantasy')}
                className="w-full py-2.5 bg-[#FF6B00] hover:bg-[#E05E00] text-white font-display italic font-bold text-sm tracking-[0.06em] uppercase rounded-sm transition-colors cursor-pointer"
              >
                Open Fantasy Hub
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Constructors Showcase */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex items-end justify-between border-b border-white/10 pb-2.5">
          <h2 className="font-display-italic text-3xl sm:text-4xl uppercase text-[#F5F7FA]">
            Constructors
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('teams')}
            className="font-display italic font-bold text-xs tracking-[0.08em] uppercase text-[#9AA3B2] hover:text-[#FF6B00] inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            All Teams
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TEAMS.map((team) => {
            const roster = DRIVERS.filter((d) => d.teamId === team.id);
            return (
              <button
                key={team.id}
                type="button"
                onClick={() => onSelectTeam(team.id)}
                className="text-left border border-white/10 bg-[#12141A] rounded-md overflow-hidden hover:border-[#FF6B00]/60 transition-colors cursor-pointer group"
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
                <div className="p-5">
                  <div className="flex items-center gap-3.5 mb-4">
                    <TeamLogo team={team} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display-italic text-2xl uppercase text-[#F5F7FA] group-hover:text-white truncate">
                          {team.name}
                        </h3>
                        <span className="font-mono-num text-xs text-[#9AA3B2] shrink-0">
                          {team.shortName}
                        </span>
                      </div>
                      <p className="text-xs text-[#9AA3B2] mt-0.5 truncate">
                        {team.colorLabels}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-sm">
                    {roster.map((driver) => (
                      <div
                        key={driver.id}
                        className="flex items-center justify-between text-[#D1D7E0]"
                      >
                        <span className="font-display italic font-semibold uppercase tracking-wide">
                          {driver.name}
                        </span>
                        <span className="font-mono-num text-xs text-[#9AA3B2]">
                          {driver.role === 'Reserve'
                            ? 'RESERVE'
                            : `#${driver.number}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Upcoming Rounds Strip */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex items-end justify-between border-b border-white/10 pb-2.5">
          <h2 className="font-display-italic text-3xl sm:text-4xl uppercase text-[#F5F7FA]">
            Upcoming Rounds
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="font-display italic font-bold text-xs tracking-[0.08em] uppercase text-[#9AA3B2] hover:text-[#FF6B00] inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            Full Calendar
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {upcomingRounds.map((round) => (
            <button
              key={round.id}
              type="button"
              onClick={() => onOpenRound(round)}
              className="text-left border border-white/10 bg-[#12141A] rounded-md p-5 hover:border-[#FF6B00]/60 transition-colors cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-[#9AA3B2] mb-2">
                  <span className="font-display italic font-bold tracking-[0.08em] text-[#FF6B00]">
                    R{String(round.roundNumber).padStart(2, '0')}
                  </span>
                  <span className="font-mono-num">
                    {round.isSprintWeekend
                      ? `${round.sprintDateLabel} · ${round.dateLabel}`
                      : round.dateLabel}
                  </span>
                </div>
                <svg
                  viewBox="0 0 100 80"
                  className="w-full h-14 my-2"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d={round.trackPathSvg}
                    stroke="#F5F7FA"
                    strokeOpacity="0.7"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                </svg>
                <h3 className="font-display-italic text-xl uppercase text-[#F5F7FA] leading-tight mt-2">
                  {round.circuit}
                </h3>
                <p className="text-xs text-[#9AA3B2] mt-1">
                  {round.country}
                  {round.isSprintWeekend ? ' · Sprint Weekend' : ''}
                  {round.isSeasonFinale ? ' · Season Finale' : ''}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
