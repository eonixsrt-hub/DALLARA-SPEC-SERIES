import { User } from 'firebase/auth';
import { Award, Check } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DotdVote, TierMode } from '../types/league';

export interface DotdDriverOption {
  id: string;
  name: string;
  number: string;
  teamName: string;
  primaryColor: string;
}

interface DriverOfTheDayBoxProps {
  tier: TierMode;
  roundId: string;
  roundNumber: number;
  circuitName: string;
  drivers: DotdDriverOption[];
  votes: DotdVote[];
  user: User | null;
  onSignIn: () => void;
  onVoteDotd: (roundId: string, driverId: string) => Promise<void>;
  onOpenDriver?: (driverId: string) => void;
}

export function DriverOfTheDayBox({
  tier,
  roundId,
  roundNumber,
  circuitName,
  drivers,
  votes,
  user,
  onSignIn,
  onVoteDotd,
  onOpenDriver,
}: DriverOfTheDayBoxProps) {
  const roundVotes = useMemo(
    () => votes.filter((v) => v.tier === tier && v.roundId === roundId),
    [votes, tier, roundId]
  );

  const myVote = useMemo(
    () => (user ? roundVotes.find((v) => v.voterId === user.uid) : undefined),
    [roundVotes, user]
  );

  const [selectedDriverId, setSelectedDriverId] = useState(
    myVote?.driverId || drivers[0]?.id || ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (myVote?.driverId) {
      setSelectedDriverId(myVote.driverId);
    } else if (!drivers.some((d) => d.id === selectedDriverId)) {
      setSelectedDriverId(drivers[0]?.id || '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myVote?.driverId, roundId, tier]);

  const tally = useMemo(() => {
    const counts = new Map<string, number>();
    for (const v of roundVotes) {
      counts.set(v.driverId, (counts.get(v.driverId) || 0) + 1);
    }
    const rows = Array.from(counts.entries())
      .map(([driverId, count]) => ({
        driverId,
        count,
        driver: drivers.find((d) => d.id === driverId),
      }))
      .filter((r) => Boolean(r.driver))
      .sort((a, b) => b.count - a.count || (a.driver!.name.localeCompare(b.driver!.name)));
    return rows;
  }, [roundVotes, drivers]);

  const totalVotes = roundVotes.length;
  const topThree = tally.slice(0, 3);
  const canVote = Boolean(user?.emailVerified);

  const handleSubmit = async () => {
    if (!canVote || !selectedDriverId) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await onVoteDotd(roundId, selectedDriverId);
      setFeedback({
        type: 'success',
        text: myVote ? 'Vote updated.' : 'Vote recorded.',
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Could not save vote.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="border border-white/12 bg-[#12141A] rounded-sm px-5 py-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Compact Label */}
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <div className="w-9 h-9 rounded-sm border border-[#FF6B00]/40 bg-[#FF6B00]/10 text-[#FF6B00] flex items-center justify-center shrink-0">
            <Award className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="font-display italic font-bold text-[11px] tracking-[0.12em] uppercase text-[#FF6B00] leading-none">
              Driver of the Day · Round {roundNumber}
            </p>
            <p className="text-sm font-semibold text-[#F5F7FA] truncate mt-1">
              {circuitName}
              <span className="font-mono-num text-xs font-normal text-[#9AA3B2] ml-2">
                {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
              </span>
            </p>
          </div>
        </div>

        {/* Middle: Vote Controls */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 lg:flex-1 lg:max-w-md lg:justify-center">
          {user ? (
            <>
              <select
                value={selectedDriverId}
                onChange={(e) => {
                  setSelectedDriverId(e.target.value);
                  setFeedback(null);
                }}
                aria-label="Select Driver of the Day"
                className="flex-1 min-w-[170px] px-3 py-2 bg-[#0A0B0E] border border-white/15 rounded-sm text-xs sm:text-sm text-[#F5F7FA]"
              >
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    #{d.number === 'TBC' ? '—' : d.number} {d.name} ({d.teamName})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={submitting || !canVote || !selectedDriverId}
                onClick={handleSubmit}
                className="px-4 py-2 bg-[#FF6B00] hover:bg-[#E05E00] disabled:opacity-55 text-white font-display italic font-bold text-xs tracking-[0.08em] uppercase rounded-sm whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 transition-colors"
              >
                {myVote?.driverId === selectedDriverId && (
                  <Check className="w-3.5 h-3.5" />
                )}
                {submitting ? 'Saving…' : myVote ? 'Update Vote' : 'Vote'}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 bg-[#FF6B00] hover:bg-[#E05E00] text-white font-display italic font-bold text-xs tracking-[0.08em] uppercase rounded-sm whitespace-nowrap cursor-pointer transition-colors"
            >
              Sign in to vote
            </button>
          )}
          {feedback && (
            <span
              className={`text-xs whitespace-nowrap ${
                feedback.type === 'success' ? 'text-[#34A853]' : 'text-[#FF6B00]'
              }`}
            >
              {feedback.text}
            </span>
          )}
        </div>

        {/* Right: Compact Live Standings */}
        <div className="lg:w-[300px] shrink-0">
          {topThree.length === 0 ? (
            <p className="text-xs text-[#9AA3B2] lg:text-right">
              No votes cast yet. Pick your standout driver.
            </p>
          ) : (
            <div className="space-y-1.5">
              {topThree.map((entry, idx) => {
                const drv = entry.driver!;
                const pct = Math.round((entry.count / totalVotes) * 100);
                const barColor =
                  drv.primaryColor.toLowerCase() === '#0a0b0e' ||
                  drv.primaryColor.toLowerCase() === '#000000'
                    ? '#FF6B00'
                    : drv.primaryColor;
                return (
                  <div key={drv.id} className="space-y-0.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono-num text-[#9AA3B2]">
                          {idx + 1}.
                        </span>
                        {onOpenDriver ? (
                          <button
                            type="button"
                            onClick={() => onOpenDriver(drv.id)}
                            className="font-semibold text-[#F5F7FA] hover:text-[#FF6B00] truncate transition-colors cursor-pointer"
                          >
                            {drv.name}
                          </button>
                        ) : (
                          <span className="font-semibold text-[#F5F7FA] truncate">
                            {drv.name}
                          </span>
                        )}
                      </div>
                      <span className="font-mono-num text-[#D1D7E0] shrink-0">
                        {pct}% ({entry.count})
                      </span>
                    </div>
                    <div className="h-1 w-full bg-[#0A0B0E] overflow-hidden rounded-[1px]">
                      <div
                        className="h-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: barColor }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {user && !user.emailVerified && (
        <p className="text-[11px] text-[#9AA3B2] mt-2">
          A verified Google account is required to submit a Driver of the Day vote.
        </p>
      )}
    </div>
  );
}
