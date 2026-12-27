import { Pencil, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CALENDAR, DRIVERS, TEAMS } from '../data/leagueData';
import { RoundRef } from '../lib/scoring';
import {
  ConstructorStanding,
  DotdVote,
  Driver,
  DriverStanding,
  RaceResult,
  SeasonArchive,
  Team,
  TierMode,
} from '../types/league';
import { HeadToHeadSection, SeasonArchiveSection } from './HeadToHeadArchiveSection';
import { PageBanner } from './PageBanner';
import { RewardsSection } from './RewardsSection';
import { TeamLogo } from './TeamLogo';

export type TeamsViewTab =
  | 'constructors'
  | 'drivers'
  | 'standings'
  | 'rewards'
  | 'h2h'
  | 'archive';

interface TeamsPageProps {
  teams?: Team[];
  drivers?: Driver[];
  isAdmin?: boolean;
  onOpenTeamEditor?: (target?: { section: 'teams' | 'drivers'; id: string }) => void;
  driverStandings: DriverStanding[];
  constructorStandings: ConstructorStanding[];
  activeTab: TeamsViewTab;
  onChangeTab: (tab: TeamsViewTab) => void;
  initialTeamFilter?: string | null;
  onClearInitialTeam?: () => void;
  initialH2HDriverId?: string | null;
  results?: RaceResult[];
  dotdVotes?: DotdVote[];
  rounds?: RoundRef[];
  archives?: SeasonArchive[];
  roundsCompleted?: number;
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
  isFollowing: (driverId: string) => boolean;
  onToggleFollow: (driverId: string) => void;
}

export function TeamsPage({
  teams = TEAMS,
  drivers = DRIVERS,
  isAdmin = false,
  onOpenTeamEditor,
  driverStandings,
  constructorStandings,
  activeTab,
  onChangeTab,
  initialTeamFilter,
  onClearInitialTeam,
  initialH2HDriverId,
  results = [],
  dotdVotes = [],
  rounds = CALENDAR,
  archives = [],
  roundsCompleted = 0,
  onSaveArchive,
  onDeleteArchive,
  onOpenDriver,
  onOpenTeam,
  isFollowing,
  onToggleFollow,
}: TeamsPageProps) {
  const [teamFilter, setTeamFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | 'main' | 'reserve' | 'following'>('all');
  const [standingsMode, setStandingsMode] = useState<'drivers' | 'constructors'>(
    'drivers'
  );

  useEffect(() => {
    if (initialTeamFilter) {
      setTeamFilter(initialTeamFilter);
      setRoleFilter('all');
      onClearInitialTeam?.();
    }
  }, [initialTeamFilter, onClearInitialTeam]);

  const driverStatsMap = new Map(driverStandings.map((s) => [s.driver.id, s]));
  const constructorStatsMap = new Map(
    constructorStandings.map((s) => [s.team.id, s])
  );

  const followedD1Count = drivers.filter((d) => isFollowing(d.id)).length;

  const filteredDrivers = drivers.filter((driver) => {
    if (teamFilter !== 'all' && driver.teamId !== teamFilter) return false;
    if (roleFilter === 'main' && driver.role === 'Reserve') return false;
    if (roleFilter === 'reserve' && driver.role !== 'Reserve') return false;
    if (roleFilter === 'following' && !isFollowing(driver.id)) return false;
    return true;
  });

  const bannerCopy =
    activeTab === 'standings'
      ? {
          kicker: 'Season 1',
          title: 'Standings',
          subtitle: 'Live Drivers’ and Constructors’ championship classifications.',
        }
      : activeTab === 'rewards'
      ? {
          kicker: 'Season 1 Awards',
          title: 'Rewards',
          subtitle: 'Official Tractivvity Fastest Lap and Pitlab Driver of the Day winners from every round.',
        }
      : activeTab === 'h2h'
      ? {
          kicker: 'Season 1 Rivalry Telemetry',
          title: 'Head-to-Head',
          subtitle: 'Compare any two DSS1 drivers side by side across finishes, points, poles, and average pace.',
        }
      : activeTab === 'archive'
      ? {
          kicker: 'Hall of Fame',
          title: 'Season Archive',
          subtitle: 'Official final championship tables preserved after every DSS1 season.',
        }
      : activeTab === 'drivers'
      ? {
          kicker: 'Season 1 Grid',
          title: 'Drivers',
          subtitle: `All ${drivers.length} registered main and reserve drivers competing in the Dallara SF23.`,
        }
      : {
          kicker: 'Season 1 Entry List',
          title: 'Teams',
          subtitle: `${teams.length} ${teams.length === 1 ? 'constructor' : 'constructors'} racing in official team liveries across 12 rounds.`,
        };

  return (
    <div>
      <PageBanner
        kicker={bannerCopy.kicker}
        title={bannerCopy.title}
        subtitle={bannerCopy.subtitle}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0A0B0E]/85 border border-white/12 rounded-sm">
              {(
                [
                  { id: 'constructors', label: 'Teams' },
                  { id: 'drivers', label: 'Drivers' },
                  { id: 'standings', label: 'Standings' },
                  { id: 'rewards', label: 'Rewards' },
                  { id: 'h2h', label: 'H2H' },
                  { id: 'archive', label: 'Archive' },
                ] as { id: TeamsViewTab; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeTab(item.id)}
                  className={`px-3 py-2 text-xs font-semibold rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === item.id
                      ? 'bg-[#FF6B00] text-white'
                      : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {isAdmin && onOpenTeamEditor && (
              <button
                type="button"
                onClick={() => onOpenTeamEditor()}
                className="px-3.5 py-2.5 bg-[#161820] hover:bg-[#1E222D] border border-[#FF6B00]/60 text-[#F5F7FA] font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
              >
                <Pencil className="w-3.5 h-3.5 text-[#FF6B00]" />
                Edit Teams
              </button>
            )}
          </div>
        }
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* CONSTRUCTORS */}
        {activeTab === 'constructors' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {teams.map((team) => {
              const roster = drivers.filter((d) => d.teamId === team.id);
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
                            {onOpenTeam ? (
                              <button
                                type="button"
                                onClick={() => onOpenTeam(team.id)}
                                className="font-display-italic text-3xl sm:text-4xl uppercase text-[#F5F7FA] hover:text-[#FF6B00] transition-colors leading-none truncate block text-left cursor-pointer"
                              >
                                {team.name}
                              </button>
                            ) : (
                              <h2 className="font-display-italic text-3xl sm:text-4xl uppercase text-[#F5F7FA] leading-none truncate">
                                {team.name}
                              </h2>
                            )}
                            <p className="text-xs text-[#9AA3B2] mt-2">
                              {team.colorLabels} · {team.engineSpec}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <span className="font-display-italic text-2xl font-mono-num text-[#F5F7FA]">
                            {stats?.points ?? 0} PTS
                          </span>
                          {isAdmin && onOpenTeamEditor && (
                            <button
                              type="button"
                              onClick={() => onOpenTeamEditor({ section: 'teams', id: team.id })}
                              aria-label={`Edit ${team.name}`}
                              className="px-2.5 py-1 bg-[#0A0B0E] hover:bg-[#1A1E27] border border-white/15 hover:border-[#FF6B00]/60 text-[11px] font-semibold text-[#D1D7E0] hover:text-white rounded-sm inline-flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <Pencil className="w-3 h-3 text-[#FF6B00]" />
                              Edit
                            </button>
                          )}
                        </div>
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
                                {onOpenDriver ? (
                                  <button
                                    type="button"
                                    onClick={() => onOpenDriver(driver.id)}
                                    className="font-display italic font-bold text-lg uppercase text-[#F5F7FA] hover:text-[#FF6B00] transition-colors leading-none truncate block text-left cursor-pointer"
                                  >
                                    {driver.name}
                                  </button>
                                ) : (
                                  <p className="font-display italic font-bold text-lg uppercase text-[#F5F7FA] leading-none truncate">
                                    {driver.name}
                                  </p>
                                )}
                                <p className="text-[11px] text-[#9AA3B2] mt-0.5">
                                  {driver.role} ·{' '}
                                  <span className="font-mono-num">
                                    ${driver.fantasyPrice.toFixed(1)}M
                                  </span>
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 pl-3">
                              <span className="font-mono-num text-xs text-[#D1D7E0]">
                                {dStat?.points ?? 0} PTS
                              </span>
                              {isAdmin && onOpenTeamEditor && (
                                <button
                                  type="button"
                                  onClick={() => onOpenTeamEditor({ section: 'drivers', id: driver.id })}
                                  aria-label={`Edit ${driver.name}`}
                                  className="px-2 py-1 bg-[#12141A] hover:bg-[#1E222D] border border-white/12 hover:border-[#FF6B00]/60 text-[11px] font-semibold text-[#D1D7E0] hover:text-white rounded-sm inline-flex items-center gap-1 cursor-pointer transition-colors"
                                >
                                  <Pencil className="w-3 h-3 text-[#FF6B00]" />
                                  Edit
                                </button>
                              )}
                            </div>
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
                      <div className="flex items-center gap-4">
                        {onOpenTeam && (
                          <button
                            type="button"
                            onClick={() => onOpenTeam(team.id)}
                            className="font-display italic font-bold uppercase tracking-[0.06em] text-[#9AA3B2] hover:text-[#FF6B00] transition-colors cursor-pointer"
                          >
                            Career Card
                          </button>
                        )}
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
                {teams.map((t) => (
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

              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#12141A] border border-white/10 rounded-sm">
                {(
                  [
                    { id: 'all', label: 'ALL SEATS' },
                    { id: 'main', label: 'MAIN' },
                    { id: 'reserve', label: 'RESERVE' },
                    { id: 'following', label: `FOLLOWING (${followedD1Count})` },
                  ] as { id: 'all' | 'main' | 'reserve' | 'following'; label: string }[]
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRoleFilter(r.id)}
                    className={`px-3 py-1.5 font-display italic font-bold text-xs tracking-[0.06em] rounded-sm transition-colors cursor-pointer inline-flex items-center gap-1 ${
                      roleFilter === r.id
                        ? 'bg-[#1E222D] text-[#F5F7FA]'
                        : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                    }`}
                  >
                    {r.id === 'following' && (
                      <Star
                        className={`w-3 h-3 ${
                          followedD1Count > 0 ? 'text-[#FF6B00] fill-[#FF6B00]' : ''
                        }`}
                      />
                    )}
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredDrivers.length === 0 ? (
              <div className="border border-dashed border-white/12 bg-[#12141A] rounded-md p-10 text-center space-y-2">
                <Star className="w-7 h-7 text-[#6B7485] mx-auto" />
                <p className="font-display-italic text-xl uppercase text-[#F5F7FA]">
                  {roleFilter === 'following' && followedD1Count === 0
                    ? 'No Followed Drivers Yet'
                    : 'No Drivers Match Filter'}
                </p>
                <p className="text-xs text-[#9AA3B2]">
                  {roleFilter === 'following' && followedD1Count === 0
                    ? 'Tap the Follow button on any driver card to pin them here and on your home dashboard.'
                    : 'Try clearing your team or role filter.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredDrivers.map((driver) => {
                  const team = teams.find((t) => t.id === driver.teamId);
                  if (!team) return null;
                  const stats = driverStatsMap.get(driver.id);
                  const followed = isFollowing(driver.id);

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
                              {onOpenDriver ? (
                                <button
                                  type="button"
                                  onClick={() => onOpenDriver(driver.id)}
                                  className="font-display-italic text-3xl uppercase text-[#F5F7FA] hover:text-[#FF6B00] transition-colors leading-none truncate block text-left cursor-pointer"
                                >
                                  {driver.name}
                                </button>
                              ) : (
                                <h3 className="font-display-italic text-3xl uppercase text-[#F5F7FA] leading-none truncate">
                                  {driver.name}
                                </h3>
                              )}
                            </div>
                          </div>
                          <span className="font-display-italic text-4xl font-mono-num text-white/20 leading-none shrink-0">
                            {driver.number}
                          </span>
                        </div>

                        <div className="pt-4 border-t border-white/8 flex items-end justify-between gap-3">
                          <div className="grid grid-cols-3 gap-4 text-xs flex-1">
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
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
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
                Drivers’ Championship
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
                Constructors’ Championship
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
                    {driverStandings.map((row, idx) => {
                      const followed = isFollowing(row.driver.id);
                      return (
                        <tr
                          key={row.driver.id}
                          className="hover:bg-white/[0.02] transition-colors"
                        >
                          <td className="py-3.5 px-5 font-mono-num text-[#9AA3B2]">
                            {idx + 1}
                          </td>
                          <td className="py-3.5 px-4 font-display italic font-bold text-lg uppercase text-[#F5F7FA]">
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
                                  className="hover:text-[#FF6B00] transition-colors uppercase cursor-pointer text-left"
                                >
                                  {row.driver.name}
                                </button>
                              ) : (
                                <span>{row.driver.name}</span>
                              )}
                            </div>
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
                      );
                    })}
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
                            {onOpenTeam ? (
                              <button
                                type="button"
                                onClick={() => onOpenTeam(row.team.id)}
                                className="hover:text-[#FF6B00] transition-colors uppercase cursor-pointer text-left"
                              >
                                {row.team.name}
                              </button>
                            ) : (
                              <span>{row.team.name}</span>
                            )}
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

        {/* REWARDS */}
        {activeTab === 'rewards' && (
          <RewardsSection
            tier="d1"
            rounds={CALENDAR}
            drivers={drivers.map((d) => {
              const t = teams.find((tm) => tm.id === d.teamId);
              return {
                id: d.id,
                name: d.name,
                number: d.number,
                teamId: d.teamId,
                teamName: t?.name || 'DSS1 Team',
                primaryColor: t?.primaryColor || '#FF6B00',
              };
            })}
            results={results}
            dotdVotes={dotdVotes}
            onOpenDriver={onOpenDriver}
          />
        )}

        {/* HEAD-TO-HEAD */}
        {activeTab === 'h2h' && (
          <HeadToHeadSection
            drivers={drivers.map((d) => {
              const t = teams.find((tm) => tm.id === d.teamId);
              return {
                id: d.id,
                name: d.name,
                number: d.number,
                teamId: d.teamId,
                teamName: t?.name || 'DSS1 Team',
                primaryColor: t?.primaryColor || '#FF6B00',
              };
            })}
            results={results}
            rounds={rounds}
            initialDriverAId={initialH2HDriverId}
            onOpenDriver={onOpenDriver}
          />
        )}

        {/* SEASON ARCHIVE */}
        {activeTab === 'archive' && onSaveArchive && onDeleteArchive && (
          <SeasonArchiveSection
            tier="d1"
            archives={archives}
            roundsCompleted={roundsCompleted}
            driverStandings={driverStandings.map((s) => ({
              driverId: s.driver.id,
              name: s.driver.name,
              teamName: s.team.name,
              points: s.points,
              wins: s.wins,
              podiums: s.podiums,
              poles: s.poles,
            }))}
            constructorStandings={constructorStandings.map((c) => ({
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
    </div>
  );
}
