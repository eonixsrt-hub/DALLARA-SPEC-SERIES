import { Award, Timer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DotdVote, RaceResult, TierMode } from '../types/league';
import { ScrollReveal } from './MotionText';

export interface RewardsDriverOption {
  id: string;
  name: string;
  number: string;
  teamId: string;
  teamName: string;
  primaryColor: string;
}

export interface RewardsRoundOption {
  id: string;
  roundNumber: number;
  circuit: string;
  country: string;
  dateISO: string;
  dateLabel: string;
}

interface RewardsSectionProps {
  tier: TierMode;
  rounds: RewardsRoundOption[];
  drivers: RewardsDriverOption[];
  results: RaceResult[];
  dotdVotes: DotdVote[];
  onOpenDriver?: (driverId: string) => void;
}

export function RewardsSection({
  tier,
  rounds,
  drivers,
  results,
  dotdVotes,
  onOpenDriver,
}: RewardsSectionProps) {
  const [tractivvityLogoFailed, setTractivvityLogoFailed] = useState(false);
  const [pitlabLogoFailed, setPitlabLogoFailed] = useState(false);
  const todayISO = new Date().toISOString().slice(0, 10);

  const driverMap = useMemo(
    () => new Map(drivers.map((d) => [d.id, d])),
    [drivers]
  );

  const resultsByRound = useMemo(() => {
    const map = new Map<string, RaceResult>();
    for (const r of results) {
      map.set(r.roundId, r);
    }
    return map;
  }, [results]);

  // Tractivvity Fastest Lap rows & season tally
  const fastestLapData = useMemo(() => {
    const counts = new Map<string, number>();
    const rows = rounds.map((round) => {
      const result = resultsByRound.get(round.id);
      const isPublished = Boolean(result?.published);
      const driver =
        isPublished && result?.fastestLapDriverId
          ? driverMap.get(result.fastestLapDriverId)
          : undefined;
      if (driver) {
        counts.set(driver.id, (counts.get(driver.id) || 0) + 1);
      }
      return {
        round,
        driver,
        lapTime: result?.fastestLapTime?.trim() || '',
        isPublished,
        isPast: round.dateISO < todayISO,
      };
    });

    const leaderboard = Array.from(counts.entries())
      .map(([driverId, count]) => ({
        driver: driverMap.get(driverId)!,
        count,
      }))
      .filter((entry) => Boolean(entry.driver))
      .sort(
        (a, b) =>
          b.count - a.count || a.driver.name.localeCompare(b.driver.name)
      );

    return { rows, leaderboard };
  }, [rounds, resultsByRound, driverMap, todayISO]);

  // Pitlab Driver of the Day rows & season tally
  const dotdData = useMemo(() => {
    const votesByRound = new Map<string, DotdVote[]>();
    for (const vote of dotdVotes) {
      if (vote.tier !== tier) continue;
      const list = votesByRound.get(vote.roundId) || [];
      list.push(vote);
      votesByRound.set(vote.roundId, list);
    }

    const awardCounts = new Map<string, number>();
    const rows = rounds.map((round) => {
      const roundVotes = votesByRound.get(round.id) || [];
      const totalVotes = roundVotes.length;
      const counts = new Map<string, number>();
      for (const v of roundVotes) {
        counts.set(v.driverId, (counts.get(v.driverId) || 0) + 1);
      }

      const sorted = Array.from(counts.entries())
        .map(([driverId, count]) => ({
          driver: driverMap.get(driverId),
          count,
        }))
        .filter(
          (entry): entry is { driver: RewardsDriverOption; count: number } =>
            Boolean(entry.driver)
        )
        .sort(
          (a, b) =>
            b.count - a.count || a.driver.name.localeCompare(b.driver.name)
        );

      const topCount = sorted[0]?.count || 0;
      const winners =
        topCount > 0 ? sorted.filter((e) => e.count === topCount) : [];

      for (const w of winners) {
        awardCounts.set(w.driver.id, (awardCounts.get(w.driver.id) || 0) + 1);
      }

      const result = resultsByRound.get(round.id);
      const isPublished = Boolean(result?.published);

      return {
        round,
        winners,
        topCount,
        totalVotes,
        sharePct:
          totalVotes > 0 && topCount > 0
            ? Math.round((topCount / totalVotes) * 100)
            : 0,
        isPublished,
        isPast: round.dateISO < todayISO,
      };
    });

    const leaderboard = Array.from(awardCounts.entries())
      .map(([driverId, count]) => ({
        driver: driverMap.get(driverId)!,
        count,
      }))
      .filter((entry) => Boolean(entry.driver))
      .sort(
        (a, b) =>
          b.count - a.count || a.driver.name.localeCompare(b.driver.name)
      );

    return { rows, leaderboard };
  }, [rounds, dotdVotes, tier, driverMap, resultsByRound, todayISO]);

  const flLeader = fastestLapData.leaderboard[0];
  const dotdLeader = dotdData.leaderboard[0];

  const renderDriverLink = (
    driver: RewardsDriverOption,
    hoverClass = 'group-hover/drv:text-[#FF6B00] focus-visible:ring-[#FF6B00]'
  ) => {
    const [textHover, ringFocus] = hoverClass.split(' ');
    const content = (
      <span className="inline-flex items-center gap-2.5 min-w-0">
        <span
          className="w-[3px] h-4 rounded-[1px] shrink-0"
          style={{ backgroundColor: driver.primaryColor }}
          aria-hidden="true"
        />
        <span className="truncate">
          <span
            className={`font-display font-bold text-lg text-[#F5F7FA] ${textHover} transition-colors leading-none`}
          >
            {driver.name}
          </span>
          <span className="block text-[11px] text-[#9AA3B2] truncate mt-0.5">
            {driver.teamName}
          </span>
        </span>
      </span>
    );

    if (onOpenDriver) {
      return (
        <button
          type="button"
          onClick={() => onOpenDriver(driver.id)}
          className={`group/drv text-left min-w-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${ringFocus} rounded-sm`}
        >
          {content}
        </button>
      );
    }

    return <div className="min-w-0">{content}</div>;
  };

  return (
    <div className="space-y-10">
      {/* Quick Overview Strip */}
      <ScrollReveal>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-white/10 border-t-2 border-t-[#0077A8] bg-[#12141A] rounded-sm p-5 sm:p-6 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#0077A8]">
                Tractivvity Fastest Lap leader
              </p>
              {flLeader ? (
                <>
                  <p className="font-display font-bold text-3xl text-[#F5F7FA] leading-tight mt-1 truncate">
                    {flLeader.driver.name}
                  </p>
                  <p className="text-xs text-[#9AA3B2] mt-1 font-mono-num">
                    {flLeader.count}{' '}
                    {flLeader.count === 1 ? 'fastest lap' : 'fastest laps'} so
                    far
                  </p>
                </>
              ) : (
                <>
                  <p className="font-display font-bold text-2xl text-[#F5F7FA] leading-tight mt-1">
                    No winner yet
                  </p>
                  <p className="text-xs text-[#9AA3B2] mt-1">
                    Updates when race results are published
                  </p>
                </>
              )}
            </div>
            <div className="w-11 h-11 rounded-sm border border-[#0077A8]/40 bg-[#0077A8]/12 text-[#38A3D1] flex items-center justify-center shrink-0">
              <Timer className="w-5 h-5" />
            </div>
          </div>

          <div className="border border-white/10 border-t-2 border-t-[#2563EB] bg-[#12141A] rounded-sm p-5 sm:p-6 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#3B82F6]">
                Pitlab Driver of the Day leader
              </p>
              {dotdLeader ? (
                <>
                  <p className="font-display font-bold text-3xl text-[#F5F7FA] leading-tight mt-1 truncate">
                    {dotdLeader.driver.name}
                  </p>
                  <p className="text-xs text-[#9AA3B2] mt-1 font-mono-num">
                    {dotdLeader.count}{' '}
                    {dotdLeader.count === 1 ? 'award' : 'awards'} so far
                  </p>
                </>
              ) : (
                <>
                  <p className="font-display font-bold text-2xl text-[#F5F7FA] leading-tight mt-1">
                    No votes yet
                  </p>
                  <p className="text-xs text-[#9AA3B2] mt-1">
                    Decided by paddock Driver of the Day voting
                  </p>
                </>
              )}
            </div>
            <div className="w-11 h-11 rounded-sm border border-[#2563EB]/45 bg-[#2563EB]/15 text-[#3B82F6] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* TRACTIVVITY FASTEST LAP REWARDS */}
      <ScrollReveal>
        <section
          aria-labelledby="tractivvity-rewards-heading"
          className="border border-white/10 border-t-2 border-t-[#0077A8] bg-[#12141A] rounded-sm overflow-hidden"
        >
          <div className="p-5 sm:p-6 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs font-semibold text-[#38A3D1]">
                Official Fastest Lap Award
              </p>
              <h2
                id="tractivvity-rewards-heading"
                className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F7FA] leading-none"
              >
                Tractivvity Fastest Lap Rewards
              </h2>
              <p className="text-sm text-[#9AA3B2] leading-relaxed">
                Awarded to the driver who sets the quickest race lap in each
                round.
              </p>
            </div>

            {!tractivvityLogoFailed ? (
              <div className="bg-[#EEF1F5] border border-black/10 rounded-sm px-4 py-2.5 shrink-0 self-start sm:self-center">
                <img
                  src="/assets/aistudio/13-8295_9d5c55ca.png"
                  alt="Tractivvity — Find Your Win"
                  onError={() => setTractivvityLogoFailed(true)}
                  className="h-12 sm:h-14 w-auto object-contain block"
                />
              </div>
            ) : (
              <div className="bg-[#EEF1F5] border border-black/10 rounded-sm px-5 py-3 shrink-0 self-start sm:self-center text-center">
                <p className="font-display font-extrabold text-2xl tracking-[0.06em] text-[#0A0B0E] leading-none">
                  TRACTI<span className="text-[#0077A8]">VV</span>ITY
                </p>
                <p className="text-[9px] tracking-[0.28em] text-[#B8860B] mt-1 font-semibold">
                  FIND YOUR WIN
                </p>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[11px] font-medium text-[#9AA3B2]">
                  <th className="py-3 pl-5 pr-3 w-16">Round</th>
                  <th className="py-3 px-3">Circuit</th>
                  <th className="py-3 px-3">Fastest lap driver</th>
                  <th className="py-3 pl-3 pr-5 text-right">Lap time / status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 text-sm">
                {fastestLapData.rows.map(
                  ({ round, driver, lapTime, isPublished, isPast }) => (
                    <tr
                      key={round.id}
                      className="hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-3 font-mono-num text-xs font-semibold text-[#38A3D1] align-middle whitespace-nowrap">
                        R{round.roundNumber}
                      </td>
                      <td className="py-3.5 px-3 align-middle min-w-[160px]">
                        <p className="font-medium text-[#F5F7FA] leading-tight">
                          {round.circuit}
                        </p>
                        <p className="text-[11px] text-[#9AA3B2] mt-0.5 font-mono-num">
                          {round.country} · {round.dateLabel}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 align-middle min-w-[180px]">
                        {driver ? (
                          renderDriverLink(
                            driver,
                            'group-hover/drv:text-[#38A3D1] focus-visible:ring-[#38A3D1]'
                          )
                        ) : (
                          <span className="text-xs text-[#6B7485]">
                            {isPublished
                              ? 'Not recorded'
                              : isPast
                                ? 'Results pending'
                                : 'TBC'}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right align-middle whitespace-nowrap font-mono-num text-xs">
                        {driver ? (
                          <span className="text-[#F5F7FA] font-semibold">
                            {lapTime || 'Recorded'}
                          </span>
                        ) : (
                          <span className="text-[#6B7485]">
                            {isPast ? 'Pending' : 'Upcoming'}
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>

          {fastestLapData.leaderboard.length > 0 && (
            <div className="px-5 sm:px-6 py-4 border-t border-white/10 bg-[#0E1015]">
              <p className="text-xs font-medium text-[#9AA3B2] mb-2.5">
                Season tally
              </p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                {fastestLapData.leaderboard.map(({ driver, count }) => (
                  <span
                    key={driver.id}
                    className="inline-flex items-center gap-2 text-[#D1D7E0]"
                  >
                    <span
                      className="w-1 h-3 rounded-[1px]"
                      style={{ backgroundColor: driver.primaryColor }}
                      aria-hidden="true"
                    />
                    <span className="font-semibold text-[#F5F7FA]">
                      {driver.name}
                    </span>
                    <span className="font-mono-num text-[#9AA3B2]">
                      {count}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      </ScrollReveal>

      {/* PITLAB DRIVER OF THE DAY REWARDS */}
      <ScrollReveal>
        <section
          aria-labelledby="pitlab-rewards-heading"
          className="border border-white/10 border-t-2 border-t-[#2563EB] bg-[#12141A] rounded-sm overflow-hidden"
        >
          <div className="p-5 sm:p-6 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs font-semibold text-[#3B82F6]">
                Official Driver of the Day Award
              </p>
              <h2
                id="pitlab-rewards-heading"
                className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F7FA] leading-none"
              >
                Pitlab Driver of the Day Rewards
              </h2>
              <p className="text-sm text-[#9AA3B2] leading-relaxed">
                Awarded to the driver receiving the most community votes in each
                race.
              </p>
            </div>

            <div
              data-keep-dark="true"
              className="border border-[#2563EB]/45 bg-[#000000] rounded-sm px-4 py-2.5 shrink-0 self-start sm:self-center flex items-center gap-3.5"
            >
              {!pitlabLogoFailed && (
                <img
                  src="/assets/aistudio/a4ef081ca_logo_8381e883.png"
                  alt="Pitlab emblem"
                  onError={() => setPitlabLogoFailed(true)}
                  className="h-11 sm:h-12 w-auto object-contain block shrink-0 mix-blend-screen"
                />
              )}
              <div className="leading-none">
                <p className="font-display-italic font-extrabold text-2xl sm:text-3xl tracking-[0.06em] text-white leading-none">
                  PIT<span className="text-[#3B82F6]">LAB</span>
                </p>
                <p className="text-[10px] tracking-[0.18em] text-[#93C5FD] mt-1 font-medium uppercase">
                  Driver of the Day
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[11px] font-medium text-[#9AA3B2]">
                  <th className="py-3 pl-5 pr-3 w-16">Round</th>
                  <th className="py-3 px-3">Circuit</th>
                  <th className="py-3 px-3">Driver of the Day</th>
                  <th className="py-3 pl-3 pr-5 text-right">Votes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 text-sm">
                {dotdData.rows.map(
                  ({
                    round,
                    winners,
                    topCount,
                    totalVotes,
                    sharePct,
                    isPublished,
                    isPast,
                  }) => (
                    <tr
                      key={round.id}
                      className="hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-3 font-mono-num text-xs font-semibold text-[#3B82F6] align-middle whitespace-nowrap">
                        R{round.roundNumber}
                      </td>
                      <td className="py-3.5 px-3 align-middle min-w-[160px]">
                        <p className="font-medium text-[#F5F7FA] leading-tight">
                          {round.circuit}
                        </p>
                        <p className="text-[11px] text-[#9AA3B2] mt-0.5 font-mono-num">
                          {round.country} · {round.dateLabel}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 align-middle min-w-[180px]">
                        {winners.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                            {winners.map((w) => (
                              <div key={w.driver.id}>
                                {renderDriverLink(
                                  w.driver,
                                  'group-hover/drv:text-[#3B82F6] focus-visible:ring-[#3B82F6]'
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-[#6B7485]">
                            {isPublished || isPast
                              ? 'No votes yet'
                              : 'Voting opens on race day'}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right align-middle whitespace-nowrap font-mono-num text-xs">
                        {winners.length > 0 ? (
                          <div>
                            <span className="text-[#F5F7FA] font-semibold">
                              {winners.length > 1
                                ? `Tied (${topCount} ${topCount === 1 ? 'vote' : 'votes'} each)`
                                : `${topCount} / ${totalVotes} ${totalVotes === 1 ? 'vote' : 'votes'}`}
                            </span>
                            {winners.length === 1 && (
                              <span className="block text-[11px] text-[#9AA3B2]">
                                {sharePct}% share
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#6B7485]">—</span>
                        )}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>

          {dotdData.leaderboard.length > 0 && (
            <div className="px-5 sm:px-6 py-4 border-t border-white/10 bg-[#0E1015]">
              <p className="text-xs font-medium text-[#9AA3B2] mb-2.5">
                Season tally
              </p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                {dotdData.leaderboard.map(({ driver, count }) => (
                  <span
                    key={driver.id}
                    className="inline-flex items-center gap-2 text-[#D1D7E0]"
                  >
                    <span
                      className="w-1 h-3 rounded-[1px]"
                      style={{ backgroundColor: driver.primaryColor }}
                      aria-hidden="true"
                    />
                    <span className="font-semibold text-[#F5F7FA]">
                      {driver.name}
                    </span>
                    <span className="font-mono-num text-[#9AA3B2]">
                      {count}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      </ScrollReveal>
    </div>
  );
}
