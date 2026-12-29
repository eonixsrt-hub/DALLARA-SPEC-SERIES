import { ArrowDown, ArrowUp, Plus, Trash2, Trophy, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { D2_DRIVERS, D2_TEAMS, D2Driver, D2Round, D2Team } from '../data/d2Data';
import { RACE_POINTS } from '../lib/scoring';
import { RaceResult } from '../types/league';

interface D2RaceResultModalProps {
  d2Teams?: D2Team[];
  d2Drivers?: D2Driver[];
  round: D2Round | null;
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

export function D2RaceResultModal({
  d2Teams = D2_TEAMS,
  d2Drivers = D2_DRIVERS,
  round,
  result,
  isAdmin,
  onClose,
  onSaveResult,
}: D2RaceResultModalProps) {
  const getD2Driver = (id: string) => d2Drivers.find((d) => d.id === id);
  const getD2TeamById = (id: string) => d2Teams.find((t) => t.id === id);
  const [editing, setEditing] = useState(false);
  const [published, setPublished] = useState(result?.published ?? true);
  const [poleDriverId, setPoleDriverId] = useState(result?.poleDriverId || '');
  const [fastestLapDriverId, setFastestLapDriverId] = useState(
    result?.fastestLapDriverId || ''
  );
  const [fastestLapTime, setFastestLapTime] = useState(
    result?.fastestLapTime || ''
  );
  const [raceOrder, setRaceOrder] = useState<string[]>(result?.raceOrder || []);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const prevRoundIdRef = useRef<string | null>(null);

  useEffect(() => {
    const nextRoundId = round?.id ?? null;
    const roundChanged = prevRoundIdRef.current !== nextRoundId;
    prevRoundIdRef.current = nextRoundId;

    if (!roundChanged && editing) return;

    if (roundChanged) {
      setEditing(false);
    }
    setPublished(result?.published ?? true);
    setPoleDriverId(result?.poleDriverId || '');
    setFastestLapDriverId(result?.fastestLapDriverId || '');
    setFastestLapTime(result?.fastestLapTime || '');
    setRaceOrder(result?.raceOrder || []);
    setStatusMsg(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round?.id, result]);

  useEffect(() => {
    if (!round) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [round, saving, onClose]);

  if (!round) return null;

  const availableToAdd = d2Drivers.filter((d) => !raceOrder.includes(d.id));

  const addDriver = () => {
    const next = availableToAdd[0];
    if (!next) return;
    setRaceOrder((prev) => [...prev, next.id]);
  };

  const moveDriver = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= raceOrder.length) return;
    setRaceOrder((prev) => {
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[target];
      copy[target] = temp;
      return copy;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      await onSaveResult({
        roundId: round.id,
        roundNumber: round.roundNumber,
        published,
        poleDriverId: poleDriverId.slice(0, 64),
        fastestLapDriverId: fastestLapDriverId.slice(0, 64),
        fastestLapTime: fastestLapTime.trim().slice(0, 24),
        raceOrder: raceOrder.slice(0, 20),
        sprintOrder: [],
      });
      setStatusMsg({
        type: 'success',
        text: 'DSS2 round classification saved. Standings and Fantasy updated.',
      });
      setEditing(false);
    } catch {
      setStatusMsg({
        type: 'error',
        text: 'Failed to save DSS2 result. Check your editor permissions.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => !saving && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="d2-round-modal-title"
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-[#12141A] border border-white/15 rounded-sm shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-white/10 flex items-start justify-between gap-4">
          <div>
            <p className="font-display italic font-bold text-xs tracking-[0.1em] uppercase text-[#FF6B00]">
              DSS2 · Round {round.roundNumber} · SAT {round.dateLabel} · 4:00 PM GMT
            </p>
            <h2
              id="d2-round-modal-title"
              className="font-display-italic text-3xl uppercase text-[#F5F7FA] mt-1 leading-none"
            >
              {round.circuit}
            </h2>
            <p className="text-xs text-[#9AA3B2] mt-1.5">
              {round.name} · {round.country} · {round.lengthKm} km · {round.turns} turns
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close round modal"
            className="p-1.5 text-[#9AA3B2] hover:text-white disabled:opacity-40 rounded-sm cursor-pointer disabled:cursor-not-allowed"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {isAdmin && (
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/8">
              <span className="text-xs text-[#9AA3B2]">
                Editor Mode · Changes update DSS2 Standings &amp; Fantasy live
              </span>
              <button
                type="button"
                onClick={() => {
                  if (editing) {
                    setPublished(result?.published ?? true);
                    setPoleDriverId(result?.poleDriverId || '');
                    setFastestLapDriverId(result?.fastestLapDriverId || '');
                    setFastestLapTime(result?.fastestLapTime || '');
                    setRaceOrder(result?.raceOrder || []);
                    setStatusMsg(null);
                  }
                  setEditing((prev) => !prev);
                }}
                className="px-3.5 py-1.5 bg-[#1A1E27] hover:bg-[#232936] border border-white/15 text-[#F5F7FA] text-xs font-semibold rounded-sm cursor-pointer"
              >
                {editing ? 'Cancel Edit' : result?.raceOrder?.length ? 'Edit Result' : 'Enter Result'}
              </button>
            </div>
          )}

          {statusMsg && (
            <p
              role="status"
              className={`text-xs px-3 py-2.5 rounded-sm border ${
                statusMsg.type === 'success'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-[#FF6B00]/30 bg-[#FF6B00]/10 text-orange-200'
              }`}
            >
              {statusMsg.text}
            </p>
          )}

          {editing ? (
            <div className="space-y-5">
              <label className="flex items-center gap-2.5 text-sm text-[#D1D7E0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="accent-[#FF6B00] w-4 h-4"
                />
                Publish classification (counts towards DSS2 Standings &amp; Fantasy)
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-[#9AA3B2] mb-1">
                    Pole Position (+1 pt)
                  </label>
                  <select
                    value={poleDriverId}
                    onChange={(e) => setPoleDriverId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0B0E] border border-white/15 rounded-sm text-sm text-[#F5F7FA]"
                  >
                    <option value="">None</option>
                    {d2Drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#9AA3B2] mb-1">
                    Fastest Lap (+2 Fantasy)
                  </label>
                  <select
                    value={fastestLapDriverId}
                    onChange={(e) => setFastestLapDriverId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0B0E] border border-white/15 rounded-sm text-sm text-[#F5F7FA]"
                  >
                    <option value="">None</option>
                    {d2Drivers.map((d) => (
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
                    value={fastestLapTime}
                    onChange={(e) => setFastestLapTime(e.target.value)}
                    placeholder="e.g. 1:34.512"
                    maxLength={24}
                    className="w-full px-3 py-2 bg-[#0A0B0E] border border-white/15 rounded-sm text-sm text-[#F5F7FA]"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#D1D7E0]">
                    Finishing Order ({raceOrder.length} / {d2Drivers.length})
                  </span>
                  <button
                    type="button"
                    onClick={addDriver}
                    disabled={availableToAdd.length === 0}
                    className="px-2.5 py-1 bg-[#1A1E27] hover:bg-[#232936] disabled:opacity-40 border border-white/15 text-xs text-[#F5F7FA] rounded-sm inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Driver
                  </button>
                </div>

                <div className="space-y-2">
                  {raceOrder.map((driverId, idx) => (
                    <div
                      key={driverId}
                      className="flex items-center gap-2 bg-[#0A0B0E] border border-white/10 rounded-sm p-2"
                    >
                      <span className="font-mono-num text-xs text-[#FF6B00] w-8 text-center shrink-0">
                        P{idx + 1}
                      </span>
                      <select
                        value={driverId}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          setRaceOrder((prev) =>
                            prev.map((id, i) => (i === idx ? nextId : id))
                          );
                        }}
                        className="flex-1 px-2.5 py-1.5 bg-[#12141A] border border-white/10 rounded-sm text-sm text-[#F5F7FA]"
                      >
                        {d2Drivers.map((d) => (
                          <option
                            key={d.id}
                            value={d.id}
                            disabled={d.id !== driverId && raceOrder.includes(d.id)}
                          >
                            {d.name} ({getD2TeamById(d.teamId)?.shortName})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => moveDriver(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move driver up"
                        className="p-1.5 text-[#9AA3B2] hover:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveDriver(idx, 1)}
                        disabled={idx === raceOrder.length - 1}
                        aria-label="Move driver down"
                        className="p-1.5 text-[#9AA3B2] hover:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setRaceOrder((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove driver"
                        className="p-1.5 text-[#9AA3B2] hover:text-[#FF6B00] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {raceOrder.length === 0 && (
                    <p className="text-xs text-[#6B7485] text-center py-4 border border-dashed border-white/10 rounded-sm">
                      No finishing positions added yet. Click &ldquo;Add Driver&rdquo; to start classifying this round.
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="w-full py-2.5 bg-[#FF6B00] hover:bg-[#E05E00] disabled:opacity-60 text-white font-display italic font-bold text-sm tracking-[0.06em] uppercase rounded-sm transition-colors cursor-pointer"
              >
                {saving ? 'Saving Classification…' : 'Save DSS2 Result'}
              </button>
            </div>
          ) : result && result.published && result.raceOrder.length > 0 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="border border-white/10 bg-[#0A0B0E] rounded-sm p-3">
                  <p className="text-[#9AA3B2] uppercase tracking-[0.06em]">
                    Pole Position
                  </p>
                  <p className="text-sm font-semibold text-[#F5F7FA] mt-1">
                    {getD2Driver(result.poleDriverId)?.name || '—'}
                  </p>
                </div>
                <div className="border border-white/10 bg-[#0A0B0E] rounded-sm p-3">
                  <p className="text-[#9AA3B2] uppercase tracking-[0.06em]">
                    Fastest Lap
                  </p>
                  <p className="text-sm font-semibold text-[#F5F7FA] mt-1">
                    {getD2Driver(result.fastestLapDriverId)?.name || '—'}
                    {result.fastestLapTime ? ` · ${result.fastestLapTime}` : ''}
                  </p>
                </div>
              </div>

              <div className="border border-white/10 bg-[#0A0B0E] rounded-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] font-display italic uppercase tracking-[0.08em] text-[#9AA3B2]">
                      <th className="py-2.5 px-4 text-left w-14">Pos</th>
                      <th className="py-2.5 px-4 text-left">Driver</th>
                      <th className="py-2.5 px-4 text-left">Team</th>
                      <th className="py-2.5 px-4 text-right w-20">Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6">
                    {result.raceOrder.map((driverId, idx) => {
                      const d = getD2Driver(driverId);
                      const t = d ? getD2TeamById(d.teamId) : undefined;
                      const pts = idx < RACE_POINTS.length ? RACE_POINTS[idx] : 0;
                      return (
                        <tr key={driverId}>
                          <td className="py-2.5 px-4 font-mono-num text-[#FF6B00]">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-4 font-semibold text-[#F5F7FA]">
                            {d?.name || driverId}
                          </td>
                          <td className="py-2.5 px-4 text-xs text-[#9AA3B2]">
                            {t?.name || '—'}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono-num text-[#F5F7FA]">
                            {pts}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="text-center py-10 space-y-3 border border-dashed border-white/12 rounded-sm">
              <Trophy className="w-8 h-8 text-[#6B7485] mx-auto" />
              <p className="font-display-italic text-xl uppercase text-[#F5F7FA]">
                No Official Classification Yet
              </p>
              <p className="text-xs text-[#9AA3B2] max-w-sm mx-auto">
                Results will appear here once Race Direction publishes the Saturday race classification.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
