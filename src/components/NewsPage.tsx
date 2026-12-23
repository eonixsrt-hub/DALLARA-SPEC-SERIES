import { Plus } from 'lucide-react';
import { useState } from 'react';
import { NewsArticle, NewsCategory } from '../types/league';
import { NewsCarousel } from './NewsCarousel';
import { PageBanner } from './PageBanner';

interface NewsPageProps {
  articles: NewsArticle[];
  isAdmin: boolean;
  onOpenArticle: (article: NewsArticle) => void;
  onCreateArticle: () => void;
}

const CATEGORIES: ('All' | NewsCategory)[] = [
  'All',
  'Weekend Preview',
  'Race Report',
  'Team News',
  'Technical',
  'Championship',
];

export function NewsPage({
  articles,
  isAdmin,
  onOpenArticle,
  onCreateArticle,
}: NewsPageProps) {
  const [category, setCategory] = useState<'All' | NewsCategory>('All');

  const filtered = articles.filter((a) =>
    category === 'All' ? true : a.category === category
  );

  return (
    <div>
      <PageBanner
        kicker="Paddock Dispatch"
        title="News"
        subtitle="Race reports, weekend previews, paddock updates, and video clips from across the season."
        rightSlot={
          isAdmin ? (
            <button
              type="button"
              onClick={onCreateArticle}
              className="px-5 py-2.5 bg-[#FF6B00] text-white text-sm font-semibold rounded-sm hover:bg-[#E05E00] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Publish Story
            </button>
          ) : undefined
        }
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-7">
        {/* Category Filters */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 border-b border-white/10">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`relative pb-3 px-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat
                  ? 'text-[#F5F7FA]'
                  : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
              }`}
            >
              {cat}
              {category === cat && (
                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#FF6B00]" />
              )}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="border-y border-white/10 py-14 text-center space-y-2">
            <p className="font-display font-bold text-2xl text-[#F5F7FA]">
              {articles.length === 0
                ? 'No stories published yet'
                : 'No stories in this category'}
            </p>
            <p className="text-sm text-[#9AA3B2] max-w-md mx-auto">
              {articles.length === 0
                ? isAdmin
                  ? 'Use Publish Story above to share a photo report or video clip.'
                  : 'Race reports, previews, and video clips will appear here once published.'
                : 'Select All to browse the latest Dallara Spec Series dispatches.'}
            </p>
          </div>
        ) : (
          <NewsCarousel
            articles={filtered}
            onOpenArticle={onOpenArticle}
            variant="news"
            label={`${category} news carousel`}
          />
        )}
      </div>
    </div>
  );
}
