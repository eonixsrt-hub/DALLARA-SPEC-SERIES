import { ArrowLeft, BookOpen, CalendarPlus, Check, Copy, Download } from 'lucide-react';
import { useState } from 'react';
import {
  D2_CALENDAR,
  D2_DRIVERS,
  D2_RACE_TIME_LABEL,
  D2_TEAMS,
  D2Team,
  getD2TeamById,
} from '../data/d2Data';
import {
  buildD2CalendarIcs,
  D2_CALENDAR_FEED_PATH,
  downloadIcsFile,
  getCalendarFeedUrl,
  getD2GoogleCalendarUrl,
  getWebcalUrl,
} from '../lib/calendar';
import { getCountdownText, getNextRoundIndex } from '../lib/scoring';
import { PageRoute } from '../types/league';
import { PageBanner } from './PageBanner';

interface D2PageProps {
  onSwitchToD1: () => void;
  onNavigate: (page: PageRoute) => void;
}

type D2Tab = 'overview' | 'calendar' | 'teams' | 'standings';

const D2_TABS: { id: D2Tab; label: string }[] = [
  { id: 'overview', label: 'OVERVIEW' },
  { id: 'calendar', label: 'CALENDAR (8)' },
  { id: 'teams', label: 'TEAMS & DRIVERS' },
  { id: 'standings', label: 'STANDINGS' },
];

function D2TeamBadge({ team, size = 'md' }: { team: D2Team; size?: 'xs' | 'sm' | 'md' }) {
  const dim =
    size === 'xs' ? 'w-6 h-6 text-[9px]' : size === 'sm' ? 'w-8 h-8 text-[10px]' : 'w-12 h-12 text-xs';

  if (team.logoUrl) {
    const isWhiteBg = team.id === 'brawn-egp' || team.id === 'lynix-gp';
    const isContain = isWhiteBg || team.id === 'palith';
    return (
      <div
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
      className={`${dim} rounded-sm border border-white/15 shrink-0 flex items-center justify-center font-display italic font-bold text-[#0A0B0E]`}
      style={{
        backgroundColor: team.primaryColor,
        color: team.primaryColor === '#C8F904' ? '#0A0B0E' : '#FFFFFF',
      }}
    >
      {team.shortName}
    </div>
  );
}

export function D2Page({ onSwitchToD1, onNavigate }: D2PageProps) {
  const [tab, setTab] = useState<D2Tab>('overview');
  const [standingsView, setStandingsView] = useState<'drivers' | 'constructors'>('drivers');
  const [copiedFeed, setCopiedFeed] = useState(false);

  const nextIdx = getNextRoundIndex(D2_CALENDAR);
  const nextRound = D2_CALENDAR[nextIdx];
  const todayISO = new Date().toISOString().slice(0, 10);
  const isRaceDay = nextRound.dateISO === todayISO;
  const countdown = getCountdownText(nextRound.dateISO);

  const handleCopyFeedUrl = async () => {
    const url = getCalendarFeedUrl(D2_CALENDAR_FEED_PATH);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedFeed(true);
      setTimeout(() => setCopiedFeed(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedFeed(true);
      setTimeout(() => setCopiedFeed(false), 2500);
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
        subtitle="6 teams, 12 drivers, and 8 rounds from Suzuka to Yas Marina for drivers below rating B."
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
            <section className="f1-panel-bg border border-white/12 rounded-md p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="min-w-0 max-w-3xl">
                <p className="font-display italic font-bold text-xs tracking-[0.12em] uppercase text-[#FF6B00] mb-2">
                  {nextRound.roundNumber === 1 ? 'Season 1 Opener' : 'Next Race'} · Round{' '}
                  {nextRound.roundNumber}
                </p>
                <h2 className="font-display-italic text-4xl sm:text-5xl uppercase text-[#F5F7FA] leading-none mb-3">
                  {nextRound.circuit}
                </h2>
                <p className="text-sm sm:text-base text-[#B6BDC9] leading-relaxed">
                  {nextRound.country} · {nextRound.dateLabel} · {D2_RACE_TIME_LABEL} ·{' '}
                  {nextRound.lengthKm} km · {nextRound.turns} turns. Dallara 2 drivers
                  must attend at least 6 of 8 rounds (75%).
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setTab('calendar')}
                    className="px-4 py-2 bg-[#FF6B00] hover:bg-[#E05E00] text-white font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm transition-colors cursor-pointer"
                  >
                    View 8-Round Calendar
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('rules')}
                    className="px-4 py-2 bg-[#1A1E27] hover:bg-[#232936] border border-white/12 text-[#F5F7FA] font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Rulebook
                  </button>
                  <button
                    type="button"
                    onClick={onSwitchToD1}
                    className="px-4 py-2 bg-[#0A0B0E] hover:bg-[#1A1E27] border border-white/12 text-[#D1D7E0] font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Switch to D1
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-4 shrink-0">
                <div className="border border-white/12 bg-[#0A0B0E]/85 rounded-sm px-7 py-4 text-center min-w-[200px]">
                  <p className="font-display-italic text-4xl uppercase text-[#F5F7FA] leading-none">
                    {isRaceDay ? 'ON NOW' : countdown}
                  </p>
                  <p className="font-display italic font-bold text-[11px] tracking-[0.14em] uppercase text-[#9AA3B2] mt-1.5">
                    {isRaceDay ? 'RACE DAY' : 'LIGHTS OUT IN'}
                  </p>
                </div>
                <svg
                  viewBox="0 0 100 80"
                  className="w-36 h-20 self-center lg:self-end opacity-85"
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
            </section>

            {/* Quick Stats */}
            <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Rounds', value: `${D2_CALENDAR.length}` },
                { label: 'Teams', value: `${D2_TEAMS.length}` },
                { label: 'Drivers', value: `${D2_DRIVERS.length}` },
                { label: 'Eligibility', value: '< B' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="border border-white/10 bg-[#12141A] rounded-md px-5 py-4"
                >
                  <p className="font-display italic font-bold text-xs tracking-[0.1em] uppercase text-[#9AA3B2]">
                    {stat.label}
                  </p>
                  <p className="font-display-italic text-3xl sm:text-4xl text-[#F5F7FA] mt-1">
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
                {D2_TEAMS.map((team) => {
                  const members = D2_DRIVERS.filter((d) => d.teamId === team.id);
                  return (
                    <button
                      key={team.id}
                      type="button"
                      onClick={() => setTab('teams')}
                      className="text-left border border-white/10 bg-[#12141A] rounded-md overflow-hidden hover:border-[#FF6B00]/60 transition-colors cursor-pointer"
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
                8 rounds · {D2_RACE_TIME_LABEL}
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {D2_CALENDAR.map((round) => (
                <div
                  key={round.id}
                  className="border border-white/10 bg-[#12141A] rounded-md p-6 flex flex-col justify-between gap-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA3B2] mb-2">
                        <span className="font-display italic font-bold tracking-[0.08em] uppercase text-[#FF6B00]">
                          Round {round.roundNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{round.country}</span>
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
                      className="w-24 h-16 shrink-0"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d={round.trackPathSvg}
                        stroke="#F5F7FA"
                        strokeOpacity="0.85"
                        strokeWidth="2.8"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <div className="pt-4 border-t border-white/8 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span className="font-mono-num text-[#D1D7E0]">
                      SAT {round.dateLabel} · 4:00 PM GMT
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-[#9AA3B2]">
                        {round.lengthKm} km · {round.turns} turns
                      </span>
                      <a
                        href={getD2GoogleCalendarUrl(round)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#FF6B00] hover:text-[#E05E00] font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        Add
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TEAMS & DRIVERS */}
        {tab === 'teams' && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA]">
                DSS2 Teams &amp; Academy Roster
              </h2>
              <span className="text-xs text-[#9AA3B2]">
                {D2_TEAMS.length} teams · {D2_DRIVERS.length} drivers
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {D2_TEAMS.map((team) => {
                const members = D2_DRIVERS.filter((d) => d.teamId === team.id);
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
                            <h3 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA] truncate">
                              {team.name}
                            </h3>
                            <p className="text-xs text-[#9AA3B2]">
                              {team.type}
                              {!team.colorsConfirmed ? ' · Colours TBC' : ''}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-white/8 divide-y divide-white/6">
                        {members.map((driver) => (
                          <div
                            key={driver.id}
                            className="py-3 flex items-center justify-between gap-3 text-sm"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-display-italic text-xl text-[#FF6B00] w-9 shrink-0">
                                {driver.number === 'TBC' ? '—' : driver.number}
                              </span>
                              <div className="min-w-0">
                                <p className="font-semibold text-[#F5F7FA] truncate">
                                  {driver.name}
                                </p>
                                {driver.academyAffiliation && (
                                  <p className="text-[11px] font-semibold text-[#FF6B00]">
                                    Academy: {driver.academyAffiliation}
                                  </p>
                                )}
                              </div>
                            </div>
                            <span className="text-xs text-[#9AA3B2] shrink-0">
                              {driver.role === 'Reserve'
                                ? 'Reserve'
                                : driver.number === 'TBC'
                                  ? 'No. TBC'
                                  : 'Main Driver'}
                            </span>
                          </div>
                        ))}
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
                  Pre-season table · Updates automatically once Round 1 Suzuka
                  results are entered.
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
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] font-display italic uppercase tracking-[0.08em] text-[#9AA3B2]">
                      <th className="py-3 px-4 text-left w-14">Pos</th>
                      <th className="py-3 px-4 text-left">Driver</th>
                      <th className="py-3 px-4 text-left">Team</th>
                      <th className="py-3 px-4 text-right w-24">No.</th>
                      <th className="py-3 px-4 text-right w-24">Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6">
                    {D2_DRIVERS.map((driver, idx) => {
                      const team = getD2TeamById(driver.teamId)!;
                      return (
                        <tr key={driver.id} className="hover:bg-white/[0.02]">
                          <td className="py-3 px-4 font-mono-num text-[#9AA3B2]">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-semibold text-[#F5F7FA]">
                              {driver.name}
                            </span>
                            {driver.academyAffiliation && (
                              <span className="ml-2 text-[11px] text-[#FF6B00] font-medium">
                                ({driver.academyAffiliation})
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2 text-[#D1D7E0]">
                              <D2TeamBadge team={team} size="xs" />
                              <span>{team.name}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num text-[#9AA3B2]">
                            {driver.number === 'TBC' ? '—' : `#${driver.number}`}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-bold text-[#F5F7FA]">
                            0
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="border border-white/10 bg-[#12141A] rounded-md overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] font-display italic uppercase tracking-[0.08em] text-[#9AA3B2]">
                      <th className="py-3 px-4 text-left w-14">Pos</th>
                      <th className="py-3 px-4 text-left">Constructor</th>
                      <th className="py-3 px-4 text-left">Type</th>
                      <th className="py-3 px-4 text-right w-24">Drivers</th>
                      <th className="py-3 px-4 text-right w-24">Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6">
                    {D2_TEAMS.map((team, idx) => {
                      const count = D2_DRIVERS.filter((d) => d.teamId === team.id).length;
                      return (
                        <tr key={team.id} className="hover:bg-white/[0.02]">
                          <td className="py-3 px-4 font-mono-num text-[#9AA3B2]">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <D2TeamBadge team={team} size="xs" />
                              <span className="font-semibold text-[#F5F7FA]">
                                {team.name}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-[#B6BDC9]">
                            {team.type}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num text-[#9AA3B2]">
                            {count}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-bold text-[#F5F7FA]">
                            0
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
