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
    <section className="relative overflow-hidden f1-hero-banner border-b border-white/10">
      <img
        src="/assets/aistudio/IMG_3273_c3d594b9.webp"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute -right-12 top-1/2 -translate-y-1/2 h-[190%] w-auto object-contain mix-blend-screen opacity-[0.07]"
      />
      <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 py-11 sm:py-14 flex flex-col md:flex-row md:items-end justify-between gap-6">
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
