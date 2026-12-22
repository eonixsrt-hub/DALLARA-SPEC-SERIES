import { ArrowLeftRight, Star, X } from 'lucide-react';
import { useEffect } from 'react';
import {
  DriverCareerSummary,
  DriverPriceQuote,
  TeamCareerSummary,
} from '../lib/scoring';

export interface CareerDriverView {
  id: string;
  name: string;
  number: string;
  role: string;
  teamId: string;
  teamName: string;
  primaryColor: string;
  secondaryColor: string;
  nationality: string;
  chassis: string;
}

export interface CareerTeamView {
  id: string;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  tertiaryColor?: string;
  colorLabels: string;
  engineSpec: string;
  base: string;
  description: string;
  logoUrl?: string;
}

interface CareerCardModalProps {
  mode: 'driver' | 'team' | null;
  driver?: CareerDriverView | null;
  team?: CareerTeamView | null;
  driverCareer?: DriverCareerSummary | null;
  teamCareer?: TeamCareerSummary | null;
  teamRoster?: { id: string; name: string; number: string; role: string; points: number }[];
  priceQuote?: DriverPriceQuote | null;
  isFollowing?: boolean;
  onToggleFollow?: (driverId: string) => void;
  onSelectDriver?: (driverId: string) => void;
  onCompareDriver?: (driverId: string) => void;
  onClose: () => void;
}

function PointsChart({
  series,
  strokeColor,
}: {
  series: { label: string; value: number }[];
  strokeColor: string;
}) {
  if (series.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-[#9AA3B2] border border-dashed border-white/10 rounded-sm">
        Points progression appears once Race Direction publishes round results.
      </div>
    );
  }

  const width = 520;
  const height = 150;
  const padX = 28;
  const padY = 18;
  const maxVal = Math.max(10, ...series.map((s) => s.value));
  const stepX =
    series.length > 1 ? (width - padX * 2) / (series.length - 1) : 0;

  const pts = series.map((s, idx) => {
    const x = series.length > 1 ? padX + idx * stepX : width / 2;
    const y = height - padY - (s.value / maxVal) * (height - padY * 2);
    return { x, y, ...s };
  });

  const linePath = pts
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    pts.length > 1
      ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`
      : '';

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-36 sm:h-40"
      role="img"
      aria-label="Championship points progression chart"
    >
      <line
        x1={padX}
        y1={height - padY}
        x2={width - padX}
        y2={height - padY}
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="1"
      />
      <line
        x1={padX}
        y1={padY}
        x2={width - padX}
        y2={padY}
        stroke="rgba(255,255,255,0.08)"
        strokeDasharray="4 4"
        strokeWidth="1"
      />
      {areaPath && <path d={areaPath} fill={strokeColor} fillOpacity="0.14" />}
      {pts.length > 1 && (
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
      {pts.map((p) => (
        <g key={p.label}>
          <circle cx={p.x} cy={p.y} r="3.5" fill={strokeColor} />
          <text
            x={p.x}
            y={height - 4}
            textAnchor="middle"
            className="fill-[#9AA3B2] text-[10px]"
          >
            {p.label}
          </text>
          <text
            x={p.x}
            y={Math.max(11, p.y - 7)}
            textAnchor="middle"
            className="fill-[#F5F7FA] text-[10px] font-semibold"
          >
            {p.value}
          </text>
        </g>
      ))}
    </svg>
  );
}

function formatDelta(delta: number): { text: string; cls: string } {
  if (delta > 0) return { text: `+$${delta.toFixed(1)}M`, cls: 'text-[#34A853]' };
  if (delta < 0) return { text: `-$${Math.abs(delta).toFixed(1)}M`, cls: 'text-[#FF6B00]' };
  return { text: 'Base price', cls: 'text-[#9AA3B2]' };
}

export function CareerCardModal({
  mode,
  driver,
  team,
  driverCareer,
  teamCareer,
  teamRoster = [],
  priceQuote,
  isFollowing = false,
  onToggleFollow,
  onSelectDriver,
  onCompareDriver,
  onClose,
}: CareerCardModalProps) {
  useEffect(() => {
    if (!mode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, onClose]);

  if (!mode) return null;
  if (mode === 'driver' && (!driver || !driverCareer)) return null;
  if (mode === 'team' && (!team || !teamCareer)) return null;

  const primary =
    mode === 'driver' ? driver!.primaryColor : team!.primaryColor;
  const secondary =
    mode === 'driver' ? driver!.secondaryColor : team!.secondaryColor;
  const chartColor =
    primary.toLowerCase() === '#0a0b0e' || primary.toLowerCase() === '#000000'
      ? '#FF6B00'
      : primary;
  const deltaMeta = priceQuote ? formatDelta(priceQuote.delta) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-2xl bg-[#12141A] border border-white/15 rounded-md overflow-hidden my-auto max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex h-2 w-full shrink-0">
          <span className="flex-1" style={{ backgroundColor: primary }} />
          <span className="flex-1" style={{ backgroundColor: secondary }} />
          {mode === 'team' && team?.tertiaryColor && (
            <span className="flex-1" style={{ backgroundColor: team.tertiaryColor }} />
          )}
        </div>

        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-white/10 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <p className="text-xs text-[#9AA3B2]">
              {mode === 'driver'
                ? `${driver!.teamName} · ${driver!.role} · #${driver!.number}`
                : `${team!.colorLabels} · ${team!.engineSpec}`}
            </p>
            <h2 className="font-display-italic text-3xl sm:text-4xl uppercase text-[#F5F7FA] leading-none mt-1 truncate">
              {mode === 'driver' ? driver!.name : team!.name}
            </h2>
            {mode === 'driver' && (driver!.nationality || driver!.chassis) && (
              <p className="text-xs text-[#9AA3B2] mt-1.5">
                {[driver!.nationality, driver!.chassis].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close career card"
            className="p-2 text-[#9AA3B2] hover:text-[#F5F7FA] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-6 overflow-y-auto">
          {/* Action bar for drivers */}
          {mode === 'driver' && driver && (
            <div className="flex flex-wrap items-center gap-2.5">
              {onToggleFollow && (
                <button
                  type="button"
                  onClick={() => onToggleFollow(driver.id)}
                  className={`px-3.5 py-2 rounded-sm border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isFollowing
                      ? 'bg-[#FF6B00]/15 border-[#FF6B00] text-[#FF6B00]'
                      : 'bg-[#0A0B0E] border-white/15 text-[#D1D7E0] hover:text-[#F5F7FA]'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${isFollowing ? 'fill-[#FF6B00]' : ''}`} />
                  {isFollowing ? 'Following' : 'Follow Driver'}
                </button>
              )}
              {onCompareDriver && (
                <button
                  type="button"
                  onClick={() => {
                    onCompareDriver(driver.id);
                    onClose();
                  }}
                  className="px-3.5 py-2 rounded-sm bg-[#0A0B0E] border border-white/15 text-xs font-semibold text-[#D1D7E0] hover:border-[#FF6B00] hover:text-[#F5F7FA] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-[#FF6B00]" />
                  Compare Head-to-Head
                </button>
              )}
            </div>
          )}

          {mode === 'team' && team?.description && (
            <p className="text-sm text-[#B6BDC9] leading-relaxed">{team.description}</p>
          )}

          {/* Key Stats Grid */}
          {mode === 'driver' && driverCareer ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border border-white/10 bg-[#0A0B0E] rounded-sm p-4">
              {[
                { label: 'Points', value: String(driverCareer.totalPoints) },
                { label: 'Wins', value: String(driverCareer.wins) },
                { label: 'Podiums', value: String(driverCareer.podiums) },
                { label: 'Poles', value: String(driverCareer.poles) },
                { label: 'Fastest Laps', value: String(driverCareer.fastestLaps) },
                { label: 'Races', value: String(driverCareer.races) },
                {
                  label: 'Best Finish',
                  value: driverCareer.bestFinish !== null ? `P${driverCareer.bestFinish}` : '—',
                },
                {
                  label: 'Avg Finish',
                  value: driverCareer.avgFinish !== null ? `P${driverCareer.avgFinish}` : '—',
                },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="text-[11px] text-[#9AA3B2]">{stat.label}</p>
                  <p className="font-mono-num text-xl font-bold text-[#F5F7FA] mt-0.5">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            teamCareer && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 border border-white/10 bg-[#0A0B0E] rounded-sm p-4">
                {[
                  { label: 'Points', value: String(teamCareer.totalPoints) },
                  { label: 'Wins', value: String(teamCareer.wins) },
                  { label: 'Podiums', value: String(teamCareer.podiums) },
                  { label: 'Poles', value: String(teamCareer.poles) },
                  { label: 'Fastest Laps', value: String(teamCareer.fastestLaps) },
                  { label: 'Rounds Raced', value: String(teamCareer.roundsRaced) },
                ].map((stat) => (
                  <div key={stat.label}>
                    <p className="text-[11px] text-[#9AA3B2]">{stat.label}</p>
                    <p className="font-mono-num text-xl font-bold text-[#F5F7FA] mt-0.5">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            )
          )}

          {/* Fantasy Market Value & Form */}
          {priceQuote && deltaMeta && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-y border-white/10 py-3.5 text-sm">
              <div>
                <p className="text-xs text-[#9AA3B2]">Live Fantasy Value</p>
                <p className="font-mono-num text-lg font-bold text-[#F5F7FA] mt-0.5">
                  ${priceQuote.currentPrice.toFixed(1)}M{' '}
                  <span className={`text-xs font-semibold ${deltaMeta.cls}`}>
                    ({deltaMeta.text})
                  </span>
                </p>
              </div>
              {priceQuote.recentForm.length > 0 && (
                <div className="text-right">
                  <p className="text-xs text-[#9AA3B2]">Recent Form</p>
                  <p className="font-mono-num text-sm font-semibold text-[#D1D7E0] mt-0.5">
                    {priceQuote.recentForm.map((p) => (p === null ? 'DNS' : `P${p}`)).join(' · ')}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Points Progression Chart */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#9AA3B2]">
              Points Progression
            </p>
            <PointsChart
              strokeColor={chartColor}
              series={
                mode === 'driver' && driverCareer
                  ? driverCareer.history.map((h) => ({
                      label: h.label,
                      value: h.cumulativePoints,
                    }))
                  : (teamCareer?.history || []).map((h) => ({
                      label: h.label,
                      value: h.cumulativePoints,
                    }))
              }
            />
          </div>

          {/* Team Roster Breakdown */}
          {mode === 'team' && teamRoster.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#9AA3B2]">
                Lineup Contribution
              </p>
              <div className="divide-y divide-white/8 border border-white/10 bg-[#0A0B0E] rounded-sm">
                {teamRoster.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => onSelectDriver?.(member.id)}
                    className="w-full flex items-center justify-between px-4 py-2.5 text-sm hover:bg-white/[0.03] transition-colors cursor-pointer text-left"
                  >
                    <span className="text-[#F5F7FA] font-medium truncate">
                      <span className="font-mono-num text-xs text-[#9AA3B2] mr-2">
                        #{member.number}
                      </span>
                      {member.name}
                      <span className="text-xs text-[#9AA3B2] ml-2">
                        · {member.role}
                      </span>
                    </span>
                    <span className="font-mono-num text-xs font-semibold text-[#D1D7E0] shrink-0">
                      {member.points} PTS
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Round-by-Round Ledger */}
          {mode === 'driver' && driverCareer && driverCareer.history.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#9AA3B2]">
                Round-by-Round Results
              </p>
              <div className="border border-white/10 bg-[#0A0B0E] rounded-sm overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="border-b border-white/10 text-[#9AA3B2]">
                    <tr>
                      <th className="py-2 px-3 text-left">Round</th>
                      <th className="py-2 px-3 text-left">Circuit</th>
                      <th className="py-2 px-3 text-right">Finish</th>
                      <th className="py-2 px-3 text-right">Notes</th>
                      <th className="py-2 px-3 text-right">Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {driverCareer.history.map((h) => (
                      <tr key={h.roundId}>
                        <td className="py-2 px-3 font-mono-num text-[#9AA3B2]">
                          {h.label}
                        </td>
                        <td className="py-2 px-3 text-[#F5F7FA]">{h.circuit}</td>
                        <td className="py-2 px-3 text-right font-mono-num font-semibold text-[#F5F7FA]">
                          {h.finishPos !== null ? `P${h.finishPos}` : '—'}
                        </td>
                        <td className="py-2 px-3 text-right text-[#FF6B00]">
                          {[
                            h.isPole ? 'Pole' : '',
                            h.isFastestLap ? 'FL' : '',
                            h.sprintPos !== null ? `SP P${h.sprintPos}` : '',
                          ]
                            .filter(Boolean)
                            .join(' · ') || '—'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-num font-semibold text-[#F5F7FA]">
                          {h.pointsEarned}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
