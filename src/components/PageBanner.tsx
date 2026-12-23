import React from 'react';
import { RevealLine } from './MotionText';

interface PageBannerProps {
  kicker: string;
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
}

export function PageBanner({
  kicker,
  title,
  subtitle,
  rightSlot,
}: PageBannerProps) {
  return (
    <section className="f1-hero-banner border-b border-white/10">
      <div
        key={title}
        className="max-w-[1280px] mx-auto px-4 sm:px-6 py-9 sm:py-11 flex flex-col md:flex-row md:items-end justify-between gap-6"
      >
        <div className="min-w-0">
          <RevealLine delayMs={20}>
            <p className="font-mono-num text-[11px] sm:text-xs font-semibold tracking-[0.08em] text-[#FF6B00] mb-2">
              {kicker}
            </p>
          </RevealLine>
          <RevealLine delayMs={90}>
            <h1 className="font-display font-extrabold text-5xl sm:text-6xl text-[#F5F7FA] leading-[0.96] tracking-tight text-balance">
              {title}
            </h1>
          </RevealLine>
          {subtitle && (
            <RevealLine delayMs={160}>
              <p className="text-sm sm:text-base text-[#B6BDC9] mt-3 max-w-2xl leading-relaxed">
                {subtitle}
              </p>
            </RevealLine>
          )}
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>
    </section>
  );
}

