import { useEffect, useState } from 'react';
import { DRIVERS, TEAMS } from '../data/leagueData';
import { ConstructorStanding, DriverStanding } from '../types/league';
import { PageBanner } from './PageBanner';
import { TeamLogo } from './TeamLogo';

export type TeamsViewTab = 'constructors' | 'drivers' | 'standings';

interface TeamsPageProps {
  driverStandings: DriverStanding[];
  constructorStandings: ConstructorStanding[];
  activeTab: TeamsViewTab;
  onChangeTab: (tab: TeamsViewTab) => void;
  initialTeamFilter?: string | null;
  onClearInitialTeam?: () => void;
}

export function TeamsPage({
  driverStandings,
  constructorStandings,
  activeTab,
  onChangeTab,
  initialTeamFilter,
  onClearInitialTeam,
}: TeamsPageProps) {
  const [teamFilter, setTeamFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | 'main' | 'reserve'>('all');
  const [standingsMode, setStandingsMode] = useState<'drivers' | 'constructors'>(
    'drivers'
  );

  useEffect(() => {
    if (initialTeamFilter) {
      setTeamFilter(initialTeamFilter);
      onClearInitialTeam?.();
    }
  }, [initialTeamFilter, onClearInitialTeam]);

  const driverStatsMap = new Map(driverStandings.map((s) => [s.driver.id, s]));
  const constructorStatsMap = new Map(
    constructorStandings.map((s) => [s.team.id, s])
  );

  const filteredDrivers = DRIVERS.filter((driver) => {
    if (teamFilter !== 'all' && driver.teamId !== teamFilter) return false;
    if (roleFilter === 'main' && driver.role === 'Reserve') return false;
    if (roleFilter === 'reserve' && driver.role !== 'Reserve') return false;
    return true;
  });

  const bannerCopy =
    activeTab === 'standings'
      ? {
          kicker: 'Season 1',
          title: 'Standings',
          subtitle: 'Live Drivers and Constructors championship classifications.',
        }
      : activeTab === 'drivers'
      ? {
          kicker: 'Season 1 Grid',
          title: 'Drivers',
          subtitle: 'All 17 registered main and reserve drivers competing in the Dallara SF23.',
        }
      : {
          kicker: 'Season 1 Entry List',
          title: 'Teams',
          subtitle: 'Six constructors racing in official team liveries across 12 rounds.',
        };

  return (
    <div>
      <PageBanner
        kicker={bannerCopy.kicker}
        title={bannerCopy.title}
        subtitle={bannerCopy.subtitle}
        rightSlot={
          <div className="flex items-center gap-1 p-1 bg-[#0A0B0E]/85 border border-white/12 rounded-sm">
            {(
              [
                { id: 'constructors', label: 'TEAMS' },
                { id: 'drivers', label: 'DRIVERS' },
                { id: 'standings', label: 'STANDINGS' },
              ] as { id: TeamsViewTab; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`px-4 py-2 font-display italic font-bold text-xs tracking-[0.06em] rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === item.id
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
        {/* CONSTRUCTORS */}
        {activeTab === 'constructors' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {TEAMS.map((team) => {
              const roster = DRIVERS.filter((d) => d.teamId === team.id);
              const stats = constructorStatsMap.get(team.id);

              return (
                <div
                  key={team.id}
                  className="border border-white/10 bg-[#12141A] rounded-md overflow-hidden flex flex-col hover:border-white/25 transition-colors"
                >
                  <div className="flex h-2 w-full">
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

                  <div className="p-6 flex flex-col flex-1 justify-between gap-6">
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-4 min-w-0">
                          <TeamLogo team={team} size="lg" />
                          <div className="min-w-0">
                            <h2 className="font-display-italic text-3xl sm:text-4xl uppercase text-[#F5F7FA] leading-none truncate">
                              {team.name}
                            </h2>
                            <p className="text-xs text-[#9AA3B2] mt-2">
                              {team.colorLabels} · {team.engineSpec}
                            </p>
                          </div>
                        </div>
                        <span className="font-display-italic text-2xl font-mono-num text-[#F5F7FA] shrink-0">
                          {stats?.points ?? 0} PTS
                        </span>
                      </div>

                      <p className="text-sm text-[#B6BDC9] mt-4 leading-relaxed">
                        {team.description}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-white/8 space-y-2">
                      <p className="font-display italic font-bold text-[11px] tracking-[0.1em] uppercase text-[#9AA3B2] mb-2">
                        Driver Lineup
                      </p>
                      {roster.map((driver) => {
                        const dStat = driverStatsMap.get(driver.id);
                        return (
                          <div
                            key={driver.id}
                            className="flex items-center justify-between py-2.5 px-3 bg-[#0A0B0E] border border-white/8 rounded-sm"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-mono-num text-xs text-[#9AA3B2] w-6">
                                #{driver.number}
                              </span>
                              <div className="min-w-0">
                                <p className="font-display italic font-bold text-lg uppercase text-[#F5F7FA] leading-none truncate">
                                  {driver.name}
                                </p>
                                <p className="text-[11px] text-[#9AA3B2] mt-0.5">
                                  {driver.role} ·{' '}
                                  <span className="font-mono-num">
                                    ${driver.fantasyPrice.toFixed(1)}M
                                  </span>
                                </p>
                              </div>
                            </div>
                            <span className="font-mono-num text-xs text-[#D1D7E0] shrink-0 pl-3">
                              {dStat?.points ?? 0} PTS
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-4 border-t border-white/8 flex items-center justify-between text-xs text-[#9AA3B2]">
                      <span>
                        Fantasy Value:{' '}
                        <span className="font-mono-num text-[#F5F7FA]">
                          ${team.fantasyPrice.toFixed(1)}M
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setTeamFilter(team.id);
                          onChangeTab('drivers');
                        }}
                        className="font-display italic font-bold uppercase tracking-[0.06em] text-[#F5F7FA] hover:text-[#FF6B00] transition-colors cursor-pointer"
                      >
                        View Drivers
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* DRIVERS */}
        {activeTab === 'drivers' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTeamFilter('all')}
                  className={`px-3 py-1.5 font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm transition-colors cursor-pointer ${
                    teamFilter === 'all'
                      ? 'bg-[#FF6B00] text-white'
                      : 'bg-[#12141A] border border-white/10 text-[#9AA3B2] hover:text-[#F5F7FA]'
                  }`}
                >
                  All Teams
                </button>
                {TEAMS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTeamFilter(t.id)}
                    className={`px-3 py-1.5 font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                      teamFilter === t.id
                        ? 'bg-[#FF6B00] text-white'
                        : 'bg-[#12141A] border border-white/10 text-[#9AA3B2] hover:text-[#F5F7FA]'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full border border-white/25"
                      style={{ backgroundColor: t.primaryColor }}
                      aria-hidden="true"
                    />
                    {t.shortName}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#12141A] border border-white/10 rounded-sm">
                {(
                  [
                    { id: 'all', label: 'ALL SEATS' },
                    { id: 'main', label: 'MAIN' },
                    { id: 'reserve', label: 'RESERVE' },
                  ] as { id: 'all' | 'main' | 'reserve'; label: string }[]
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRoleFilter(r.id)}
                    className={`px-3 py-1.5 font-display italic font-bold text-xs tracking-[0.06em] rounded-sm transition-colors cursor-pointer ${
                      roleFilter === r.id
                        ? 'bg-[#1E222D] text-[#F5F7FA]'
                        : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDrivers.map((driver) => {
                const team = TEAMS.find((t) => t.id === driver.teamId)!;
                const stats = driverStatsMap.get(driver.id);

                return (
                  <div
                    key={driver.id}
                    className="border border-white/10 bg-[#12141A] rounded-md overflow-hidden flex flex-col hover:border-white/25 transition-colors"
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
                    <div className="p-5 flex flex-col flex-1 justify-between gap-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <TeamLogo team={team} size="sm" />
                          <div className="min-w-0">
                            <p className="text-xs text-[#9AA3B2] mb-0.5 truncate">
                              {team.name} · {driver.role}
                            </p>
                            <h3 className="font-display-italic text-3xl uppercase text-[#F5F7FA] leading-none truncate">
                              {driver.name}
                            </h3>
                          </div>
                        </div>
                        <span className="font-display-italic text-4xl font-mono-num text-white/20 leading-none shrink-0">
                          {driver.number}
                        </span>
                      </div>

                      <div className="pt-4 border-t border-white/8 grid grid-cols-3 gap-3 text-xs">
                        <div>
                          <p className="text-[#9AA3B2]">Points</p>
                          <p className="font-mono-num text-base font-semibold text-[#F5F7FA] mt-0.5">
                            {stats?.points ?? 0}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#9AA3B2]">Podiums</p>
                          <p className="font-mono-num text-base font-semibold text-[#F5F7FA] mt-0.5">
                            {stats?.podiums ?? 0}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#9AA3B2]">Fantasy</p>
                          <p className="font-mono-num text-base font-semibold text-[#F5F7FA] mt-0.5">
                            ${driver.fantasyPrice.toFixed(1)}M
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STANDINGS */}
        {activeTab === 'standings' && (
          <div className="space-y-6">
            <div className="flex items-center gap-1 p-1 bg-[#12141A] border border-white/10 rounded-sm w-fit">
              <button
                type="button"
                onClick={() => setStandingsMode('drivers')}
                className={`px-4 py-2 font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm transition-colors cursor-pointer ${
                  standingsMode === 'drivers'
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                }`}
              >
                Drivers Championship
              </button>
              <button
                type="button"
                onClick={() => setStandingsMode('constructors')}
                className={`px-4 py-2 font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm transition-colors cursor-pointer ${
                  standingsMode === 'constructors'
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                }`}
              >
                Constructors Championship
              </button>
            </div>

            <div className="border border-white/10 bg-[#12141A] rounded-md overflow-x-auto">
              {standingsMode === 'drivers' ? (
                <table className="w-full text-sm text-left min-w-[640px]">
                  <thead className="border-b border-white/10 font-display italic font-bold text-xs tracking-[0.08em] uppercase text-[#9AA3B2]">
                    <tr>
                      <th className="py-3.5 px-5 w-16">Pos</th>
                      <th className="py-3.5 px-4">Driver</th>
                      <th className="py-3.5 px-4">Team</th>
                      <th className="py-3.5 px-4">Role</th>
                      <th className="py-3.5 px-4 text-right">Wins</th>
                      <th className="py-3.5 px-4 text-right">Podiums</th>
                      <th className="py-3.5 px-4 text-right">Poles</th>
                      <th className="py-3.5 px-5 text-right">Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {driverStandings.map((row, idx) => (
                      <tr
                        key={row.driver.id}
                        className="hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-3.5 px-5 font-mono-num text-[#9AA3B2]">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4 font-display italic font-bold text-lg uppercase text-[#F5F7FA]">
                          {row.driver.name}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2 text-[#C7CEDB]">
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-white/20 shrink-0"
                              style={{ backgroundColor: row.team.primaryColor }}
                              aria-hidden="true"
                            />
                            <span>{row.team.name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[#9AA3B2] text-xs">
                          {row.driver.role}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-[#D1D7E0]">
                          {row.wins}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-[#D1D7E0]">
                          {row.podiums}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-[#D1D7E0]">
                          {row.poles}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono-num font-semibold text-[#F5F7FA]">
                          {row.points}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-sm text-left min-w-[600px]">
                  <thead className="border-b border-white/10 font-display italic font-bold text-xs tracking-[0.08em] uppercase text-[#9AA3B2]">
                    <tr>
                      <th className="py-3.5 px-5 w-16">Pos</th>
                      <th className="py-3.5 px-4">Constructor</th>
                      <th className="py-3.5 px-4">Colours</th>
                      <th className="py-3.5 px-4 text-right">Wins</th>
                      <th className="py-3.5 px-4 text-right">Podiums</th>
                      <th className="py-3.5 px-4 text-right">Poles</th>
                      <th className="py-3.5 px-5 text-right">Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {constructorStandings.map((row, idx) => (
                      <tr
                        key={row.team.id}
                        className="hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-3.5 px-5 font-mono-num text-[#9AA3B2]">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3 font-display italic font-bold text-lg uppercase text-[#F5F7FA]">
                            <TeamLogo team={row.team} size="xs" />
                            <span>{row.team.name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#9AA3B2]">
                          {row.team.colorLabels}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-[#D1D7E0]">
                          {row.wins}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-[#D1D7E0]">
                          {row.podiums}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-[#D1D7E0]">
                          {row.poles}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono-num font-semibold text-[#F5F7FA]">
                          {row.points}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
