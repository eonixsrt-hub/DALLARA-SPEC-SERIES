import { Archive, ArrowLeftRight, Trash2, Trophy } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { computeHeadToHead, RoundRef } from '../lib/scoring';
import {
  RaceResult,
  SeasonArchive,
  TierMode,
} from '../types/league';

export interface SimpleDriver {
  id: string;
  name: string;
  number: string;
  teamId: string;
  teamName: string;
  primaryColor: string;
}

export interface ArchiveStandingRow {
  driverId: string;
  name: string;
  teamName: string;
  points: number;
  wins: number;
  podiums: number;
  poles: number;
}

export interface ArchiveConstructorInput {
  teamId: string;
  name: string;
  points: number;
  wins: number;
  podiums: number;
  poles: number;
}

interface HeadToHeadSectionProps {
  drivers: SimpleDriver[];
  results: RaceResult[];
  rounds: RoundRef[];
  initialDriverAId?: string | null;
  onOpenDriver?: (driverId: string) => void;
}

export function HeadToHeadSection({
  drivers,
  results,
  rounds,
  initialDriverAId,
  onOpenDriver,
}: HeadToHeadSectionProps) {
  const [driverAId, setDriverAId] = useState(
    initialDriverAId || drivers[0]?.id || ''
  );
  const [driverBId, setDriverBId] = useState(
    drivers.find((d) => d.id !== (initialDriverAId || drivers[0]?.id))?.id ||
      drivers[1]?.id ||
      ''
  );

  const lastInitialRef = useRef<string | null | undefined>(initialDriverAId);

  useEffect(() => {
    if (
      initialDriverAId &&
      initialDriverAId !== lastInitialRef.current &&
      drivers.some((d) => d.id === initialDriverAId)
    ) {
      lastInitialRef.current = initialDriverAId;
      setDriverAId(initialDriverAId);
      setDriverBId((prevB) => {
        if (prevB !== initialDriverAId) return prevB;
        return drivers.find((d) => d.id !== initialDriverAId)?.id || prevB;
      });
    }
  }, [initialDriverAId, drivers]);

  const driverA = drivers.find((d) => d.id === driverAId) || drivers[0];
  const driverB =
    drivers.find((d) => d.id === driverBId && d.id !== driverA?.id) ||
    drivers.find((d) => d.id !== driverA?.id) ||
    drivers[1];

  const comparison = useMemo(() => {
    if (!driverA || !driverB) return null;
    return computeHeadToHead(driverA.id, driverB.id, results, rounds);
  }, [driverA, driverB, results, rounds]);

  if (!driverA || !driverB || !comparison) {
    return (
      <div className="border border-dashed border-white/15 bg-[#12141A] rounded-md p-10 text-center text-sm text-[#9AA3B2]">
        Add at least two drivers to compare head-to-head statistics.
      </div>
    );
  }

  const statRows: {
    label: string;
    valA: number;
    valB: number;
    displayA: string;
    displayB: string;
    lowerIsBetter?: boolean;
  }[] = [
    {
      label: 'Points',
      valA: comparison.a.totalPoints,
      valB: comparison.b.totalPoints,
      displayA: String(comparison.a.totalPoints),
      displayB: String(comparison.b.totalPoints),
    },
    {
      label: 'Race Finish Ahead',
      valA: comparison.raceAheadA,
      valB: comparison.raceAheadB,
      displayA: String(comparison.raceAheadA),
      displayB: String(comparison.raceAheadB),
    },
    {
      label: 'Wins',
      valA: comparison.a.wins,
      valB: comparison.b.wins,
      displayA: String(comparison.a.wins),
      displayB: String(comparison.b.wins),
    },
    {
      label: 'Podiums',
      valA: comparison.a.podiums,
      valB: comparison.b.podiums,
      displayA: String(comparison.a.podiums),
      displayB: String(comparison.b.podiums),
    },
    {
      label: 'Poles',
      valA: comparison.a.poles,
      valB: comparison.b.poles,
      displayA: String(comparison.a.poles),
      displayB: String(comparison.b.poles),
    },
    {
      label: 'Fastest Laps',
      valA: comparison.a.fastestLaps,
      valB: comparison.b.fastestLaps,
      displayA: String(comparison.a.fastestLaps),
      displayB: String(comparison.b.fastestLaps),
    },
    {
      label: 'Best Finish',
      valA: comparison.a.bestFinish ?? 99,
      valB: comparison.b.bestFinish ?? 99,
      displayA: comparison.a.bestFinish !== null ? `P${comparison.a.bestFinish}` : '—',
      displayB: comparison.b.bestFinish !== null ? `P${comparison.b.bestFinish}` : '—',
      lowerIsBetter: true,
    },
    {
      label: 'Avg Finish',
      valA: comparison.a.avgFinish ?? 99,
      valB: comparison.b.avgFinish ?? 99,
      displayA: comparison.a.avgFinish !== null ? `P${comparison.a.avgFinish}` : '—',
      displayB: comparison.b.avgFinish !== null ? `P${comparison.b.avgFinish}` : '—',
      lowerIsBetter: true,
    },
  ];

  const colorA =
    driverA.primaryColor.toLowerCase() === '#0a0b0e' ||
    driverA.primaryColor.toLowerCase() === '#000000'
      ? '#FF6B00'
      : driverA.primaryColor;
  const colorB =
    driverB.primaryColor.toLowerCase() === '#0a0b0e' ||
    driverB.primaryColor.toLowerCase() === '#000000'
      ? '#38BDF8'
      : driverB.primaryColor;

  return (
    <div className="space-y-6">
      {/* Driver Picker Bar */}
      <div className="border border-white/10 bg-[#12141A] rounded-sm p-5 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-end">
          <div className="md:col-span-5">
            <label className="block text-xs text-[#9AA3B2] mb-1.5">Driver A</label>
            <select
              value={driverA.id}
              onChange={(e) => {
                const nextId = e.target.value;
                if (nextId === driverB.id) {
                  setDriverBId(driverA.id);
                }
                setDriverAId(nextId);
              }}
              className="w-full px-3.5 py-2.5 bg-[#0A0B0E] border border-white/15 rounded-sm text-sm text-[#F5F7FA]"
            >
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  #{d.number} {d.name} — {d.teamName}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-1 flex items-center justify-center pb-2 text-[#FF6B00]">
            <ArrowLeftRight className="w-5 h-5" />
          </div>
          <div className="md:col-span-5">
            <label className="block text-xs text-[#9AA3B2] mb-1.5">Driver B</label>
            <select
              value={driverB.id}
              onChange={(e) => {
                const nextId = e.target.value;
                if (nextId === driverA.id) {
                  setDriverAId(driverB.id);
                }
                setDriverBId(nextId);
              }}
              className="w-full px-3.5 py-2.5 bg-[#0A0B0E] border border-white/15 rounded-sm text-sm text-[#F5F7FA]"
            >
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  #{d.number} {d.name} — {d.teamName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Name Headers */}
        <div className="grid grid-cols-2 gap-4 mt-6 pt-5 border-t border-white/10">
          <button
            type="button"
            onClick={() => onOpenDriver?.(driverA.id)}
            className="text-left cursor-pointer group"
          >
            <p className="text-xs text-[#9AA3B2]">{driverA.teamName}</p>
            <p className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA] group-hover:text-[#FF6B00] transition-colors truncate">
              {driverA.name}
            </p>
          </button>
          <button
            type="button"
            onClick={() => onOpenDriver?.(driverB.id)}
            className="text-right cursor-pointer group"
          >
            <p className="text-xs text-[#9AA3B2]">{driverB.teamName}</p>
            <p className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA] group-hover:text-[#FF6B00] transition-colors truncate">
              {driverB.name}
            </p>
          </button>
        </div>

        {/* Duel Bars */}
        <div className="divide-y divide-white/8 mt-4">
          {statRows.map((row) => {
            const aLeads = row.lowerIsBetter
              ? row.valA < row.valB
              : row.valA > row.valB;
            const bLeads = row.lowerIsBetter
              ? row.valB < row.valA
              : row.valB > row.valA;
            const sum = !row.lowerIsBetter ? row.valA + row.valB : 0;
            const pctA =
              row.lowerIsBetter
                ? row.valA === row.valB
                  ? 50
                  : aLeads
                    ? 65
                    : 35
                : sum > 0
                  ? Math.round((row.valA / sum) * 100)
                  : 50;

            return (
              <div key={row.label} className="py-3 space-y-1.5">
                <div className="grid grid-cols-3 items-center text-sm">
                  <span
                    className={`font-mono-num font-bold ${
                      aLeads ? 'text-[#F5F7FA]' : 'text-[#9AA3B2]'
                    }`}
                  >
                    {row.displayA}
                  </span>
                  <span className="text-center text-xs text-[#9AA3B2] uppercase tracking-[0.06em]">
                    {row.label}
                  </span>
                  <span
                    className={`text-right font-mono-num font-bold ${
                      bLeads ? 'text-[#F5F7FA]' : 'text-[#9AA3B2]'
                    }`}
                  >
                    {row.displayB}
                  </span>
                </div>
                <div className="h-1.5 w-full flex overflow-hidden rounded-[1px] bg-[#0A0B0E] gap-0.5">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${pctA}%`,
                      backgroundColor: aLeads ? colorA : 'rgba(154,163,178,0.28)',
                    }}
                  />
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${100 - pctA}%`,
                      backgroundColor: bLeads ? colorB : 'rgba(154,163,178,0.28)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Round-by-Round Duel Table */}
      {comparison.rounds.length > 0 && (
        <div className="border border-white/10 bg-[#12141A] rounded-md overflow-x-auto">
          <table className="w-full text-xs sm:text-sm min-w-[520px]">
            <thead className="border-b border-white/10 font-display italic font-bold uppercase tracking-[0.08em] text-[#9AA3B2]">
              <tr>
                <th className="py-3 px-4 text-left">Round</th>
                <th className="py-3 px-4 text-left">Circuit</th>
                <th className="py-3 px-4 text-right">{driverA.name}</th>
                <th className="py-3 px-4 text-right">{driverB.name}</th>
                <th className="py-3 px-4 text-right">Winner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {comparison.rounds.map((r) => (
                <tr key={r.roundId}>
                  <td className="py-2.5 px-4 font-mono-num text-[#9AA3B2]">
                    R{r.roundNumber}
                  </td>
                  <td className="py-2.5 px-4 text-[#F5F7FA]">{r.circuit}</td>
                  <td className="py-2.5 px-4 text-right font-mono-num text-[#D1D7E0]">
                    {r.posA !== null ? `P${r.posA}` : '—'} ({r.ptsA})
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-num text-[#D1D7E0]">
                    {r.posB !== null ? `P${r.posB}` : '—'} ({r.ptsB})
                  </td>
                  <td className="py-2.5 px-4 text-right font-semibold text-[#FF6B00]">
                    {r.winner === 'a'
                      ? driverA.name
                      : r.winner === 'b'
                        ? driverB.name
                        : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

interface SeasonArchiveSectionProps {
  tier: TierMode;
  archives: SeasonArchive[];
  roundsCompleted: number;
  driverStandings: ArchiveStandingRow[];
  constructorStandings: ArchiveConstructorInput[];
  isAdmin: boolean;
  onSaveArchive: (payload: {
    id: string;
    tier: TierMode;
    seasonLabel: string;
    yearLabel: string;
    roundsCompleted: number;
    notes: string;
    topDrivers: ArchiveStandingRow[];
    topConstructors: ArchiveConstructorInput[];
  }) => Promise<void>;
  onDeleteArchive: (archiveId: string) => Promise<void>;
}

export function SeasonArchiveSection({
  tier,
  archives,
  roundsCompleted,
  driverStandings,
  constructorStandings,
  isAdmin,
  onSaveArchive,
  onDeleteArchive,
}: SeasonArchiveSectionProps) {
  const tierArchives = useMemo(
    () =>
      archives
        .filter((a) => a.tier === tier)
        .sort((a, b) => b.yearLabel.localeCompare(a.yearLabel) || b.seasonLabel.localeCompare(a.seasonLabel)),
    [archives, tier]
  );

  const [formOpen, setFormOpen] = useState(false);
  const [seasonLabel, setSeasonLabel] = useState('Season 1');
  const [yearLabel, setYearLabel] = useState(String(new Date().getFullYear()));
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleDeleteArchive = async (archiveId: string) => {
    setFeedback(null);
    setDeletingId(archiveId);
    try {
      await onDeleteArchive(archiveId);
    } catch {
      setFeedback({
        type: 'error',
        text: 'Could not delete the archived season right now. Confirm you are signed in as an editor.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleArchive = async () => {
    setFeedback(null);
    const trimmedSeason = seasonLabel.trim();
    const trimmedYear = yearLabel.trim();
    if (trimmedSeason.length < 2 || trimmedYear.length < 4) {
      setFeedback({
        type: 'error',
        text: 'Enter a valid season name and year.',
      });
      return;
    }
    if (driverStandings.length === 0 || constructorStandings.length === 0) {
      setFeedback({
        type: 'error',
        text: 'No standings available to archive yet.',
      });
      return;
    }

    const slug = `${tier}_${trimmedSeason}_${trimmedYear}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 64);

    setSaving(true);
    try {
      await onSaveArchive({
        id: slug || `${tier}_season_${Date.now()}`,
        tier,
        seasonLabel: trimmedSeason.slice(0, 40),
        yearLabel: trimmedYear.slice(0, 16),
        roundsCompleted,
        notes: notes.trim().slice(0, 400),
        topDrivers: driverStandings.slice(0, 20),
        topConstructors: constructorStandings.slice(0, 15),
      });
      setFormOpen(false);
      setNotes('');
      setFeedback({
        type: 'success',
        text: `${trimmedSeason} (${trimmedYear}) saved to the Hall of Fame.`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Could not archive the season right now. Confirm you are signed in as an editor.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA] inline-flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#FF6B00]" />
            {tier === 'd1' ? 'DSS1' : 'DSS2'} Hall of Fame
          </h3>
          <p className="text-xs text-[#9AA3B2] mt-1">
            Permanent championship snapshots saved at the end of each season.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setFeedback(null);
              setFormOpen((v) => !v);
            }}
            className="px-4 py-2 bg-[#FF6B00] hover:bg-[#E05E00] text-white font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Archive className="w-3.5 h-3.5" />
            {formOpen ? 'Close Form' : 'Archive Current Season'}
          </button>
        )}
      </div>

      {feedback && (
        <p
          className={`text-xs ${
            feedback.type === 'success' ? 'text-[#34A853]' : 'text-[#FF6B00]'
          }`}
        >
          {feedback.text}
        </p>
      )}

      {formOpen && isAdmin && (
        <div className="border border-white/15 bg-[#12141A] rounded-md p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#9AA3B2] mb-1">Season Label</label>
              <input
                type="text"
                maxLength={40}
                value={seasonLabel}
                onChange={(e) => setSeasonLabel(e.target.value)}
                placeholder="Season 1"
                className="w-full px-3 py-2 bg-[#0A0B0E] border border-white/15 rounded-sm text-sm text-[#F5F7FA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9AA3B2] mb-1">Year</label>
              <input
                type="text"
                maxLength={16}
                value={yearLabel}
                onChange={(e) => setYearLabel(e.target.value)}
                placeholder="2026"
                className="w-full px-3 py-2 bg-[#0A0B0E] border border-white/15 rounded-sm text-sm text-[#F5F7FA]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#9AA3B2] mb-1">
              Season Summary Notes (optional)
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Title battle highlights, finale drama, or records set…"
              className="w-full px-3 py-2 bg-[#0A0B0E] border border-white/15 rounded-sm text-sm text-[#F5F7FA]"
            />
          </div>
          <p className="text-xs text-[#9AA3B2]">
            Current snapshot leader: <strong className="text-[#F5F7FA]">{driverStandings[0]?.name || '—'}</strong> ({driverStandings[0]?.points ?? 0} pts) ·{' '}
            <strong className="text-[#F5F7FA]">{constructorStandings[0]?.name || '—'}</strong> ({constructorStandings[0]?.points ?? 0} pts) across {roundsCompleted} classified {roundsCompleted === 1 ? 'round' : 'rounds'}.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-xs text-[#9AA3B2] hover:text-[#F5F7FA] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleArchive}
              className="px-5 py-2 bg-[#FF6B00] hover:bg-[#E05E00] disabled:opacity-60 text-white font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm cursor-pointer"
            >
              {saving ? 'Archiving…' : 'Save Snapshot'}
            </button>
          </div>
        </div>
      )}

      {tierArchives.length === 0 ? (
        <div className="border border-dashed border-white/15 bg-[#12141A] rounded-md p-10 text-center space-y-2">
          <Trophy className="w-7 h-7 text-[#6B7485] mx-auto" />
          <p className="font-display-italic text-xl uppercase text-[#F5F7FA]">
            Season 1 In Progress
          </p>
          <p className="text-xs text-[#9AA3B2] max-w-md mx-auto">
            {isAdmin
              ? 'Once the finale wraps up, click Archive Current Season to lock the champions and final table into the Hall of Fame.'
              : 'Completed seasons and champions will be archived here once each championship concludes.'}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {tierArchives.map((arch) => (
            <div
              key={arch.id}
              className="border border-white/10 bg-[#12141A] rounded-md overflow-hidden"
            >
              <div className="px-5 sm:px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#FF6B00] font-semibold uppercase tracking-[0.08em]">
                    {arch.yearLabel} · {arch.roundsCompleted} {arch.roundsCompleted === 1 ? 'Round' : 'Rounds'}
                  </p>
                  <h4 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA]">
                    {arch.seasonLabel}
                  </h4>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    disabled={deletingId === arch.id}
                    onClick={() => handleDeleteArchive(arch.id)}
                    aria-label={`Delete ${arch.seasonLabel} archive`}
                    className="p-2 text-[#9AA3B2] hover:text-[#FF6B00] disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="border border-white/10 bg-[#0A0B0E] rounded-sm p-4">
                    <p className="text-xs text-[#9AA3B2]">Drivers’ Champion</p>
                    <p className="font-display-italic text-2xl uppercase text-[#F5F7FA] mt-0.5">
                      {arch.championDriverName}
                    </p>
                    <p className="text-xs text-[#D1D7E0] mt-1">
                      {arch.championDriverTeam} ·{' '}
                      <span className="font-mono-num">
                        {arch.championDriverPoints} pts · {arch.championDriverWins}{' '}
                        {arch.championDriverWins === 1 ? 'win' : 'wins'}
                      </span>
                    </p>
                  </div>
                  <div className="border border-white/10 bg-[#0A0B0E] rounded-sm p-4">
                    <p className="text-xs text-[#9AA3B2]">Constructors’ Champion</p>
                    <p className="font-display-italic text-2xl uppercase text-[#F5F7FA] mt-0.5">
                      {arch.championConstructorName}
                    </p>
                    <p className="text-xs text-[#D1D7E0] mt-1 font-mono-num">
                      {arch.championConstructorPoints} pts · {arch.championConstructorWins}{' '}
                      {arch.championConstructorWins === 1 ? 'win' : 'wins'}
                    </p>
                  </div>
                </div>

                {arch.notes && (
                  <p className="text-sm text-[#B6BDC9] leading-relaxed">{arch.notes}</p>
                )}

                {arch.topDrivers.length > 0 && (
                  <div className="border border-white/10 bg-[#0A0B0E] rounded-sm overflow-x-auto">
                    <table className="w-full text-xs min-w-[440px]">
                      <thead className="border-b border-white/10 text-[#9AA3B2]">
                        <tr>
                          <th className="py-2 px-3 text-left w-10">Pos</th>
                          <th className="py-2 px-3 text-left">Driver</th>
                          <th className="py-2 px-3 text-left">Team</th>
                          <th className="py-2 px-3 text-right">Wins</th>
                          <th className="py-2 px-3 text-right">Pts</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/8">
                        {arch.topDrivers.slice(0, 6).map((row, idx) => (
                          <tr key={row.driverId}>
                            <td className="py-2 px-3 font-mono-num text-[#9AA3B2]">
                              {idx + 1}
                            </td>
                            <td className="py-2 px-3 text-[#F5F7FA] font-medium">
                              {row.name}
                            </td>
                            <td className="py-2 px-3 text-[#9AA3B2]">{row.teamName}</td>
                            <td className="py-2 px-3 text-right font-mono-num text-[#D1D7E0]">
                              {row.wins}
                            </td>
                            <td className="py-2 px-3 text-right font-mono-num font-semibold text-[#F5F7FA]">
                              {row.points}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
