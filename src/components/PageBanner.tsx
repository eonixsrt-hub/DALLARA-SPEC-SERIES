import React from 'react';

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
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-9 sm:py-11 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="min-w-0">
          <p className="font-display italic font-bold text-xs sm:text-sm tracking-[0.12em] uppercase text-[#FF6B00] mb-2">
            {kicker}
          </p>
          <h1 className="font-display-italic text-5xl sm:text-6xl lg:text-7xl uppercase text-[#F5F7FA] leading-[0.92] tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm sm:text-base text-[#B6BDC9] mt-3 max-w-2xl leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>
    </section>
  );
}
