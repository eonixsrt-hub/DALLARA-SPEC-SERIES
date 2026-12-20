import { Image as ImageIcon, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { LEAGUE_IMAGE_OPTIONS, LEAGUE_IMAGES } from '../data/leagueData';
import { ImageKey, NewsArticle, NewsCategory } from '../types/league';

export function resolveArticleImage(article: Pick<NewsArticle, 'imageKey' | 'imageUrl'>): string {
  const custom = article.imageUrl?.trim();
  if (custom && custom.startsWith('https://')) {
    return custom;
  }
  return LEAGUE_IMAGES[article.imageKey] || LEAGUE_IMAGES.paddock_launch;
}

interface ArticleReaderModalProps {
  article: NewsArticle | null;
  isAdmin: boolean;
  onClose: () => void;
  onDelete?: (articleId: string) => Promise<void>;
}

export function ArticleReaderModal({
  article,
  isAdmin,
  onClose,
  onDelete,
}: ArticleReaderModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [article?.id]);

  useEffect(() => {
    if (!article) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [article, onClose]);

  if (!article) return null;
  const paragraphs = article.body.split('\n').filter((p) => p.trim().length > 0);
  const canDelete = isAdmin && article.authorId !== 'system' && Boolean(onDelete);
  const heroSrc = imgFailed
    ? LEAGUE_IMAGES[article.imageKey] || LEAGUE_IMAGES.paddock_launch
    : resolveArticleImage(article);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={article.title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#13161D] border border-white/12 rounded-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 sm:px-8 pt-5 pb-4 flex items-center justify-between border-b border-white/8 sticky top-0 bg-[#13161D] z-10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA3B2]">
            <span className="text-[#FF6B00] font-semibold">
              {article.category}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{article.publishedDateLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{article.readMinutes} min read</span>
            <span aria-hidden="true">·</span>
            <span>{article.authorName}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close article"
            className="p-2 text-[#9AA3B2] hover:text-white rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="w-full aspect-[16/8] bg-[#0A0B0E] overflow-hidden border-b border-white/10">
          <img
            src={heroSrc}
            alt={article.title}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-6 sm:p-8 max-w-2xl mx-auto">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F7FA] leading-tight mb-5 text-balance">
            {article.title}
          </h2>
          <p className="text-base text-[#D1D7E0] font-medium leading-relaxed mb-6 pb-6 border-b border-white/10">
            {article.excerpt}
          </p>
          <div className="space-y-4 text-sm sm:text-base text-[#C7CEDB] leading-relaxed">
            {paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>

          {canDelete && (
            <div className="mt-8 pt-5 border-t border-white/10 flex justify-end">
              <button
                type="button"
                onClick={async () => {
                  await onDelete?.(article.id);
                  onClose();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#FF6B00] border border-[#FF6B00]/30 rounded-md hover:bg-[#FF6B00]/10 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Article
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface ArticleComposerModalProps {
  open: boolean;
  defaultAuthor?: string;
  onClose: () => void;
  onPublish: (data: {
    id: string;
    title: string;
    excerpt: string;
    body: string;
    category: NewsCategory;
    authorName: string;
    imageKey: ImageKey;
    imageUrl?: string;
    status: 'published' | 'draft';
    featured: boolean;
    readMinutes: number;
    publishedDateLabel: string;
  }) => Promise<void>;
}

export function ArticleComposerModal({
  open,
  defaultAuthor = 'Race Direction',
  onClose,
  onPublish,
}: ArticleComposerModalProps) {
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<NewsCategory>('Team News');
  const [imageKey, setImageKey] = useState<ImageKey>('paddock_launch');
  const [imageUrl, setImageUrl] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);
  const [authorName, setAuthorName] = useState(defaultAuthor);
  const [featured, setFeatured] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setAuthorName(defaultAuthor || 'Race Direction');
      setPreviewFailed(false);
      setError('');
    }
  }, [open, defaultAuthor]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const trimmedUrl = imageUrl.trim();
  const hasValidHttpsUrl =
    trimmedUrl.length === 0 || trimmedUrl.startsWith('https://');
  const previewSrc =
    trimmedUrl && hasValidHttpsUrl && !previewFailed
      ? trimmedUrl
      : LEAGUE_IMAGES[imageKey];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 4) {
      setError('Headline must be at least 4 characters.');
      return;
    }
    if (excerpt.trim().length < 10) {
      setError('Short description must be at least 10 characters.');
      return;
    }
    if (body.trim().length < 20) {
      setError('Article body must be at least 20 characters.');
      return;
    }
    if (!hasValidHttpsUrl || trimmedUrl.length > 500) {
      setError('Photo URL must start with https:// and be under 500 characters.');
      return;
    }
    const cleanAuthor = authorName.trim() || 'Race Direction';
    if (cleanAuthor.length < 2) {
      setError('Author name must be at least 2 characters.');
      return;
    }

    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yy = String(now.getFullYear()).slice(-2);
    const slugBase = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    const id = `${slugBase || 'article'}-${Date.now().toString(36).slice(-5)}`;

    setSaving(true);
    try {
      await onPublish({
        id,
        title: title.trim(),
        excerpt: excerpt.trim(),
        body: body.trim(),
        category,
        authorName: cleanAuthor,
        imageKey,
        ...(trimmedUrl ? { imageUrl: trimmedUrl } : {}),
        status: 'published',
        featured,
        readMinutes: Math.max(
          1,
          Math.min(30, Math.round(body.trim().split(/\s+/).length / 180) || 2)
        ),
        publishedDateLabel: `${dd}/${mm}/${yy}`,
      });
      setTitle('');
      setExcerpt('');
      setBody('');
      setImageUrl('');
      setFeatured(false);
      onClose();
    } catch {
      setError('Unable to publish article. Check your editor permissions and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Editors news template"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#13161D] border border-white/12 rounded-lg p-6 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-white/10 pb-3.5 gap-3">
          <div>
            <p className="font-display italic font-bold text-xs tracking-[0.12em] uppercase text-[#FF6B00]">
              Editors Only · Public Template
            </p>
            <h2 className="font-display-italic text-3xl uppercase text-[#F5F7FA] mt-0.5 leading-none">
              Create News Panel
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close composer"
            className="p-1.5 text-[#9AA3B2] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cover Photo Picker */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[#FF6B00]" />
            <span className="font-display italic font-bold text-xs tracking-[0.1em] uppercase text-[#D1D7E0]">
              1. Cover Photo
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div className="sm:col-span-5 aspect-[16/10] bg-[#0A0B0E] border border-white/12 rounded-md overflow-hidden">
              <img
                src={previewSrc}
                alt="Cover preview"
                onError={() => setPreviewFailed(true)}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="sm:col-span-7 space-y-3">
              <div>
                <label
                  htmlFor="article-image-url"
                  className="block text-xs text-[#9AA3B2] mb-1"
                >
                  Paste Photo Link (https:// — optional)
                </label>
                <input
                  id="article-image-url"
                  type="text"
                  maxLength={500}
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setPreviewFailed(false);
                  }}
                  placeholder="https://example.com/race-photo.jpg"
                  className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA] placeholder:text-[#6B7485]"
                />
                {!hasValidHttpsUrl && (
                  <p className="text-[11px] text-[#FF6B00] mt-1">
                    Please enter a link starting with https://
                  </p>
                )}
              </div>

              <div>
                <p className="text-xs text-[#9AA3B2] mb-1.5">
                  Or choose an official paddock photo:
                </p>
                <div className="grid grid-cols-5 gap-1.5">
                  {LEAGUE_IMAGE_OPTIONS.map((opt) => {
                    const active = !trimmedUrl && imageKey === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setImageKey(opt.key);
                          setImageUrl('');
                          setPreviewFailed(false);
                        }}
                        title={opt.label}
                        className={`relative aspect-[4/3] rounded-sm overflow-hidden border-2 transition-colors cursor-pointer ${
                          active
                            ? 'border-[#FF6B00]'
                            : 'border-white/10 hover:border-white/35'
                        }`}
                      >
                        <img
                          src={LEAGUE_IMAGES[opt.key]}
                          alt={opt.label}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Panel Copy */}
        <div className="space-y-4 pt-2 border-t border-white/10">
          <p className="font-display italic font-bold text-xs tracking-[0.1em] uppercase text-[#D1D7E0]">
            2. News Panel and Description
          </p>

          <div>
            <label
              htmlFor="article-title"
              className="block text-xs text-[#9AA3B2] mb-1"
            >
              Headline
            </label>
            <input
              id="article-title"
              type="text"
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Write a clear headline for the paddock"
              className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="article-category"
                className="block text-xs text-[#9AA3B2] mb-1"
              >
                Category
              </label>
              <select
                id="article-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as NewsCategory)}
                className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA]"
              >
                <option value="Weekend Preview">Weekend Preview</option>
                <option value="Race Report">Race Report</option>
                <option value="Team News">Team News</option>
                <option value="Technical">Technical</option>
                <option value="Championship">Championship</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="article-author"
                className="block text-xs text-[#9AA3B2] mb-1"
              >
                Author Name
              </label>
              <input
                id="article-author"
                type="text"
                maxLength={60}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="article-excerpt"
              className="block text-xs text-[#9AA3B2] mb-1"
            >
              Short Description (shown on News cards)
            </label>
            <input
              id="article-excerpt"
              type="text"
              maxLength={320}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Write a concise summary for readers"
              className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA]"
            />
          </div>

          <div>
            <label
              htmlFor="article-body"
              className="block text-xs text-[#9AA3B2] mb-1"
            >
              Full Article Text
            </label>
            <textarea
              id="article-body"
              rows={6}
              maxLength={5000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write the full paddock report, race recap, or announcement..."
              className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA]"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#C7CEDB] cursor-pointer">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="accent-[#FF6B00] w-4 h-4 rounded-sm"
            />
            Highlight as a featured story
          </label>
        </div>

        {/* Live Card Preview */}
        <div className="space-y-2.5 pt-2 border-t border-white/10">
          <p className="font-display italic font-bold text-xs tracking-[0.1em] uppercase text-[#9AA3B2]">
            Public Card Preview
          </p>
          <div className="border border-white/12 bg-[#0A0B0E] rounded-md overflow-hidden flex flex-col sm:flex-row">
            <div className="sm:w-44 aspect-[16/10] sm:aspect-auto bg-[#12141A] shrink-0 overflow-hidden">
              <img
                src={previewSrc}
                alt="Preview thumbnail"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 min-w-0 flex-1 space-y-1.5">
              <p className="text-[11px] font-display italic font-bold tracking-[0.08em] uppercase text-[#FF6B00]">
                {category} · {authorName.trim() || 'Race Direction'}
              </p>
              <p className="font-display-italic text-xl uppercase text-[#F5F7FA] leading-snug truncate">
                {title.trim() || 'Your headline appears here'}
              </p>
              <p className="text-xs text-[#9AA3B2] line-clamp-2">
                {excerpt.trim() || 'Your short description appears here for all public visitors.'}
              </p>
            </div>
          </div>
        </div>

        {error && (
          <p className="text-xs text-[#FF6B00] font-medium" role="alert">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-[#9AA3B2] hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-[#FF6B00] text-white font-display italic font-bold text-sm tracking-[0.06em] uppercase rounded-sm hover:bg-[#E05E00] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Publishing...' : 'Publish Publicly'}
          </button>
        </div>
      </form>
    </div>
  );
}
