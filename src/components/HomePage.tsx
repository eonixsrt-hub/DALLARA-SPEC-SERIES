import { User } from 'firebase/auth';
import { ArrowRight, ChevronRight, Crown, Star } from 'lucide-react';
import { useState } from 'react';
import { CALENDAR, DRIVERS, TEAMS } from '../data/leagueData';
import { AppLanguage, t } from '../lib/i18n';
import { getCountdownText, getNextRoundIndex } from '../lib/scoring';
import {
  ConstructorStanding,
  DotdVote,
  Driver,
  DriverStanding,
  NewsArticle,
  PageRoute,
  RaceRound,
  Team,
} from '../types/league';
import { CalendarCarousel } from './CalendarCarousel';
import { DriverOfTheDayBox } from './DriverOfTheDayBox';
import {
  MotorsportTicker,
  RevealLine,
  RotatingPhrase,
  ScrollReveal,
} from './MotionText';
import { NewsCarousel } from './NewsCarousel';
import { TeamLogo } from './TeamLogo';

interface HomePageProps {
  teams?: Team[];
  drivers?: Driver[];
  news: NewsArticle[];
  driverStandings: DriverStanding[];
  constructorStandings: ConstructorStanding[];
  completedRoundIds: Set<string>;
  followedDriverIds: string[];
  language?: AppLanguage;
  user?: User | null;
  dotdVotes?: DotdVote[];
  onSignIn?: () => void;
  onVoteDotd?: (roundId: string, driverId: string) => Promise<void>;
  onToggleFollow: (driverId: string) => void;
  onNavigate: (page: PageRoute) => void;
  onOpenRound: (round: RaceRound) => void;
  onOpenArticle: (article: NewsArticle) => void;
  onSelectTeam: (teamId: string) => void;
  onOpenDriver?: (driverId: string) => void;
  onOpenTeam?: (teamId: string) => void;
}

export function HomePage({
  teams = TEAMS,
  drivers = DRIVERS,
  news,
  driverStandings,
  constructorStandings,
  completedRoundIds,
  followedDriverIds,
  language = 'en-GB',
  user = null,
  dotdVotes = [],
  onSignIn,
  onVoteDotd,
  onToggleFollow,
  onNavigate,
  onOpenRound,
  onOpenArticle,
  onSelectTeam,
  onOpenDriver,
  onOpenTeam,
}: HomePageProps) {
  const [standingsTab, setStandingsTab] = useState<'drivers' | 'constructors'>(
    'drivers'
  );

  const followedRows = driverStandings
    .map((row, idx) => ({ row, pos: idx + 1 }))
    .filter(({ row }) => followedDriverIds.includes(row.driver.id));

  const nextIdx = getNextRoundIndex(CALENDAR);
  const nextRound = CALENDAR[nextIdx];
  const remainingRounds = CALENDAR.slice(nextIdx);
  const calendarRounds =
    remainingRounds.length >= 2 ? remainingRounds : CALENDAR;

  const todayISO = new Date().toISOString().slice(0, 10);
  const isRaceWeekendLive =
    nextRound.sprintDateISO === todayISO || nextRound.dateISO === todayISO;
  const countdown = getCountdownText(nextRound.dateISO);
  const publishedCount = completedRoundIds.size;

  const latestCompletedRound = [...CALENDAR]
    .reverse()
    .find((r) => completedRoundIds.has(r.id));
  const dotdRound = isRaceWeekendLive
    ? nextRound
    : latestCompletedRound || nextRound;

  const tickerItems = [
    'Dallara Spec Series',
    'GT7 Super Formula SF23',
    `Season 1 · ${CALENDAR.length} Rounds`,
    'Sundays at 4:00 PM GMT',
    `Next up: ${nextRound.circuit}`,
    'Same car, pure pace',
    `${drivers.length} drivers across ${teams.length} teams`,
  ];

  return (
    <div className="space-y-12">
      {/* F1-Format Race Weekend Header Strip + Motorsport Ticker */}
      <div>
        <section className="f1-hero-banner border-b border-white/10">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-9 pb-7 space-y-7">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="min-w-0 flex-1">
                <RevealLine delayMs={40}>
                  <p className="font-mono-num text-[11px] sm:text-xs font-semibold tracking-[0.08em] text-[#FF6B00] mb-2 flex flex-wrap items-center gap-2">
                    <span>
                      {isRaceWeekendLive ? 'Race weekend' : 'Next race'} · Round{' '}
                      {nextRound.roundNumber}
                      {nextRound.isSprintWeekend ? ' · Sprint format' : ''}
                    </span>
                    <span className="text-[#6B7485]" aria-hidden="true">
                      ·
                    </span>
                    <RotatingPhrase
                      phrases={[
                        'Same car, pure pace',
                        'Close wheel-to-wheel racing',
                        'Every Sunday at 4:00 PM',
                        'Clean racecraft first',
                      ]}
                      className="text-[#9AA3B2] font-normal tracking-normal"
                    />
                  </p>
                </RevealLine>

                <RevealLine delayMs={120}>
                  <h1 className="font-display font-extrabold text-5xl sm:text-6xl lg:text-7xl text-[#F5F7FA] leading-[0.95] tracking-tight text-balance">
                    {nextRound.circuit}
                  </h1>
                </RevealLine>

                <RevealLine delayMs={210}>
                  <p className="text-sm sm:text-base text-[#B6BDC9] mt-3 max-w-2xl leading-relaxed">
                    {nextRound.isSprintWeekend
                      ? `Sprint on ${nextRound.sprintDateLabel} (${nextRound.sprintLaps} laps) and the main race on ${nextRound.dateLabel} (${nextRound.laps} laps), lights out at 4:00 PM GMT.`
                      : `${nextRound.country} · ${nextRound.dateLabel} · 4:00 PM GMT · ${nextRound.laps} laps (${nextRound.distanceKm} km)`}
                  </p>
                </RevealLine>

                <div className="flex flex-wrap items-center gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => onOpenRound(nextRound)}
                    className="px-6 py-2.5 bg-[#FF6B00] text-white text-sm font-semibold rounded-sm hover:bg-[#E05E00] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    {t(language, 'home.openRaceWeekend')}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('fantasy')}
                    className="px-5 py-2.5 border border-white/20 text-[#F5F7FA] text-sm font-semibold rounded-sm hover:border-[#FF6B00] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {t(language, 'home.fantasyLineup')}
                  </button>
                </div>
              </div>

              {/* Right Timing Block + Exact Circuit Outline */}
              <div className="flex flex-row lg:flex-col items-end justify-between lg:items-end gap-4 pt-5 lg:pt-0 border-t lg:border-t-0 border-white/10 shrink-0">
                <div className="text-left lg:text-right">
                  <RevealLine delayMs={100}>
                    <p className="text-xs font-medium text-[#9AA3B2]">
                      {isRaceWeekendLive ? 'Live right now' : 'Lights out in'}
                    </p>
                  </RevealLine>
                  <RevealLine delayMs={180}>
                    <p className="font-display font-extrabold font-mono-num text-4xl sm:text-5xl text-[#F5F7FA] leading-none mt-1">
                      {isRaceWeekendLive ? 'On Now' : countdown}
                    </p>
                  </RevealLine>
                </div>

                <svg
                  viewBox="0 0 100 80"
                  className="w-36 h-22 sm:w-40 sm:h-24 opacity-90"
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
            </div>

            {/* Slim Hairline Season Strip */}
            <div className="grid grid-cols-2 md:grid-cols-4 border-t border-white/10 pt-5 gap-y-4 md:gap-y-0 md:divide-x divide-white/10">
              <div className="md:pr-6">
                <p className="text-xs text-[#9AA3B2]">Season 1 calendar</p>
                <p className="font-display font-bold text-2xl sm:text-3xl text-[#F5F7FA] font-mono-num leading-tight mt-0.5">
                  {CALENDAR.length} {CALENDAR.length === 1 ? 'round' : 'rounds'}
                </p>
              </div>
              <div className="md:px-6">
                <p className="text-xs text-[#9AA3B2]">Teams on the grid</p>
                <p className="font-display font-bold text-2xl sm:text-3xl text-[#F5F7FA] font-mono-num leading-tight mt-0.5">
                  {teams.length} {teams.length === 1 ? 'team' : 'teams'}
                </p>
              </div>
              <div className="md:px-6">
                <p className="text-xs text-[#9AA3B2]">Drivers competing</p>
                <p className="font-display font-bold text-2xl sm:text-3xl text-[#F5F7FA] font-mono-num leading-tight mt-0.5">
                  {drivers.length} {drivers.length === 1 ? 'driver' : 'drivers'}
                </p>
              </div>
              <div className="md:pl-6">
                <p className="text-xs text-[#9AA3B2]">Rounds completed</p>
                <p className="font-display font-bold text-2xl sm:text-3xl text-[#F5F7FA] font-mono-num leading-tight mt-0.5">
                  {publishedCount} / {CALENDAR.length}
                </p>
              </div>
            </div>
          </div>
        </section>

        <MotorsportTicker items={tickerItems} />
      </div>

      {/* F1-Format Horizontal Swipeable News Carousel */}
      <ScrollReveal className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex items-end justify-between border-b border-white/12 pb-2.5">
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F7FA] leading-none">
            {t(language, 'home.latestNews')}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('news')}
            className="text-xs font-semibold text-[#9AA3B2] hover:text-[#FF6B00] inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            {t(language, 'home.allNews')}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {news.length === 0 ? (
          <div className="border-y border-white/10 py-10 text-center space-y-3">
            <p className="font-display font-bold text-2xl text-[#F5F7FA]">
              No stories published yet
            </p>
            <p className="text-sm text-[#9AA3B2] max-w-md mx-auto">
              Race reports, weekend previews, and video clips will appear here as soon as Race Direction publishes them.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onNavigate('news')}
                className="px-4 py-2 border border-white/15 hover:border-[#FF6B00] text-[#F5F7FA] text-xs font-semibold rounded-sm transition-colors cursor-pointer"
              >
                Open News
              </button>
            </div>
          </div>
        ) : (
          <NewsCarousel
            articles={news}
            onOpenArticle={onOpenArticle}
            variant="home"
            label="Latest paddock news"
          />
        )}
      </ScrollReveal>

      {/* Compact Driver of the Day Voting Strip */}
      {onVoteDotd && onSignIn && (
        <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
          <DriverOfTheDayBox
            tier="d1"
            roundId={dotdRound.id}
            roundNumber={dotdRound.roundNumber}
            circuitName={dotdRound.circuit}
            drivers={drivers.map((d) => {
              const tm = teams.find((tItem) => tItem.id === d.teamId);
              return {
                id: d.id,
                name: d.name,
                number: d.number,
                teamName: tm?.name || 'DSS1 Team',
                primaryColor: tm?.primaryColor || '#FF6B00',
              };
            })}
            votes={dotdVotes}
            user={user}
            onSignIn={onSignIn}
            onVoteDotd={onVoteDotd}
            onOpenDriver={onOpenDriver}
          />
        </section>
      )}

      {/* Followed Drivers Strip (shown when >= 1 D1 driver is followed) */}
      {followedRows.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-4">
          <div className="flex items-end justify-between border-b border-white/10 pb-2.5">
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#F5F7FA] inline-flex items-center gap-2.5 leading-none">
              <Star className="w-5 h-5 text-[#FF6B00] fill-[#FF6B00]" />
              {t(language, 'home.followedDrivers')}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('drivers')}
              className="text-xs font-semibold text-[#9AA3B2] hover:text-[#FF6B00] inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              {t(language, 'home.manageGrid')}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {followedRows.map(({ row, pos }) => (
              <div
                key={row.driver.id}
                className="border border-white/10 bg-[#12141A] rounded-sm overflow-hidden"
              >
                <div
                  className="h-1 w-full"
                  style={{ backgroundColor: row.team.primaryColor }}
                />
                <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono-num text-[11px] text-[#FF6B00]">
                        P{pos} · #{row.driver.number}
                      </p>
                      {onOpenDriver ? (
                        <button
                          type="button"
                          onClick={() => onOpenDriver(row.driver.id)}
                          className="font-display font-bold text-2xl text-[#F5F7FA] hover:text-[#FF6B00] transition-colors leading-tight truncate mt-0.5 block text-left cursor-pointer"
                        >
                          {row.driver.name}
                        </button>
                      ) : (
                        <p className="font-display font-bold text-2xl text-[#F5F7FA] leading-tight truncate mt-0.5">
                          {row.driver.name}
                        </p>
                      )}
                      <p className="text-[11px] text-[#9AA3B2] truncate mt-0.5">
                        {row.team.name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleFollow(row.driver.id)}
                      aria-label={`Unfollow ${row.driver.name}`}
                      className="text-[#FF6B00] hover:text-[#9AA3B2] transition-colors cursor-pointer shrink-0 p-1"
                    >
                      <Star className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-white/8 text-[11px]">
                    <div>
                      <span className="text-[#9AA3B2]">Pts</span>
                      <p className="font-mono-num font-semibold text-[#F5F7FA]">
                        {row.points}
                      </p>
                    </div>
                    <div>
                      <span className="text-[#9AA3B2]">Wins</span>
                      <p className="font-mono-num font-semibold text-[#F5F7FA]">
                        {row.wins}
                      </p>
                    </div>
                    <div>
                      <span className="text-[#9AA3B2]">Podiums</span>
                      <p className="font-mono-num font-semibold text-[#F5F7FA]">
                        {row.podiums}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Championship Standings + Fantasy & VIP Sidebar */}
      <ScrollReveal className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Standings Table (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-end justify-between border-b border-white/12 pb-2.5">
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F7FA] leading-none">
                {t(language, 'home.standings')}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('standings')}
                className="text-xs font-semibold text-[#9AA3B2] hover:text-[#FF6B00] inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                {t(language, 'home.fullTable')}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-6 border-b border-white/10">
              <button
                type="button"
                onClick={() => setStandingsTab('drivers')}
                className={`relative pb-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  standingsTab === 'drivers'
                    ? 'text-[#F5F7FA]'
                    : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                }`}
              >
                Drivers
                {standingsTab === 'drivers' && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#FF6B00]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setStandingsTab('constructors')}
                className={`relative pb-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  standingsTab === 'constructors'
                    ? 'text-[#F5F7FA]'
                    : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                }`}
              >
                Constructors
                {standingsTab === 'constructors' && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#FF6B00]" />
                )}
              </button>
            </div>

            {standingsTab === 'drivers' ? (
              <div className="divide-y divide-white/8 border-b border-white/10">
                {driverStandings.slice(0, 10).map((row, idx) => (
                  <div
                    key={row.driver.id}
                    onClick={() =>
                      onOpenDriver ? onOpenDriver(row.driver.id) : onSelectTeam(row.team.id)
                    }
                    className="flex items-center justify-between py-3 px-1 cursor-pointer hover:bg-white/[0.025] transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="font-mono-num text-xs font-semibold text-[#9AA3B2] w-5 shrink-0">
                        {idx + 1}
                      </span>
                      <span
                        className="w-[3px] h-6 shrink-0"
                        style={{ backgroundColor: row.team.primaryColor }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="font-display font-bold text-lg text-[#F5F7FA] leading-none truncate">
                          {row.driver.name}
                        </p>
                        <p className="text-[11px] text-[#9AA3B2] mt-1 truncate">
                          {row.team.name}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-num text-sm font-semibold text-[#F5F7FA] shrink-0 pl-2">
                      {row.points}
                      <span className="text-[10px] font-normal text-[#9AA3B2] ml-1">
                        PTS
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-white/8 border-b border-white/10">
                {constructorStandings.map((row, idx) => (
                  <div
                    key={row.team.id}
                    onClick={() =>
                      onOpenTeam ? onOpenTeam(row.team.id) : onSelectTeam(row.team.id)
                    }
                    className="flex items-center justify-between py-3 px-1 cursor-pointer hover:bg-white/[0.025] transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="font-mono-num text-xs font-semibold text-[#9AA3B2] w-5 shrink-0">
                        {idx + 1}
                      </span>
                      <TeamLogo team={row.team} size="xs" />
                      <div className="min-w-0">
                        <p className="font-display font-bold text-lg text-[#F5F7FA] leading-none truncate">
                          {row.team.name}
                        </p>
                        <p className="text-[11px] text-[#9AA3B2] mt-1">
                          {row.wins} {row.wins === 1 ? 'win' : 'wins'} ·{' '}
                          {row.podiums}{' '}
                          {row.podiums === 1 ? 'podium' : 'podiums'}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-num text-sm font-semibold text-[#F5F7FA] shrink-0 pl-2">
                      {row.points}
                      <span className="text-[10px] font-normal text-[#9AA3B2] ml-1">
                        PTS
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}

            {publishedCount === 0 && (
              <p className="text-xs text-[#9AA3B2] leading-relaxed">
                Standings update automatically as Race Direction publishes official round results in Calendar.
              </p>
            )}
          </div>

          {/* Right Promo Column (4 cols) */}
          <div className="lg:col-span-4 space-y-5 lg:pt-11">
            <div className="border-t-2 border-t-[#FF6B00] bg-[#12141A] border border-white/10 rounded-sm p-5 space-y-3">
              <p className="text-xs font-semibold text-[#FF6B00]">
                Fantasy league
              </p>
              <h3 className="font-display font-bold text-2xl text-[#F5F7FA] leading-tight">
                Pick your Season 1 lineup
              </h3>
              <p className="text-sm text-[#9AA3B2] leading-relaxed">
                Spend your $100.0M budget on 3 drivers and 1 team, then choose a captain each weekend to score double points.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('fantasy')}
                className="w-full py-2.5 bg-[#FF6B00] hover:bg-[#E05E00] text-white text-sm font-semibold rounded-sm transition-colors cursor-pointer"
              >
                Open Fantasy Hub
              </button>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('membership')}
              className="group w-full text-left border border-white/12 bg-[#12141A] hover:border-[#FF6B00]/60 rounded-sm p-5 transition-colors cursor-pointer space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.1em] text-[#FF6B00]">
                  VIP Access · €3.00 / month
                </p>
                <Crown className="w-4 h-4 text-[#F59E0B] shrink-0" />
              </div>
              <h3 className="font-display font-bold text-2xl text-[#F5F7FA] leading-tight">
                {t(language, 'home.premiumPackage')}
              </h3>
              <ul className="space-y-1 text-xs text-[#D1D7E0]">
                <li className="flex items-start gap-2">
                  <Crown className="w-3.5 h-3.5 text-[#F59E0B] shrink-0 mt-0.5" />
                  <span>Insider intel &amp; early event announcements</span>
                </li>
                <li className="flex items-start gap-2">
                  <Crown className="w-3.5 h-3.5 text-[#F59E0B] shrink-0 mt-0.5" />
                  <span>Driver &amp; team interview access + VIP badge</span>
                </li>
                <li className="flex items-start gap-2">
                  <Crown className="w-3.5 h-3.5 text-[#F59E0B] shrink-0 mt-0.5" />
                  <span>25–30% off store clothing &amp; exclusive rewards</span>
                </li>
              </ul>
              <p className="text-[11px] text-[#9AA3B2]">
                Billed monthly · Cancel anytime · No refunds
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF6B00]">
                {t(language, 'home.viewPackage')}
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          </div>
        </div>
      </ScrollReveal>

      {/* Constructors Showcase */}
      <ScrollReveal className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex items-end justify-between border-b border-white/12 pb-2.5">
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F7FA] leading-none">
            {t(language, 'home.constructors')}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('teams')}
            className="text-xs font-semibold text-[#9AA3B2] hover:text-[#FF6B00] inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            {t(language, 'home.allTeams')}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {teams.map((team) => {
            const roster = drivers.filter((d) => d.teamId === team.id);
            return (
              <button
                key={team.id}
                type="button"
                onClick={() =>
                  onOpenTeam ? onOpenTeam(team.id) : onSelectTeam(team.id)
                }
                className="text-left border border-white/10 bg-[#12141A] rounded-sm overflow-hidden hover:border-[#FF6B00]/60 transition-colors cursor-pointer group"
              >
                <div className="flex h-1 w-full">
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
                        <h3 className="font-display font-bold text-2xl text-[#F5F7FA] group-hover:text-[#FF6B00] transition-colors truncate">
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
                  <div className="divide-y divide-white/6 text-sm">
                    {roster.map((driver) => (
                      <div
                        key={driver.id}
                        className="flex items-center justify-between py-1.5 text-[#D1D7E0]"
                      >
                        <span className="font-medium truncate">
                          {driver.name}
                        </span>
                        <span className="font-mono-num text-xs text-[#9AA3B2] shrink-0 pl-2">
                          {driver.role === 'Reserve'
                            ? 'Reserve'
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
      </ScrollReveal>

      {/* Upcoming Rounds Strip */}
      <ScrollReveal className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex items-end justify-between border-b border-white/12 pb-2.5">
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F7FA] leading-none">
            {t(language, 'home.upcomingRounds')}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="text-xs font-semibold text-[#9AA3B2] hover:text-[#FF6B00] inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            {t(language, 'home.fullCalendar')}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <CalendarCarousel
          rounds={calendarRounds}
          onSelectRound={onOpenRound}
          variant="home"
          label="Upcoming calendar rounds"
          highlightRoundId={nextRound.id}
          getStatusLabel={(round, isPastDate) => {
            if (completedRoundIds.has(round.id)) {
              return (
                <span className="text-emerald-400 font-medium">
                  Results published
                </span>
              );
            }
            if (isPastDate) {
              return <span className="text-[#9AA3B2]">Results pending</span>;
            }
            return (
              <span className="text-[#9AA3B2]">
                {round.laps} laps · {round.lengthKm} km
              </span>
            );
          }}
        />
      </ScrollReveal>
    </div>
  );
}
