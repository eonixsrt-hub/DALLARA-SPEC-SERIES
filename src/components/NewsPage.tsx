import { Plus } from 'lucide-react';
import { useState } from 'react';
import { NewsArticle, NewsCategory } from '../types/league';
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
  const lead = filtered[0];
  const rest = filtered.slice(1);

  return (
    <div>
      <PageBanner
        kicker="Paddock Dispatch"
        title="News"
        subtitle="Official bulletins, race weekend previews, team updates, and SF23 technical notes."
        rightSlot={
          isAdmin ? (
            <button
              type="button"
              onClick={onCreateArticle}
              className="px-5 py-2.5 bg-[#FF6B00] text-white font-display italic font-bold text-sm tracking-[0.06em] uppercase rounded-sm hover:bg-[#E05E00] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Publish Article
            </button>
          ) : undefined
        }
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Category filters */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat
                  ? 'bg-[#FF6B00] text-white'
                  : 'bg-[#12141A] border border-white/10 text-[#9AA3B2] hover:text-[#F5F7FA]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="border border-white/10 bg-[#12141A] rounded-md p-12 text-center">
            <p className="font-display-italic text-2xl uppercase text-[#F5F7FA] mb-2">
              No Stories In This Category
            </p>
            <p className="text-sm text-[#9AA3B2]">
              Select All to browse the latest Dallara Spec Series dispatches.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {lead && (
              <article
                onClick={() => onOpenArticle(lead)}
                className="group cursor-pointer f1-panel-bg border border-white/12 rounded-md p-7 sm:p-10 hover:border-[#FF6B00]/60 transition-colors"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA3B2] mb-3">
                  <span className="font-display italic font-bold tracking-[0.08em] uppercase text-[#FF6B00]">
                    {lead.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">
                    {lead.publishedDateLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{lead.readMinutes} min read</span>
                </div>
                <h2 className="font-display-italic text-3xl sm:text-5xl uppercase text-[#F5F7FA] leading-tight text-balance max-w-4xl group-hover:text-white">
                  {lead.title}
                </h2>
                <p className="text-base sm:text-lg text-[#B6BDC9] mt-4 max-w-3xl leading-relaxed">
                  {lead.excerpt}
                </p>
                <p className="text-xs text-[#9AA3B2] mt-6">
                  By {lead.authorName}
                  {lead.status === 'draft' ? ' · Draft' : ''}
                </p>
              </article>
            )}

            {rest.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {rest.map((article) => (
                  <article
                    key={article.id}
                    onClick={() => onOpenArticle(article)}
                    className="group cursor-pointer flex flex-col border border-white/10 bg-[#12141A] rounded-md p-6 hover:border-[#FF6B00]/60 transition-colors"
                  >
                    <div className="flex items-center gap-2 text-xs text-[#9AA3B2] mb-3">
                      <span className="font-display italic font-bold tracking-[0.08em] uppercase text-[#FF6B00]">
                        {article.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">
                        {article.publishedDateLabel}
                      </span>
                    </div>
                    <h3 className="font-display-italic text-2xl uppercase text-[#F5F7FA] leading-snug mb-3 group-hover:text-white">
                      {article.title}
                    </h3>
                    <p className="text-sm text-[#9AA3B2] line-clamp-3 leading-relaxed flex-1">
                      {article.excerpt}
                    </p>
                    <p className="text-xs text-[#6B7485] mt-5 pt-4 border-t border-white/8">
                      {article.authorName} · {article.readMinutes} min read
                      {article.status === 'draft' ? ' · Draft' : ''}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
