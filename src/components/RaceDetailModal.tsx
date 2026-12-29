import { ArrowDown, ArrowUp, CalendarPlus, Download, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DRIVERS, TEAMS } from '../data/leagueData';
import {
  buildCalendarIcs,
  downloadIcsFile,
  getGoogleCalendarUrl,
} from '../lib/calendar';
import { RACE_POINTS, SPRINT_POINTS } from '../lib/scoring';
import { Driver, RaceResult, RaceRound, Team } from '../types/league';

interface RaceDetailModalProps {
  teams?: Team[];
  drivers?: Driver[];
  round: RaceRound | null;
  result?: RaceResult;
  isAdmin: boolean;
  onClose: () => void;
  onSaveResult: (payload: {
    roundId: string;
    roundNumber: number;
    published: boolean;
    poleDriverId: string;
    fastestLapDriverId: string;
    fastestLapTime: string;
    raceOrder: string[];
    sprintOrder: string[];
  }) => Promise<void>;
}

export function RaceDetailModal({
  teams = TEAMS,
  drivers = DRIVERS,
  round,
  result,
  isAdmin,
  onClose,
  onSaveResult,
}: RaceDetailModalProps) {
  const findDriver = (id: string) => drivers.find((d) => d.id === id);
  const findTeam = (id: string) => teams.find((t) => t.id === id);

  const [editing, setEditing] = useState(false);
  const [raceOrder, setRaceOrder] = useState<string[]>([]);
  const [sprintOrder, setSprintOrder] = useState<string[]>([]);
  const [poleDriverId, setPoleDriverId] = useState('');
  const [fastestLapDriverId, setFastestLapDriverId] = useState('');
  const [fastestLapTime, setFastestLapTime] = useState('');
  const [published, setPublished] = useState(true);
  const [addRaceDriver, setAddRaceDriver] = useState(drivers[0]?.id || '');
  const [addSprintDriver, setAddSprintDriver] = useState(drivers[0]?.id || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const prevRoundIdRef = useRef<string | null>(null);

  useEffect(() => {
    const nextRoundId = round?.id ?? null;
    const roundChanged = prevRoundIdRef.current !== nextRoundId;
    prevRoundIdRef.current = nextRoundId;

    if (!roundChanged && editing) return;

    if (roundChanged) {
      setEditing(false);
    }
    setError('');
    const nextRace = result?.raceOrder || [];
    const nextSprint = result?.sprintOrder || [];
    setRaceOrder(nextRace);
    setSprintOrder(nextSprint);
    setPoleDriverId(result?.poleDriverId || '');
    setFastestLapDriverId(result?.fastestLapDriverId || '');
    setFastestLapTime(result?.fastestLapTime || '');
    setPublished(result?.published ?? true);
    setAddRaceDriver(drivers.find((d) => !nextRace.includes(d.id))?.id || '');
    setAddSprintDriver(drivers.find((d) => !nextSprint.includes(d.id))?.id || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round?.id, result]);

  useEffect(() => {
    if (!round) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [round, saving, onClose]);

  if (!round) return null;

  const save = async () => {
    setError('');
    setSaving(true);
    try {
      await onSaveResult({
        roundId: round.id,
        roundNumber: round.roundNumber,
        published,
        poleDriverId: poleDriverId.slice(0, 64),
        fastestLapDriverId: fastestLapDriverId.slice(0, 64),
        fastestLapTime: fastestLapTime.trim().slice(0, 24),
        raceOrder: raceOrder.slice(0, 20),
        sprintOrder: round.isSprintWeekend ? sprintOrder.slice(0, 20) : [],
      });
      setEditing(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('permission') || msg.includes('insufficient')) {
        setError('Permission denied. Confirm you are signed in as the owner or an added editor.');
      } else {
        setError('Failed to save classification. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${round.circuit} race weekend`}
      onClick={() => !saving && onClose()}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#13161D] border border-white/12 rounded-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-white/10 flex items-start justify-between gap-4 sticky top-0 bg-[#13161D] z-10">
          <div>
            <p className="text-xs font-medium text-[#FF6B00] mb-1">
              Round {round.roundNumber} · {round.country}
              {round.isSprintWeekend ? ' · Sprint Weekend' : ''}
              {round.isSeasonFinale ? ' · Season Finale' : ''}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F7FA]">
              {round.circuit}
            </h2>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close race weekend modal"
            className="p-2 text-[#9AA3B2] hover:text-white disabled:opacity-40 rounded-md cursor-pointer disabled:cursor-not-allowed"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-8">
          {/* Circuit Specs & Outline */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center bg-[#0B0D11] border border-white/8 rounded-lg p-5">
            <div className="sm:col-span-5 flex justify-center">
              <svg
                viewBox="0 0 100 80"
                className="w-full max-w-[200px] h-28"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d={round.trackPathSvg}
                  stroke="#FF6B00"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="sm:col-span-7 grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-[#9AA3B2]">Race Date</p>
                <p className="font-mono-num font-semibold text-[#F5F7FA] mt-0.5">
                  {round.dateLabel}
                </p>
              </div>
              {round.isSprintWeekend ? (
                <div>
                  <p className="text-xs text-[#9AA3B2]">Sprint Date</p>
                  <p className="font-mono-num font-semibold text-[#F5F7FA] mt-0.5">
                    {round.sprintDateLabel}
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-xs text-[#9AA3B2]">Race Distance</p>
                  <p className="font-mono-num font-semibold text-[#F5F7FA] mt-0.5">
                    {round.distanceKm} km
                  </p>
                </div>
              )}
              <div>
                <p className="text-xs text-[#9AA3B2]">Circuit Length</p>
                <p className="font-mono-num font-semibold text-[#F5F7FA] mt-0.5">
                  {round.lengthKm} km
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9AA3B2]">Laps / Turns</p>
                <p className="font-mono-num font-semibold text-[#F5F7FA] mt-0.5">
                  {round.laps} laps · {round.turns} turns
                </p>
              </div>
            </div>
          </div>

          {/* Add Round to Calendar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
            <p className="text-xs text-[#9AA3B2]">
              Add Round {round.roundNumber} to your personal calendar · 4:00 PM GMT
            </p>
            <div className="flex items-center gap-2">
              <a
                href={getGoogleCalendarUrl(round)}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-[#1A1E27] hover:bg-[#232936] border border-white/12 rounded-sm text-xs font-semibold text-[#F5F7FA] inline-flex items-center gap-1.5 transition-colors"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-[#FF6B00]" />
                Google Calendar
              </a>
              <button
                type="button"
                onClick={() => {
                  const ics = buildCalendarIcs(
                    [round],
                    `DSS R${round.roundNumber} — ${round.shortName}`,
                  );
                  downloadIcsFile(ics, `dss-round-${round.roundNumber}.ics`);
                }}
                className="px-3 py-1.5 bg-[#0B0D11] hover:bg-[#1A1E27] border border-white/12 rounded-sm text-xs font-semibold text-[#D1D7E0] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Save .ics
              </button>
            </div>
          </div>

          {/* Admin Toggle */}
          {isAdmin && (
            <div className="flex items-center justify-between border-b border-white/8 pb-4">
              <p className="text-xs text-[#9AA3B2]">
                Race Director Controls · Updates live Standings and Fantasy
              </p>
              <button
                type="button"
                onClick={() => {
                  if (editing) {
                    const nextRace = result?.raceOrder || [];
                    const nextSprint = result?.sprintOrder || [];
                    setRaceOrder(nextRace);
                    setSprintOrder(nextSprint);
                    setPoleDriverId(result?.poleDriverId || '');
                    setFastestLapDriverId(result?.fastestLapDriverId || '');
                    setFastestLapTime(result?.fastestLapTime || '');
                    setPublished(result?.published ?? true);
                    setAddRaceDriver(drivers.find((d) => !nextRace.includes(d.id))?.id || '');
                    setAddSprintDriver(drivers.find((d) => !nextSprint.includes(d.id))?.id || '');
                    setError('');
                  }
                  setEditing((v) => !v);
                }}
                className="px-4 py-2 text-xs font-semibold bg-[#1A1E27] border border-white/15 rounded-md text-[#F5F7FA] hover:border-white/30 cursor-pointer"
              >
                {editing ? 'Cancel Editing' : 'Record Official Result'}
              </button>
            </div>
          )}

          {/* Editor Mode */}
          {editing && isAdmin ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[#9AA3B2] mb-1">
                    Pole Position
                  </label>
                  <select
                    value={poleDriverId}
                    onChange={(e) => setPoleDriverId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA]"
                  >
                    <option value="">None</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#9AA3B2] mb-1">
                    Fastest Lap Driver
                  </label>
                  <select
                    value={fastestLapDriverId}
                    onChange={(e) => setFastestLapDriverId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA]"
                  >
                    <option value="">None</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#9AA3B2] mb-1">
                    Fastest Lap Time
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    value={fastestLapTime}
                    onChange={(e) => setFastestLapTime(e.target.value)}
                    placeholder="1:24.812"
                    className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-md text-sm font-mono-num text-[#F5F7FA]"
                  />
                </div>
              </div>

              {/* Feature race order */}
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[#F5F7FA]">
                  Feature Race Finishing Order (P1 → Pn)
                </p>
                <div className="flex gap-2">
                  <select
                    value={addRaceDriver}
                    onChange={(e) => setAddRaceDriver(e.target.value)}
                    disabled={drivers.every((d) => raceOrder.includes(d.id))}
                    className="flex-1 px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA] disabled:opacity-50"
                  >
                    {drivers.filter((d) => !raceOrder.includes(d.id)).map(
                      (d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({findTeam(d.teamId)?.shortName})
                        </option>
                      )
                    )}
                  </select>
                  <button
                    type="button"
                    disabled={!addRaceDriver || raceOrder.includes(addRaceDriver)}
                    onClick={() => {
                      if (addRaceDriver && !raceOrder.includes(addRaceDriver)) {
                        const next = [...raceOrder, addRaceDriver];
                        setRaceOrder(next);
                        const remaining = drivers.find(
                          (d) => !next.includes(d.id)
                        );
                        setAddRaceDriver(remaining?.id || '');
                      }
                    }}
                    className="px-4 py-2 bg-[#1A1E27] border border-white/15 rounded-md text-xs font-semibold text-[#F5F7FA] inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
                <div className="divide-y divide-white/8 border border-white/8 rounded-md">
                  {raceOrder.map((dId, idx) => {
                    const d = findDriver(dId);
                    return (
                      <div
                        key={dId}
                        className="flex items-center justify-between px-3 py-2 text-sm"
                      >
                        <span className="text-[#F5F7FA]">
                          <span className="font-mono-num text-[#9AA3B2] mr-3">
                            P{idx + 1}
                          </span>
                          {d?.name || dId}
                        </span>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            aria-label={`Move ${d?.name || dId} up`}
                            onClick={() => {
                              const next = [...raceOrder];
                              [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                              setRaceOrder(next);
                            }}
                            className="text-[#9AA3B2] hover:text-white p-1 disabled:opacity-25 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === raceOrder.length - 1}
                            aria-label={`Move ${d?.name || dId} down`}
                            onClick={() => {
                              const next = [...raceOrder];
                              [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                              setRaceOrder(next);
                            }}
                            className="text-[#9AA3B2] hover:text-white p-1 disabled:opacity-25 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${d?.name || dId}`}
                            onClick={() => {
                              const next = raceOrder.filter((id) => id !== dId);
                              setRaceOrder(next);
                              if (!addRaceDriver) setAddRaceDriver(dId);
                            }}
                            className="text-[#9AA3B2] hover:text-[#FF6B00] p-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sprint race order if applicable */}
              {round.isSprintWeekend && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[#F5F7FA]">
                    Sprint Race Finishing Order (P1 → Pn)
                  </p>
                  <div className="flex gap-2">
                    <select
                      value={addSprintDriver}
                      onChange={(e) => setAddSprintDriver(e.target.value)}
                      disabled={drivers.every((d) => sprintOrder.includes(d.id))}
                      className="flex-1 px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA] disabled:opacity-50"
                    >
                      {drivers.filter((d) => !sprintOrder.includes(d.id)).map(
                        (d) => (
                          <option key={d.id} value={d.id}>
                            {d.name} ({findTeam(d.teamId)?.shortName})
                          </option>
                        )
                      )}
                    </select>
                    <button
                      type="button"
                      disabled={!addSprintDriver || sprintOrder.includes(addSprintDriver)}
                      onClick={() => {
                        if (addSprintDriver && !sprintOrder.includes(addSprintDriver)) {
                          const next = [...sprintOrder, addSprintDriver];
                          setSprintOrder(next);
                          const remaining = drivers.find(
                            (d) => !next.includes(d.id)
                          );
                          setAddSprintDriver(remaining?.id || '');
                        }
                      }}
                      className="px-4 py-2 bg-[#1A1E27] border border-white/15 rounded-md text-xs font-semibold text-[#F5F7FA] inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                  <div className="divide-y divide-white/8 border border-white/8 rounded-md">
                    {sprintOrder.map((dId, idx) => {
                      const d = findDriver(dId);
                      return (
                        <div
                          key={dId}
                          className="flex items-center justify-between px-3 py-2 text-sm"
                        >
                          <span className="text-[#F5F7FA]">
                            <span className="font-mono-num text-[#9AA3B2] mr-3">
                              P{idx + 1}
                            </span>
                            {d?.name || dId}
                          </span>
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              aria-label={`Move ${d?.name || dId} up`}
                              onClick={() => {
                                const next = [...sprintOrder];
                                [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                setSprintOrder(next);
                              }}
                              className="text-[#9AA3B2] hover:text-white p-1 disabled:opacity-25 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === sprintOrder.length - 1}
                              aria-label={`Move ${d?.name || dId} down`}
                              onClick={() => {
                                const next = [...sprintOrder];
                                [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                                setSprintOrder(next);
                              }}
                              className="text-[#9AA3B2] hover:text-white p-1 disabled:opacity-25 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${d?.name || dId}`}
                              onClick={() => {
                                const next = sprintOrder.filter((id) => id !== dId);
                                setSprintOrder(next);
                                if (!addSprintDriver) setAddSprintDriver(dId);
                              }}
                              className="text-[#9AA3B2] hover:text-[#FF6B00] p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <label className="flex items-center gap-2 text-xs text-[#C7CEDB] cursor-pointer">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="accent-[#FF6B00]"
                />
                Publish official classification to Championship and Fantasy tables
              </label>

              {error && <p className="text-xs text-[#FF6B00]">{error}</p>}

              <button
                type="button"
                disabled={saving}
                onClick={save}
                className="w-full py-3 bg-[#FF6B00] text-white text-sm font-semibold rounded-md hover:bg-[#E05E00] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving…' : 'Save Official Classification'}
              </button>
            </div>
          ) : (
            /* Public Read View */
            <div className="space-y-6">
              {result?.published &&
              (result.raceOrder.length > 0 ||
                result.sprintOrder.length > 0 ||
                (result.qualifyingOrder?.length ?? 0) > 0 ||
                (result.sprintQualifyingOrder?.length ?? 0) > 0) ? (
                <>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="p-4 bg-[#0A0B0E] border border-white/10 rounded-sm">
                      <p className="text-xs text-[#9AA3B2] mb-1">
                        {round.isSprintWeekend && result.raceOrder.length === 0
                          ? 'Sprint Pole'
                          : 'Pole Position'}
                      </p>
                      <p className="font-display italic font-bold text-xl uppercase text-[#F5F7FA]">
                        {findDriver(result.poleDriverId)?.name || '—'}
                      </p>
                    </div>
                    <div className="p-4 bg-[#0A0B0E] border border-white/10 rounded-sm">
                      <p className="text-xs text-[#9AA3B2] mb-1">Fastest Lap</p>
                      <p className="font-display italic font-bold text-xl uppercase text-[#F5F7FA]">
                        {findDriver(result.fastestLapDriverId)?.name || '—'}
                        {result.fastestLapTime ? (
                          <span className="font-mono-num text-xs text-[#9AA3B2] ml-2 not-italic font-normal">
                            {result.fastestLapTime}
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </div>

                  {result.raceOrder.length > 0 && (
                    <div>
                      <h3 className="font-display-italic text-2xl uppercase text-[#F5F7FA] mb-3">
                        Feature Race Classification
                      </h3>
                      <div className="border border-white/10 rounded-sm divide-y divide-white/8">
                        {result.raceOrder.map((dId, idx) => {
                          const d = findDriver(dId);
                          const t = d ? findTeam(d.teamId) : undefined;
                          const pts =
                            idx < RACE_POINTS.length ? RACE_POINTS[idx] : 0;
                          return (
                            <div
                              key={dId}
                              className="flex items-center justify-between px-4 py-2.5 text-sm"
                            >
                              <div className="flex items-center gap-3">
                                <span className="font-mono-num text-xs text-[#9AA3B2] w-6">
                                  P{idx + 1}
                                </span>
                                {t && (
                                  <span
                                    className="w-2.5 h-2.5 rounded-full border border-white/20"
                                    style={{ backgroundColor: t.primaryColor }}
                                  />
                                )}
                                <span className="font-display italic font-bold text-base uppercase text-[#F5F7FA]">
                                  {d?.name || dId}
                                </span>
                                <span className="font-mono-num text-xs text-[#6B7485]">
                                  #{d?.number}
                                </span>
                                <span className="hidden sm:inline text-xs text-[#9AA3B2]">
                                  {t?.name}
                                </span>
                              </div>
                              <span className="font-mono-num text-xs font-semibold text-[#D1D7E0]">
                                {pts} PTS
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {result.qualifyingOrder &&
                    result.qualifyingOrder.length > 0 && (
                      <div>
                        <h3 className="font-display-italic text-2xl uppercase text-[#F5F7FA] mb-3">
                          Qualifying Classification
                        </h3>
                        <div className="border border-white/10 rounded-sm divide-y divide-white/8">
                          {result.qualifyingOrder.map((dId, idx) => {
                            const d = findDriver(dId);
                            const t = d ? findTeam(d.teamId) : undefined;
                            return (
                              <div
                                key={dId}
                                className="flex items-center justify-between px-4 py-2 text-sm"
                              >
                                <div className="flex items-center gap-3">
                                  <span className="font-mono-num text-xs text-[#9AA3B2] w-6">
                                    P{idx + 1}
                                  </span>
                                  {t && (
                                    <span
                                      className="w-2.5 h-2.5 rounded-full border border-white/20"
                                      style={{ backgroundColor: t.primaryColor }}
                                    />
                                  )}
                                  <span className="font-display italic font-bold text-base uppercase text-[#F5F7FA]">
                                    {d?.name || dId}
                                  </span>
                                  <span className="font-mono-num text-xs text-[#6B7485]">
                                    #{d?.number}
                                  </span>
                                </div>
                                <span className="text-xs text-[#9AA3B2]">
                                  {t?.name}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                  {round.isSprintWeekend && result.sprintOrder.length > 0 && (
                    <div>
                      <h3 className="font-display-italic text-2xl uppercase text-[#F5F7FA] mb-3">
                        Sprint Race Classification
                      </h3>
                      <div className="border border-white/10 rounded-sm divide-y divide-white/8">
                        {result.sprintOrder.map((dId, idx) => {
                          const d = findDriver(dId);
                          const t = d ? findTeam(d.teamId) : undefined;
                          const pts =
                            idx < SPRINT_POINTS.length ? SPRINT_POINTS[idx] : 0;
                          return (
                            <div
                              key={dId}
                              className="flex items-center justify-between px-4 py-2.5 text-sm"
                            >
                              <div className="flex items-center gap-3">
                                <span className="font-mono-num text-xs text-[#9AA3B2] w-6">
                                  P{idx + 1}
                                </span>
                                {t && (
                                  <span
                                    className="w-2.5 h-2.5 rounded-full border border-white/20"
                                    style={{ backgroundColor: t.primaryColor }}
                                  />
                                )}
                                <span className="font-display italic font-bold text-base uppercase text-[#F5F7FA]">
                                  {d?.name || dId}
                                </span>
                                <span className="font-mono-num text-xs text-[#6B7485]">
                                  #{d?.number}
                                </span>
                                <span className="hidden sm:inline text-xs text-[#9AA3B2]">
                                  {t?.name}
                                </span>
                              </div>
                              <span className="font-mono-num text-xs font-semibold text-[#D1D7E0]">
                                {pts} PTS
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {round.isSprintWeekend &&
                    result.sprintQualifyingOrder &&
                    result.sprintQualifyingOrder.length > 0 && (
                      <div>
                        <h3 className="font-display-italic text-2xl uppercase text-[#F5F7FA] mb-3">
                          Sprint Qualifying Classification
                        </h3>
                        <div className="border border-white/10 rounded-sm divide-y divide-white/8">
                          {result.sprintQualifyingOrder.map((dId, idx) => {
                            const d = findDriver(dId);
                            const t = d ? findTeam(d.teamId) : undefined;
                            return (
                              <div
                                key={dId}
                                className="flex items-center justify-between px-4 py-2 text-sm"
                              >
                                <div className="flex items-center gap-3">
                                  <span className="font-mono-num text-xs text-[#9AA3B2] w-6">
                                    P{idx + 1}
                                  </span>
                                  {t && (
                                    <span
                                      className="w-2.5 h-2.5 rounded-full border border-white/20"
                                      style={{ backgroundColor: t.primaryColor }}
                                    />
                                  )}
                                  <span className="font-display italic font-bold text-base uppercase text-[#F5F7FA]">
                                    {d?.name || dId}
                                  </span>
                                  <span className="font-mono-num text-xs text-[#6B7485]">
                                    #{d?.number}
                                  </span>
                                </div>
                                <span className="text-xs text-[#9AA3B2]">
                                  {t?.name}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                </>
              ) : (
                <div className="p-8 bg-[#0A0B0E] border border-white/10 rounded-sm text-center">
                  <p className="font-display-italic text-2xl uppercase text-[#F5F7FA] mb-1">
                    Classification Pending
                  </p>
                  <p className="text-sm text-[#9AA3B2]">
                    Official results for {round.circuit} will appear here once published by Race Direction.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
