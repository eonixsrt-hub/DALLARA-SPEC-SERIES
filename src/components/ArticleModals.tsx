import { Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { ImageKey, NewsArticle, NewsCategory } from '../types/league';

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
  if (!article) return null;
  const paragraphs = article.body.split('\n').filter((p) => p.trim().length > 0);
  const canDelete = isAdmin && article.authorId !== 'system' && Boolean(onDelete);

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
        <div className="px-6 sm:px-8 pt-6 flex items-center justify-between border-b border-white/8 pb-4">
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
  onClose: () => void;
  onPublish: (data: {
    id: string;
    title: string;
    excerpt: string;
    body: string;
    category: NewsCategory;
    authorName: string;
    imageKey: ImageKey;
    status: 'published' | 'draft';
    featured: boolean;
    readMinutes: number;
    publishedDateLabel: string;
  }) => Promise<void>;
}

export function ArticleComposerModal({
  open,
  onClose,
  onPublish,
}: ArticleComposerModalProps) {
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<NewsCategory>('Team News');
  const imageKey: ImageKey = 'paddock_launch';
  const [authorName, setAuthorName] = useState('Race Direction');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 4) {
      setError('Title must be at least 4 characters.');
      return;
    }
    if (excerpt.trim().length < 10) {
      setError('Excerpt must be at least 10 characters.');
      return;
    }
    if (body.trim().length < 20) {
      setError('Article body must be at least 20 characters.');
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
        authorName: authorName.trim() || 'Race Direction',
        imageKey,
        status: 'published',
        featured: false,
        readMinutes: Math.max(1, Math.min(30, Math.round(body.trim().split(/\s+/).length / 180) || 2)),
        publishedDateLabel: `${dd}/${mm}/${yy}`,
      });
      setTitle('');
      setExcerpt('');
      setBody('');
      onClose();
    } catch {
      setError('Unable to publish article. Check admin permissions.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Publish news article"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#13161D] border border-white/12 rounded-lg p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2 className="font-display text-3xl font-bold text-[#F5F7FA]">
            Publish News Bulletin
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close composer"
            className="p-1.5 text-[#9AA3B2] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs text-[#9AA3B2] mb-1">Title</label>
            <input
              type="text"
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Headline for the paddock"
              className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#9AA3B2] mb-1">
                Category
              </label>
              <select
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
              <label className="block text-xs text-[#9AA3B2] mb-1">Author</label>
              <input
                type="text"
                maxLength={60}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#9AA3B2] mb-1">Excerpt</label>
            <input
              type="text"
              maxLength={320}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Short 1-line summary shown on cards"
              className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#9AA3B2] mb-1">Body</label>
            <textarea
              rows={6}
              maxLength={5000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write the full paddock report..."
              className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA]"
            />
          </div>
        </div>

        {error && <p className="text-xs text-[#FF6B00]">{error}</p>}

        <div className="flex justify-end gap-3 pt-2">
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
            className="px-5 py-2.5 bg-[#FF6B00] text-white text-sm font-semibold rounded-md hover:bg-[#E05E00] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Publishing...' : 'Publish Article'}
          </button>
        </div>
      </form>
    </div>
  );
}
