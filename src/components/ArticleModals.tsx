import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { Film, Image as ImageIcon, Play, Trash2, Upload, X } from 'lucide-react';
import { ChangeEvent, DragEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { storage } from '../lib/firebase';
import { ImageKey, NewsArticle, NewsCategory } from '../types/league';

const SAFE_DATA_IMAGE_RE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const SAFE_DATA_VIDEO_RE = /^data:video\/(?:mp4|webm|quicktime);base64,[A-Za-z0-9+/=]+$/;
const IMAGE_EXTENSION_RE = /\.(jpe?g|png|webp|heic|heif|gif)$/i;
const VIDEO_EXTENSION_RE = /\.(mp4|webm|mov|m4v)$/i;
const MAX_UPLOADED_TARGET_CHARS = 140000;
const MAX_RULE_DATA_URL_CHARS = 160000;
const MAX_RULE_VIDEO_DATA_URL_CHARS = 640000;
const MAX_INLINE_VIDEO_BYTES = 450 * 1024;
const MAX_INPUT_PHOTO_BYTES = 20 * 1024 * 1024;
const MAX_INPUT_VIDEO_BYTES = 25 * 1024 * 1024;
const DEFAULT_IMAGE_KEY: ImageKey = 'paddock_launch';

export function isSafeArticleImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.length <= 500 && trimmed.startsWith('https://')) return true;
  if (trimmed.length <= MAX_RULE_DATA_URL_CHARS && SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return true;
  }
  return false;
}

export function isSafeArticleVideoUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.length <= 800 && trimmed.startsWith('https://')) return true;
  if (trimmed.length <= MAX_RULE_VIDEO_DATA_URL_CHARS && SAFE_DATA_VIDEO_RE.test(trimmed)) {
    return true;
  }
  return false;
}

export function resolveArticleImage(
  article: Pick<NewsArticle, 'imageKey' | 'imageUrl'>
): string | null {
  const custom = article.imageUrl?.trim();
  if (custom && isSafeArticleImageUrl(custom)) {
    return custom;
  }
  return null;
}

export function resolveArticleVideo(
  article: Pick<NewsArticle, 'videoUrl'>
): string | null {
  const custom = article.videoUrl?.trim();
  if (custom && isSafeArticleVideoUrl(custom)) {
    return custom;
  }
  return null;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

function normalizeVideoMime(file: File): 'video/mp4' | 'video/webm' | 'video/quicktime' | null {
  const lowerType = file.type.toLowerCase();
  if (lowerType === 'video/mp4' || lowerType === 'video/x-m4v') return 'video/mp4';
  if (lowerType === 'video/webm') return 'video/webm';
  if (lowerType === 'video/quicktime') return 'video/quicktime';
  if (!lowerType || lowerType === 'application/octet-stream') {
    const name = file.name.toLowerCase();
    if (name.endsWith('.mp4') || name.endsWith('.m4v')) return 'video/mp4';
    if (name.endsWith('.webm')) return 'video/webm';
    if (name.endsWith('.mov')) return 'video/quicktime';
  }
  return null;
}

async function compressArticlePhoto(file: File): Promise<string> {
  if (file.size > MAX_INPUT_PHOTO_BYTES) {
    throw new Error('This photo is larger than 20 MB. Please choose a smaller image.');
  }
  const hasImageMime = file.type.startsWith('image/');
  const hasUnknownMime = !file.type || file.type === 'application/octet-stream';
  const hasImageExt = hasUnknownMime && IMAGE_EXTENSION_RE.test(file.name);
  if (!hasImageMime && !hasImageExt) {
    throw new Error('Please choose a photo file (JPEG, PNG, or WebP).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error('Could not open that photo. Try a JPEG, PNG, or WebP image.'));
      el.src = objectUrl;
    });

    if (!img.naturalWidth || !img.naturalHeight) {
      throw new Error('Could not read image dimensions. Please try another photo.');
    }

    const maxEdge = Math.max(img.naturalWidth, img.naturalHeight);
    const maxDimensions = [1200, 1000, 840, 680, 520];
    const qualities = [0.78, 0.68, 0.56, 0.45];
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Your browser could not process this photo.');
    }

    for (const maxDim of maxDimensions) {
      const scale = Math.min(1, maxDim / maxEdge);
      const width = Math.max(1, Math.round(img.naturalWidth * scale));
      const height = Math.max(1, Math.round(img.naturalHeight * scale));
      canvas.width = width;
      canvas.height = height;

      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      for (const quality of qualities) {
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (
          dataUrl.length <= MAX_UPLOADED_TARGET_CHARS &&
          SAFE_DATA_IMAGE_RE.test(dataUrl)
        ) {
          return dataUrl;
        }
      }
    }

    throw new Error('This photo is too detailed to save cleanly. Try cropping it or choosing another photo.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function extractVideoPoster(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const poster = await new Promise<string>((resolve) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.muted = true;
      video.playsInline = true;

      let settled = false;
      const finish = (value: string) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        video.removeAttribute('src');
        video.load();
        resolve(value);
      };

      const timer = window.setTimeout(() => finish(''), 4000);

      video.onerror = () => finish('');

      video.onloadedmetadata = () => {
        const targetTime =
          Number.isFinite(video.duration) && video.duration > 0.6
            ? 0.4
            : 0;
        try {
          video.currentTime = targetTime;
        } catch {
          finish('');
        }
      };

      video.onseeked = () => {
        try {
          const vw = video.videoWidth;
          const vh = video.videoHeight;
          if (!vw || !vh) {
            finish('');
            return;
          }
          const maxEdge = Math.max(vw, vh);
          const scale = Math.min(1, 900 / maxEdge);
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(vw * scale));
          canvas.height = Math.max(1, Math.round(vh * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            finish('');
            return;
          }
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          for (const q of [0.74, 0.58, 0.44]) {
            const dataUrl = canvas.toDataURL('image/jpeg', q);
            if (
              dataUrl.length <= MAX_UPLOADED_TARGET_CHARS &&
              SAFE_DATA_IMAGE_RE.test(dataUrl)
            ) {
              finish(dataUrl);
              return;
            }
          }
          finish('');
        } catch {
          finish('');
        }
      };

      video.src = objectUrl;
    });
    return poster;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ArticleImagePlaceholder({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      data-keep-dark="true"
      className={`w-full h-full flex flex-col items-center justify-center bg-[#0E1015] ${className}`}
    >
      <img
        src="/assets/aistudio/IMG_3273_c3d594b9.webp"
        alt=""
        aria-hidden="true"
        className={`${compact ? 'w-12 h-12' : 'w-20 h-20'} object-contain opacity-65 select-none`}
      />
      {!compact && (
        <span className="font-display font-bold text-[10px] tracking-[0.16em] uppercase text-[#9AA3B2] mt-2">
          Dallara Spec Series
        </span>
      )}
    </div>
  );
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
  const [videoFailed, setVideoFailed] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    setImgFailed(false);
    setVideoFailed(false);
    setDeleting(false);
    setDeleteError('');
  }, [article?.id, article?.imageUrl, article?.videoUrl]);

  useEffect(() => {
    if (!article) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [article, deleting, onClose]);

  if (!article) return null;
  const paragraphs = article.body.split('\n').filter((p) => p.trim().length > 0);
  const canDelete = isAdmin && article.authorId !== 'system' && Boolean(onDelete);
  const resolvedHero = resolveArticleImage(article);
  const resolvedVideo = resolveArticleVideo(article);
  const showVideo = Boolean(resolvedVideo && !videoFailed);
  const showHeroImage = Boolean(resolvedHero && !imgFailed);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={article.title}
      onClick={() => !deleting && onClose()}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#13161D] border border-white/12 rounded-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 sm:px-8 pt-5 pb-4 flex items-center justify-between border-b border-white/8 sticky top-0 bg-[#13161D] z-10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA3B2]">
            <span className="text-[#FF6B00] font-semibold">
              {article.category}
            </span>
            {showVideo && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#F5F7FA] font-medium">
                  <Film className="w-3.5 h-3.5 text-[#FF6B00]" />
                  Video
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{article.publishedDateLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{article.readMinutes} min read</span>
            <span aria-hidden="true">·</span>
            <span>{article.authorName}</span>
          </div>
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            aria-label="Close article"
            className="p-2 text-[#9AA3B2] hover:text-white rounded-sm cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="w-full aspect-[16/9] bg-[#0A0B0E] overflow-hidden border-b border-white/10">
          {showVideo ? (
            <video
              src={resolvedVideo!}
              poster={showHeroImage ? resolvedHero! : undefined}
              controls
              playsInline
              preload="metadata"
              onError={() => setVideoFailed(true)}
              className="w-full h-full object-contain bg-black"
            />
          ) : showHeroImage ? (
            <img
              src={resolvedHero!}
              alt={article.title}
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <ArticleImagePlaceholder />
          )}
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
            <div className="mt-8 pt-5 border-t border-white/10 space-y-2.5">
              {deleteError && (
                <p className="text-xs text-[#FF6B00] text-right" role="alert">
                  {deleteError}
                </p>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={async () => {
                    setDeleteError('');
                    setDeleting(true);
                    try {
                      await onDelete?.(article.id);
                      onClose();
                    } catch {
                      setDeleteError('Could not delete this article right now. Please try again.');
                    } finally {
                      setDeleting(false);
                    }
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#FF6B00] border border-[#FF6B00]/30 rounded-sm hover:bg-[#FF6B00]/10 disabled:opacity-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {deleting ? 'Deleting…' : 'Delete Article'}
                </button>
              </div>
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
    videoUrl?: string;
    mediaType?: 'image' | 'video';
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
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  const [mediaMode, setMediaMode] = useState<'image' | 'video'>('image');
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<NewsCategory>('Team News');

  const [uploadedPhotoDataUrl, setUploadedPhotoDataUrl] = useState('');
  const [uploadedPhotoName, setUploadedPhotoName] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [selectedVideoFile, setSelectedVideoFile] = useState<File | null>(null);
  const [selectedVideoPreviewUrl, setSelectedVideoPreviewUrl] = useState('');
  const [videoPosterDataUrl, setVideoPosterDataUrl] = useState('');
  const [preparingVideo, setPreparingVideo] = useState(false);

  const [isDraggingMedia, setIsDraggingMedia] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);
  const [authorName, setAuthorName] = useState(defaultAuthor);
  const [featured, setFeatured] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingLabel, setSavingLabel] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (selectedVideoPreviewUrl) {
        URL.revokeObjectURL(selectedVideoPreviewUrl);
      }
    };
  }, [selectedVideoPreviewUrl]);

  useEffect(() => {
    if (open) {
      setAuthorName(defaultAuthor || 'Race Direction');
      setPreviewFailed(false);
      setIsDraggingMedia(false);
      setUploadError('');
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

  const isBusyMedia = uploadingPhoto || preparingVideo;
  const activePreviewImg =
    mediaMode === 'video'
      ? videoPosterDataUrl
      : uploadedPhotoDataUrl && !previewFailed
        ? uploadedPhotoDataUrl
        : '';

  const processSelectedPhoto = async (file: File) => {
    setUploadError('');
    setError('');
    setUploadingPhoto(true);
    try {
      const dataUrl = await compressArticlePhoto(file);
      setUploadedPhotoDataUrl(dataUrl);
      setUploadedPhotoName(file.name);
      setPreviewFailed(false);
      setMediaMode('image');
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Could not load that photo. Please try another file.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const processSelectedVideo = async (file: File) => {
    setUploadError('');
    setError('');
    if (file.size > MAX_INPUT_VIDEO_BYTES) {
      setUploadError('This video is larger than 25 MB. Please trim it or choose a smaller clip.');
      return;
    }
    const normalizedMime = normalizeVideoMime(file);
    const hasVideoExt = VIDEO_EXTENSION_RE.test(file.name);
    if (!normalizedMime && !hasVideoExt) {
      setUploadError('Please choose an MP4, WebM, or MOV video file.');
      return;
    }

    setPreparingVideo(true);
    try {
      const poster = await extractVideoPoster(file);
      if (selectedVideoPreviewUrl) {
        URL.revokeObjectURL(selectedVideoPreviewUrl);
      }
      const nextUrl = URL.createObjectURL(file);
      setSelectedVideoFile(file);
      setSelectedVideoPreviewUrl(nextUrl);
      setVideoPosterDataUrl(poster);
      setMediaMode('video');
    } catch {
      setUploadError('Could not prepare that video. Try an MP4, WebM, or MOV file.');
    } finally {
      setPreparingVideo(false);
    }
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processSelectedPhoto(file);
    e.target.value = '';
  };

  const handleVideoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processSelectedVideo(file);
    e.target.value = '';
  };

  const handleMediaDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingMedia(false);
    if (isBusyMedia) return;
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (file.type.startsWith('video/') || VIDEO_EXTENSION_RE.test(file.name)) {
      await processSelectedVideo(file);
    } else {
      await processSelectedPhoto(file);
    }
  };

  const handleRemovePhoto = () => {
    setUploadedPhotoDataUrl('');
    setUploadedPhotoName('');
    setUploadError('');
    setPreviewFailed(false);
    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  const handleRemoveVideo = () => {
    if (selectedVideoPreviewUrl) {
      URL.revokeObjectURL(selectedVideoPreviewUrl);
    }
    setSelectedVideoFile(null);
    setSelectedVideoPreviewUrl('');
    setVideoPosterDataUrl('');
    setUploadError('');
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  const resetForm = () => {
    setTitle('');
    setExcerpt('');
    setBody('');
    setCategory('Team News');
    setMediaMode('image');
    setUploadedPhotoDataUrl('');
    setUploadedPhotoName('');
    if (selectedVideoPreviewUrl) {
      URL.revokeObjectURL(selectedVideoPreviewUrl);
    }
    setSelectedVideoFile(null);
    setSelectedVideoPreviewUrl('');
    setVideoPosterDataUrl('');
    setIsDraggingMedia(false);
    setUploadError('');
    setPreviewFailed(false);
    setFeatured(false);
    if (photoInputRef.current) photoInputRef.current.value = '';
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (isBusyMedia) {
      setError('Please wait for your media to finish preparing.');
      return;
    }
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
    setSavingLabel('Publishing…');
    try {
      let finalImageUrl = uploadedPhotoDataUrl;
      let finalVideoUrl = '';
      let finalMediaType: 'image' | 'video' = 'image';

      if (mediaMode === 'video' && selectedVideoFile) {
        finalMediaType = 'video';
        if (videoPosterDataUrl && isSafeArticleImageUrl(videoPosterDataUrl)) {
          finalImageUrl = videoPosterDataUrl;
        }
        const normalizedMime = normalizeVideoMime(selectedVideoFile) || 'video/mp4';

        if (selectedVideoFile.size <= MAX_INLINE_VIDEO_BYTES) {
          setSavingLabel('Saving video clip…');
          const rawDataUrl = await readFileAsDataUrl(selectedVideoFile);
          const normalizedDataUrl = rawDataUrl.replace(
            /^data:[^;]+;base64,/,
            `data:${normalizedMime};base64,`
          );
          if (!isSafeArticleVideoUrl(normalizedDataUrl)) {
            throw new Error('This video clip is slightly too large for inline saving. Please trim it slightly and try again.');
          }
          finalVideoUrl = normalizedDataUrl;
        } else {
          setSavingLabel('Uploading video…');
          const safeExt =
            normalizedMime === 'video/webm'
              ? 'webm'
              : normalizedMime === 'video/quicktime'
                ? 'mov'
                : 'mp4';
          const videoRef = ref(storage, `newsVideos/${id}.${safeExt}`);
          try {
            await uploadBytes(videoRef, selectedVideoFile, {
              contentType: normalizedMime,
            });
            finalVideoUrl = await getDownloadURL(videoRef);
          } catch {
            throw new Error(
              'Clips over 450 KB need Firebase Storage enabled in your project console. Try a shorter clip under 450 KB or ask the owner to enable Storage.'
            );
          }
        }
      } else if (finalImageUrl && !isSafeArticleImageUrl(finalImageUrl)) {
        throw new Error('Please upload a valid JPEG, PNG, or WebP photo.');
      }

      setSavingLabel('Publishing…');
      await onPublish({
        id,
        title: title.trim(),
        excerpt: excerpt.trim(),
        body: body.trim(),
        category,
        authorName: cleanAuthor,
        imageKey: DEFAULT_IMAGE_KEY,
        ...(finalImageUrl ? { imageUrl: finalImageUrl } : {}),
        ...(finalVideoUrl ? { videoUrl: finalVideoUrl } : {}),
        mediaType: finalMediaType,
        status: 'published',
        featured,
        readMinutes: Math.max(
          1,
          Math.min(30, Math.round(body.trim().split(/\s+/).length / 180) || 2)
        ),
        publishedDateLabel: `${dd}/${mm}/${yy}`,
      });
      resetForm();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Unable to publish article. Check your editor permissions and try again.'
      );
    } finally {
      setSaving(false);
      setSavingLabel('');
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
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#13161D] border border-white/12 rounded-sm p-6 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-white/10 pb-3.5 gap-3">
          <div>
            <p className="font-mono-num text-[11px] font-semibold tracking-[0.12em] uppercase text-[#FF6B00]">
              Editors Only
            </p>
            <h2 className="font-display font-bold text-3xl text-[#F5F7FA] mt-0.5 leading-none">
              Publish News Story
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

        {/* Cover Photo or Video Upload */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {mediaMode === 'video' ? (
                <Film className="w-4 h-4 text-[#FF6B00]" />
              ) : (
                <ImageIcon className="w-4 h-4 text-[#FF6B00]" />
              )}
              <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#D1D7E0]">
                1. Cover Photo or Video
              </span>
            </div>

            <div className="inline-flex items-center bg-[#0A0B0E] border border-white/12 rounded-sm p-0.5">
              <button
                type="button"
                onClick={() => {
                  setMediaMode('image');
                  setUploadError('');
                }}
                className={`px-3 py-1 text-xs font-semibold rounded-[2px] inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  mediaMode === 'image'
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Photo
              </button>
              <button
                type="button"
                onClick={() => {
                  setMediaMode('video');
                  setUploadError('');
                }}
                className={`px-3 py-1 text-xs font-semibold rounded-[2px] inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  mediaMode === 'video'
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                Video
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div
              role="button"
              tabIndex={0}
              aria-label={
                mediaMode === 'video'
                  ? 'Upload video from phone or device'
                  : 'Upload cover photo from phone or device'
              }
              onClick={() => {
                if (isBusyMedia) return;
                if (mediaMode === 'video') {
                  videoInputRef.current?.click();
                } else {
                  photoInputRef.current?.click();
                }
              }}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !isBusyMedia) {
                  e.preventDefault();
                  if (mediaMode === 'video') {
                    videoInputRef.current?.click();
                  } else {
                    photoInputRef.current?.click();
                  }
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (!isDraggingMedia) setIsDraggingMedia(true);
              }}
              onDragLeave={() => setIsDraggingMedia(false)}
              onDrop={handleMediaDrop}
              className={`sm:col-span-5 aspect-[16/10] bg-[#0A0B0E] border rounded-sm overflow-hidden cursor-pointer transition-colors relative ${
                isDraggingMedia
                  ? 'border-[#FF6B00]'
                  : 'border-white/12 hover:border-[#FF6B00]/60'
              }`}
            >
              {mediaMode === 'video' && selectedVideoPreviewUrl ? (
                <video
                  src={selectedVideoPreviewUrl}
                  poster={videoPosterDataUrl || undefined}
                  controls
                  playsInline
                  muted
                  onClick={(e) => e.stopPropagation()}
                  className="w-full h-full object-contain bg-black"
                />
              ) : activePreviewImg ? (
                <img
                  src={activePreviewImg}
                  alt="Cover preview"
                  onError={() => setPreviewFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <ArticleImagePlaceholder compact />
              )}
            </div>

            <div className="sm:col-span-7 space-y-3">
              <input
                ref={photoInputRef}
                id="article-photo-upload"
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="sr-only"
              />
              <input
                ref={videoInputRef}
                id="article-video-upload"
                type="file"
                accept="video/*"
                onChange={handleVideoUpload}
                className="sr-only"
              />

              {mediaMode === 'image' ? (
                <>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={isBusyMedia}
                      onClick={() => photoInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FF6B00] hover:bg-[#E05E00] disabled:opacity-60 text-white text-xs font-semibold rounded-sm transition-colors cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      {uploadingPhoto
                        ? 'Preparing photo…'
                        : uploadedPhotoDataUrl
                          ? 'Change photo'
                          : 'Upload photo from device'}
                    </button>

                    {uploadedPhotoDataUrl && (
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-[#0B0D11] border border-white/15 hover:border-[#FF6B00]/60 text-xs font-semibold text-[#D1D7E0] rounded-sm transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    )}
                  </div>

                  <p className="text-[11px] text-[#9AA3B2] leading-relaxed">
                    Pick a photo from your device gallery, camera, or files (JPEG, PNG, or WebP). Images are resized automatically so stories load quickly.
                  </p>

                  {uploadedPhotoDataUrl && uploadedPhotoName && (
                    <p className="text-[11px] text-[#D1D7E0] truncate">
                      Selected: <span className="font-medium">{uploadedPhotoName}</span>
                    </p>
                  )}
                </>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={isBusyMedia}
                      onClick={() => videoInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FF6B00] hover:bg-[#E05E00] disabled:opacity-60 text-white text-xs font-semibold rounded-sm transition-colors cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      {preparingVideo
                        ? 'Preparing video…'
                        : selectedVideoFile
                          ? 'Change video'
                          : 'Upload video from device'}
                    </button>

                    {selectedVideoFile && (
                      <button
                        type="button"
                        onClick={handleRemoveVideo}
                        className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-[#0B0D11] border border-white/15 hover:border-[#FF6B00]/60 text-xs font-semibold text-[#D1D7E0] rounded-sm transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    )}
                  </div>

                  <p className="text-[11px] text-[#9AA3B2] leading-relaxed">
                    Choose an MP4, WebM, or MOV clip from your phone or computer (max 25 MB). A cover thumbnail is captured automatically for the swipe carousel.
                  </p>

                  {selectedVideoFile && (
                    <p className="text-[11px] text-[#D1D7E0] truncate">
                      Selected: <span className="font-medium">{selectedVideoFile.name}</span>{' '}
                      <span className="text-[#9AA3B2]">({formatFileSize(selectedVideoFile.size)})</span>
                    </p>
                  )}
                </>
              )}

              {uploadError && (
                <p className="text-[11px] text-[#FF6B00]" role="alert">
                  {uploadError}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Story Copy */}
        <div className="space-y-4 pt-2 border-t border-white/10">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#D1D7E0]">
            2. Story Details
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
              className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-sm text-sm text-[#F5F7FA]"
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
                className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-sm text-sm text-[#F5F7FA]"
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
                className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-sm text-sm text-[#F5F7FA]"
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
              className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-sm text-sm text-[#F5F7FA]"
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
              placeholder="Write the full paddock report, race recap, or announcement…"
              className="w-full px-3 py-2 bg-[#0B0D11] border border-white/15 rounded-sm text-sm text-[#F5F7FA]"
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
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#9AA3B2]">
            Carousel Card Preview
          </p>
          <div className="border border-white/12 bg-[#0A0B0E] rounded-sm overflow-hidden flex flex-col sm:flex-row">
            <div className="relative sm:w-44 aspect-[16/10] sm:aspect-auto bg-[#12141A] shrink-0 overflow-hidden">
              {activePreviewImg ? (
                <img
                  src={activePreviewImg}
                  alt="Preview thumbnail"
                  className="w-full h-full object-cover"
                />
              ) : (
                <ArticleImagePlaceholder compact />
              )}
              {mediaMode === 'video' && selectedVideoFile && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center bg-black/35"
                >
                  <span className="w-9 h-9 rounded-full bg-[#FF6B00] text-white flex items-center justify-center shadow-lg">
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </span>
                </span>
              )}
            </div>
            <div className="p-4 min-w-0 flex-1 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#FF6B00]">
                {category} · {authorName.trim() || 'Race Direction'}
              </p>
              <p className="font-display font-bold text-xl text-[#F5F7FA] leading-snug truncate">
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
            disabled={saving || isBusyMedia}
            className="px-6 py-2.5 bg-[#FF6B00] text-white text-sm font-semibold rounded-sm hover:bg-[#E05E00] disabled:opacity-60 cursor-pointer"
          >
            {saving ? savingLabel || 'Publishing…' : 'Publish story'}
          </button>
        </div>
      </form>
    </div>
  );
}
