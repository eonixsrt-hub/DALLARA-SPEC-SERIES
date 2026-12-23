import { ReactNode, useEffect, useRef, useState } from 'react';

interface RevealLineProps {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}

export function RevealLine({
  children,
  delayMs = 0,
  className = '',
}: RevealLineProps) {
  return (
    <span className={`dss-line-mask block ${className}`}>
      <span
        className="dss-line-rise block"
        style={delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
      >
        {children}
      </span>
    </span>
  );
}

interface ScrollRevealProps {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}

export function ScrollReveal({
  children,
  delayMs = 0,
  className = '',
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof window === 'undefined' ||
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`dss-scroll-reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}

interface RotatingPhraseProps {
  phrases: string[];
  intervalMs?: number;
  className?: string;
}

export function RotatingPhrase({
  phrases,
  intervalMs = 3400,
  className = '',
}: RotatingPhraseProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (phrases.length <= 1) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % phrases.length);
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [phrases.length, intervalMs]);

  return (
    <span className={`dss-phrase-mask inline-flex align-baseline ${className}`}>
      <span key={index} className="dss-phrase-in inline-block whitespace-nowrap">
        {phrases[index]}
      </span>
    </span>
  );
}

interface MotorsportTickerProps {
  items: string[];
  ariaLabel?: string;
}

export function MotorsportTicker({
  items,
  ariaLabel = 'Championship highlights',
}: MotorsportTickerProps) {
  const trackItems = [...items, ...items];

  return (
    <div
      className="dss-ticker-bar border-b border-white/10 overflow-hidden select-none"
      aria-label={ariaLabel}
    >
      <div className="dss-ticker-track flex items-center whitespace-nowrap py-2.5">
        {trackItems.map((item, idx) => (
          <span
            key={`${item}-${idx}`}
            aria-hidden={idx >= items.length}
            className="inline-flex items-center shrink-0 text-[12px] sm:text-[13px] font-medium tracking-[0.02em] text-[#B6BDC9]"
          >
            <span className="px-5">{item}</span>
            <span
              className="w-1 h-1 rounded-full bg-[#FF6B00] shrink-0"
              aria-hidden="true"
            />
          </span>
        ))}
      </div>
    </div>
  );
}
