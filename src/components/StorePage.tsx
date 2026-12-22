import { ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { TEAMS } from '../data/leagueData';
import { Team } from '../types/league';
import { PageBanner } from './PageBanner';
import { TeamLogo } from './TeamLogo';

type StoreCategory = 'all' | 'clothing' | 'accessories';

const STORE_CATEGORIES: { id: StoreCategory; label: string }[] = [
  { id: 'all', label: 'ALL' },
  { id: 'clothing', label: 'CLOTHING' },
  { id: 'accessories', label: 'ACCESSORIES' },
];

interface StorePageProps {
  teams?: Team[];
}

export function StorePage({ teams = TEAMS }: StorePageProps) {
  const [category, setCategory] = useState<StoreCategory>('all');

  return (
    <div>
      <PageBanner
        kicker="Dallara Spec Series · Paddock Store"
        title="Store"
        subtitle="Official league clothing, paddock accessories, and team collections — coming soon."
        rightSlot={
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0A0B0E]/85 border border-white/12 rounded-sm">
            {STORE_CATEGORIES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setCategory(item.id)}
                className={`px-3 py-2 font-display italic font-bold text-xs tracking-[0.06em] rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                  category === item.id
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* Main Dropping Soon State */}
        <section className="f1-panel-bg border border-dashed border-white/15 rounded-md p-10 sm:p-14 text-center space-y-4">
          <div className="w-14 h-14 mx-auto bg-[#0A0B0E] border border-white/12 rounded-sm flex items-center justify-center">
            <ShoppingBag className="w-6 h-6 text-[#FF6B00]" />
          </div>
          <p className="font-display italic font-bold text-xs tracking-[0.12em] uppercase text-[#FF6B00]">
            {category === 'all'
              ? 'Season 1 Drop'
              : STORE_CATEGORIES.find((c) => c.id === category)?.label}
          </p>
          <h2 className="font-display-italic text-3xl sm:text-5xl uppercase text-[#F5F7FA] leading-none">
            Official Merch Coming Soon
          </h2>
          <p className="text-sm sm:text-base text-[#9AA3B2] max-w-xl mx-auto leading-relaxed">
            Check back soon for official drops, teamwear, and accessories.
          </p>
        </section>

        {/* Planned Official Team Collections */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA]">
              Team Collections
            </h2>
            <span className="text-xs text-[#9AA3B2]">
              Official D1 Constructors · Drops TBC
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {teams.map((team) => (
              <div
                key={team.id}
                className="border border-white/10 bg-[#12141A] rounded-md p-4 flex flex-col items-center text-center gap-3"
              >
                <TeamLogo team={team} size="md" />
                <div>
                  <p className="font-display-italic text-base uppercase text-[#F5F7FA] leading-tight">
                    {team.name}
                  </p>
                  <p className="text-[11px] text-[#6B7485] mt-0.5">
                    Coming soon
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
