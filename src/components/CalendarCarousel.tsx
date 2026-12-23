import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';

export interface CalendarCarouselRound {
  id: string;
  roundNumber: number;
  name: string;
  circuit: string;
  country: string;
  dateISO: string;
  dateLabel: string;
  sprintDateLabel?: string;
  isSprintWeekend?: boolean;
  isSeasonFinale?: boolean;
  lengthKm: string;
  laps?: number;
  turns: number;
  trackPathSvg: string;
}

interface CalendarCarouselProps<T extends CalendarCarouselRound> {
  rounds: T[];
  onSelectRound: (round: T) => void;
  variant?: 'home' | 'calendar';
  label?: string;
  initialRoundId?: string;
  highlightRoundId?: string;
  datePrefix?: string;
  getStatusLabel?: (round: T, isPastDate: boolean) => ReactNode;
  renderFooterRight?: (round: T, isPastDate: boolean) => ReactNode;
  showTime?: boolean;
}

export function CalendarCarousel<T extends CalendarCarouselRound>({
  rounds,
  onSelectRound,
  variant = 'calendar',
  label = 'Season calendar rounds',
  initialRoundId,
  highlightRoundId,
  datePrefix = '',
  getStatusLabel,
  renderFooterRight,
  showTime = true,
}: CalendarCarouselProps<T>) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const todayISO = new Date().toISOString().slice(0, 10);

  const roundsSignature = rounds.map((r) => r.id).join('|');

  useEffect(() => {
    const track = trackRef.current;
    const startIdx = initialRoundId
      ? Math.max(
          0,
          rounds.findIndex((r) => r.id === initialRoundId)
        )
      : 0;
    setActiveIndex(startIdx);

    if (!track) return;
    const id = window.requestAnimationFrame(() => {
      const target = track.children[startIdx] as HTMLElement | undefined;
      if (!target || startIdx === 0) {
        track.scrollLeft = 0;
        return;
      }
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const trackLeft = track.getBoundingClientRect().left;
      const targetLeft =
        target.getBoundingClientRect().left - trackLeft + track.scrollLeft;
      track.scrollLeft = Math.max(0, Math.min(maxScroll, targetLeft));
    });

    return () => window.cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundsSignature, initialRoundId]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const updateActiveFromScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const children = Array.from(track.children) as HTMLElement[];
    if (children.length === 0) return;

    const maxScroll = track.scrollWidth - track.clientWidth;
    if (maxScroll <= 4) {
      setActiveIndex(0);
      return;
    }
    if (track.scrollLeft >= maxScroll - 8) {
      setActiveIndex(children.length - 1);
      return;
    }

    const trackLeft = track.getBoundingClientRect().left;
    let closestIdx = 0;
    let closestDist = Number.POSITIVE_INFINITY;
    children.forEach((child, idx) => {
      const dist = Math.abs(child.getBoundingClientRect().left - trackLeft);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });
    setActiveIndex(closestIdx);
  }, []);

  const handleScroll = () => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      updateActiveFromScroll();
    });
  };

  const scrollToSlide = (index: number) => {
    const track = trackRef.current;
    if (!track) return;
    const clamped = Math.max(0, Math.min(rounds.length - 1, index));
    const target = track.children[clamped] as HTMLElement | undefined;
    if (!target) return;

    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const trackLeft = track.getBoundingClientRect().left;
    const targetLeft =
      target.getBoundingClientRect().left - trackLeft + track.scrollLeft;
    track.scrollTo({
      left: Math.max(0, Math.min(maxScroll, targetLeft)),
      behavior: 'smooth',
    });
    setActiveIndex(clamped);
  };

  if (rounds.length === 0) return null;

  const isSingle = rounds.length === 1;
  const isTwo = rounds.length === 2;
  const cardWidthClass = isSingle
    ? 'w-full'
    : isTwo
      ? 'w-[86%] sm:w-[70%] lg:w-[calc(50%-10px)]'
      : variant === 'home'
        ? 'w-[82%] sm:w-[46%] lg:w-[31%]'
        : 'w-[86%] sm:w-[58%] lg:w-[44%]';

  return (
    <div className="space-y-4">
      <div className="relative">
        <div
          ref={trackRef}
          onScroll={handleScroll}
          role="region"
          aria-roledescription="carousel"
          aria-label={label}
          className="flex gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-1"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {rounds.map((round, idx) => {
            const isPastDate = round.dateISO < todayISO;
            const isActive = idx === activeIndex;
            const isHighlighted = highlightRoundId === round.id;
            const accentStroke = isActive || isHighlighted;
            const statusNode = getStatusLabel
              ? getStatusLabel(round, isPastDate)
              : null;

            const dateText = round.isSprintWeekend && round.sprintDateLabel
              ? variant === 'home'
                ? `${round.sprintDateLabel} · ${round.dateLabel}`
                : `Sprint ${round.sprintDateLabel} · Race ${round.dateLabel}${showTime ? ' · 4:00 PM GMT' : ''}`
              : `${datePrefix}${round.dateLabel}${showTime && variant === 'calendar' ? ' · 4:00 PM GMT' : ''}`;

            return (
              <div
                key={round.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectRound(round)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectRound(round);
                  }
                }}
                className={`${cardWidthClass} shrink-0 snap-start group cursor-pointer flex flex-col justify-between text-left bg-[#12141A] border rounded-sm overflow-hidden transition-colors ${
                  isActive
                    ? 'border-[#FF6B00]/45'
                    : 'border-white/10 hover:border-[#FF6B00]/45'
                }`}
              >
                {variant === 'home' ? (
                  <div className="p-5 flex flex-col flex-1 justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#9AA3B2] mb-2">
                        <span className="font-mono-num font-semibold text-[#FF6B00]">
                          Round {round.roundNumber}
                          {isHighlighted && (
                            <span className="ml-1.5 text-[10px] uppercase tracking-[0.06em] text-[#9AA3B2]">
                              · Next
                            </span>
                          )}
                        </span>
                        <span className="font-mono-num text-[11px] shrink-0">
                          {dateText}
                        </span>
                      </div>

                      <svg
                        viewBox="0 0 100 80"
                        className="w-full h-22 my-2"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d={round.trackPathSvg}
                          stroke={accentStroke ? '#FF6B00' : '#F5F7FA'}
                          strokeOpacity={accentStroke ? '0.95' : '0.8'}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>

                      <h3 className="font-display font-bold text-2xl text-[#F5F7FA] group-hover:text-[#FF6B00] transition-colors leading-tight mt-2">
                        {round.circuit}
                      </h3>
                      <p className="text-xs text-[#9AA3B2] mt-1">
                        {round.country}
                        {round.isSprintWeekend ? ' · Sprint Weekend' : ''}
                        {round.isSeasonFinale ? ' · Season Finale' : ''}
                      </p>
                    </div>

                    {statusNode && (
                      <div className="mt-3 pt-3 border-t border-white/8 text-xs">
                        {statusNode}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between gap-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA3B2] mb-2">
                          <span className="font-mono-num font-semibold uppercase tracking-[0.06em] text-[#FF6B00]">
                            Round {round.roundNumber}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{round.country}</span>
                          {isHighlighted && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#F5F7FA] font-semibold">
                                Next Up
                              </span>
                            </>
                          )}
                          {round.isSprintWeekend && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#F5F7FA] font-semibold">
                                Sprint Weekend
                              </span>
                            </>
                          )}
                          {round.isSeasonFinale && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#F5F7FA] font-semibold">
                                Season Finale
                              </span>
                            </>
                          )}
                          {statusNode && (
                            <>
                              <span aria-hidden="true">·</span>
                              {statusNode}
                            </>
                          )}
                        </div>
                        <h3 className="font-display font-bold text-2xl sm:text-3xl text-[#F5F7FA] group-hover:text-[#FF6B00] transition-colors leading-tight">
                          {round.circuit}
                        </h3>
                        <p className="text-sm text-[#9AA3B2] mt-1">
                          {round.name}
                        </p>
                      </div>

                      <svg
                        viewBox="0 0 100 80"
                        className="w-24 h-18 sm:w-28 sm:h-20 shrink-0"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d={round.trackPathSvg}
                          stroke={
                            accentStroke
                              ? '#FF6B00'
                              : isPastDate
                                ? '#9AA3B2'
                                : '#F5F7FA'
                          }
                          strokeOpacity={
                            accentStroke ? '0.95' : isPastDate ? '0.68' : '0.88'
                          }
                          strokeWidth="2.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>

                    <div className="pt-4 border-t border-white/8 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <span className="font-mono-num text-[#D1D7E0]">
                        {dateText}
                      </span>

                      {renderFooterRight ? (
                        renderFooterRight(round, isPastDate)
                      ) : (
                        <span className="text-[#9AA3B2]">
                          {round.laps
                            ? `${round.laps} laps · ${round.lengthKm} km`
                            : `${round.lengthKm} km · ${round.turns} turns`}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Swipe Controls: Highlight Circles + Subtle Desktop Arrows */}
      {rounds.length > 1 && (
        <div className="flex items-center justify-between gap-4 pt-1">
          <p className="text-xs text-[#6B7485] hidden sm:block select-none">
            Swipe to browse rounds
          </p>

          <div
            className="flex items-center justify-center flex-wrap gap-1.5 sm:gap-2 mx-auto sm:mx-0"
            role="tablist"
            aria-label="Choose calendar round"
          >
            {rounds.map((round, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={round.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`View round ${round.roundNumber}: ${round.circuit}`}
                  onClick={() => scrollToSlide(idx)}
                  className={`h-2.5 rounded-full transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] ${
                    isCurrent
                      ? 'w-7 bg-[#FF6B00]'
                      : 'w-2.5 bg-[#6B7485]/45 hover:bg-[#9AA3B2]'
                  }`}
                />
              );
            })}
          </div>

          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={activeIndex <= 0}
              onClick={() => scrollToSlide(activeIndex - 1)}
              aria-label="Previous round"
              className="w-8 h-8 rounded-full border border-white/15 bg-[#12141A] text-[#D1D7E0] hover:border-[#FF6B00] hover:text-[#FF6B00] disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={activeIndex >= rounds.length - 1}
              onClick={() => scrollToSlide(activeIndex + 1)}
              aria-label="Next round"
              className="w-8 h-8 rounded-full border border-white/15 bg-[#12141A] text-[#D1D7E0] hover:border-[#FF6B00] hover:text-[#FF6B00] disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
