import { ChevronLeft, ChevronRight, Film, Play } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { NewsArticle } from '../types/league';
import {
  ArticleImagePlaceholder,
  resolveArticleImage,
  resolveArticleVideo,
} from './ArticleModals';

interface NewsCarouselProps {
  articles: NewsArticle[];
  onOpenArticle: (article: NewsArticle) => void;
  variant?: 'home' | 'news';
  label?: string;
}

export function NewsCarousel({
  articles,
  onOpenArticle,
  variant = 'home',
  label = 'News stories',
}: NewsCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setActiveIndex(0);
    if (trackRef.current) {
      trackRef.current.scrollLeft = 0;
    }
  }, [articles.length]);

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
    const clamped = Math.max(0, Math.min(articles.length - 1, index));
    const target = track.children[clamped] as HTMLElement | undefined;
    if (!target) return;
    target.scrollIntoView({
      behavior: 'smooth',
      inline: 'start',
      block: 'nearest',
    });
    setActiveIndex(clamped);
  };

  if (articles.length === 0) return null;

  const isSingle = articles.length === 1;
  const isTwo = articles.length === 2;
  const cardWidthClass = isSingle
    ? 'w-full'
    : isTwo
      ? 'w-[86%] sm:w-[70%] lg:w-[calc(50%-10px)]'
      : variant === 'news'
        ? 'w-[86%] sm:w-[62%] lg:w-[44%]'
        : 'w-[86%] sm:w-[58%] lg:w-[39%]';

  return (
    <div className="space-y-4">
      <div className="relative">
        {/* Track */}
        <div
          ref={trackRef}
          onScroll={handleScroll}
          role="region"
          aria-roledescription="carousel"
          aria-label={label}
          className="flex gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-1"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {articles.map((story, idx) => {
            const imgSrc = resolveArticleImage(story);
            const hasVideo = Boolean(resolveArticleVideo(story));
            const showImg = Boolean(imgSrc && !failedImages[story.id]);
            const isActive = idx === activeIndex;

            return (
              <article
                key={story.id}
                role="button"
                tabIndex={0}
                onClick={() => onOpenArticle(story)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenArticle(story);
                  }
                }}
                className={`${cardWidthClass} shrink-0 snap-start group cursor-pointer flex flex-col bg-[#12141A] border rounded-sm overflow-hidden transition-colors ${
                  isActive
                    ? 'border-[#FF6B00]/45'
                    : 'border-white/10 hover:border-[#FF6B00]/45'
                }`}
              >
                <div className="relative aspect-[16/9] w-full bg-[#0A0B0E] overflow-hidden border-b border-white/8">
                  {showImg ? (
                    <img
                      src={imgSrc!}
                      alt={story.title}
                      draggable={false}
                      onError={() =>
                        setFailedImages((prev) => ({
                          ...prev,
                          [story.id]: true,
                        }))
                      }
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <ArticleImagePlaceholder compact />
                  )}

                  {hasVideo && (
                    <>
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/35 transition-colors"
                      >
                        <span className="w-12 h-12 rounded-full bg-[#FF6B00] text-white flex items-center justify-center shadow-lg transition-transform group-hover:scale-105">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </span>
                      </span>
                      <span
                        data-keep-dark="true"
                        className="absolute top-3 left-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-[#0A0B0E]/85 text-white text-[10px] font-semibold uppercase tracking-[0.08em]"
                      >
                        <Film className="w-3 h-3 text-[#FF6B00]" />
                        Video
                      </span>
                    </>
                  )}
                </div>

                <div className="p-5 sm:p-6 flex flex-col flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA3B2] mb-2.5">
                    <span className="font-semibold uppercase tracking-[0.06em] text-[#FF6B00]">
                      {story.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      {story.publishedDateLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{story.readMinutes} min read</span>
                  </div>

                  <h3 className="font-display font-bold text-2xl sm:text-[26px] text-[#F5F7FA] leading-[1.12] group-hover:text-[#FF6B00] transition-colors line-clamp-2">
                    {story.title}
                  </h3>

                  <p className="text-sm text-[#B6BDC9] mt-2.5 leading-relaxed line-clamp-3 flex-1">
                    {story.excerpt}
                  </p>

                  <div className="mt-4 pt-3.5 border-t border-white/8 flex items-center justify-between gap-2 text-xs text-[#9AA3B2]">
                    <span className="truncate">By {story.authorName}</span>
                    <span className="font-semibold text-[#F5F7FA] group-hover:text-[#FF6B00] transition-colors shrink-0">
                      {hasVideo ? 'Watch →' : 'Read →'}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Bottom Swipe Controls: Highlight Circles + Subtle Desktop Arrows */}
      {articles.length > 1 && (
        <div className="flex items-center justify-between gap-4 pt-1">
          <p className="text-xs text-[#6B7485] hidden sm:block select-none">
            Swipe to browse stories
          </p>

          <div
            className="flex items-center justify-center gap-2 mx-auto sm:mx-0"
            role="tablist"
            aria-label="Choose news story"
          >
            {articles.map((story, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={story.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`View story ${idx + 1}: ${story.title}`}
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

          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              disabled={activeIndex <= 0}
              onClick={() => scrollToSlide(activeIndex - 1)}
              aria-label="Previous story"
              className="w-8 h-8 rounded-full border border-white/15 bg-[#12141A] text-[#D1D7E0] hover:border-[#FF6B00] hover:text-[#FF6B00] disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={activeIndex >= articles.length - 1}
              onClick={() => scrollToSlide(activeIndex + 1)}
              aria-label="Next story"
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
