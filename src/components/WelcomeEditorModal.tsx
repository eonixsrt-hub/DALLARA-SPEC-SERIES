import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { Film, Image as ImageIcon, RotateCcw, Upload, X } from 'lucide-react';
import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { LEAGUE_IMAGE_OPTIONS, LEAGUE_IMAGES } from '../data/leagueData';
import { storage } from '../lib/firebase';
import { ImageKey, WelcomeConfig } from '../types/league';

const MAX_PHOTO_DATA_URL_LENGTH = 140000;
const MAX_INLINE_VIDEO_BYTES = 450 * 1024;
const MAX_VIDEO_FILE_BYTES = 25 * 1024 * 1024;

export const DEFAULT_WELCOME_CONFIG: WelcomeConfig = {
  id: 'welcome',
  heading: 'DALLARA SPEC SERIES',
  subheading: 'Season 1 · Gran Turismo 7 Super Formula SF23',
  description:
    'Two competitive tiers, equal SF23 machinery, and clean wheel-to-wheel racing every weekend. Follow live standings, calendars, race reports, and our $100M fantasy league.',
  nextLabel: 'NEXT',
  mediaType: 'image',
  imageKey: 'hero_fuji',
  imageUrl: '',
  videoUrl: '',
};

async function compressPhotoToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read photo from device.'));
      el.src = objectUrl;
    });

    const maxWidths = [1400, 1100, 880, 680];
    const qualities = [0.78, 0.66, 0.54, 0.42];
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is unavailable in this browser.');

    for (const maxW of maxWidths) {
      const scale = Math.min(1, maxW / img.width);
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(img, 0, 0, w, h);

      for (const q of qualities) {
        const dataUrl = canvas.toDataURL('image/jpeg', q);
        if (dataUrl.length <= MAX_PHOTO_DATA_URL_LENGTH) {
          return dataUrl;
        }
      }
    }
    throw new Error('Photo is too large to save. Try a different image or an HTTPS link.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function fileToDataUrl(file: File): Promise<string> {
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read video from device.'));
    reader.readAsDataURL(file);
  });
}

interface WelcomeEditorModalProps {
  open: boolean;
  config: WelcomeConfig;
  onClose: () => void;
  onSave: (
    next: Omit<WelcomeConfig, 'id' | 'updatedBy' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onReset: () => Promise<void>;
}

export function WelcomeEditorModal({
  open,
  config,
  onClose,
  onSave,
  onReset,
}: WelcomeEditorModalProps) {
  const [draft, setDraft] = useState({
    heading: config.heading,
    subheading: config.subheading,
    description: config.description,
    nextLabel: config.nextLabel,
    mediaType: config.mediaType,
    imageKey: config.imageKey,
    imageUrl: config.imageUrl,
    videoUrl: config.videoUrl,
  });
  const [pendingVideoFile, setPendingVideoFile] = useState<File | null>(null);
  const [previewVideoUrl, setPreviewVideoUrl] = useState('');
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setDraft({
        heading: config.heading,
        subheading: config.subheading,
        description: config.description,
        nextLabel: config.nextLabel,
        mediaType: config.mediaType,
        imageKey: config.imageKey,
        imageUrl: config.imageUrl,
        videoUrl: config.videoUrl,
      });
      setPendingVideoFile(null);
      setPreviewVideoUrl('');
      setError(null);
    }
    wasOpenRef.current = open;
  }, [open, config]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving && !resetting && !processingPhoto) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, saving, resetting, processingPhoto, onClose]);

  useEffect(() => {
    return () => {
      if (previewVideoUrl) {
        URL.revokeObjectURL(previewVideoUrl);
      }
    };
  }, [previewVideoUrl]);

  if (!open) return null;

  const previewImageSrc =
    draft.imageUrl.trim() || LEAGUE_IMAGES[draft.imageKey] || LEAGUE_IMAGES.hero_fuji;
  const activeVideoPreview = previewVideoUrl || draft.videoUrl.trim();

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setProcessingPhoto(true);
    try {
      const dataUrl = await compressPhotoToDataUrl(file);
      setDraft((prev) => ({ ...prev, mediaType: 'image', imageUrl: dataUrl }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process photo.');
    } finally {
      setProcessingPhoto(false);
    }
  };

  const handleVideoSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    const lowerName = file.name.toLowerCase();
    const looksLikeVideo =
      file.type.startsWith('video/') ||
      /\.(mp4|mov|webm|m4v)$/.test(lowerName);
    if (!looksLikeVideo) {
      setError('Please pick an MP4, WebM, or MOV video from your camera roll.');
      return;
    }
    if (file.size > MAX_VIDEO_FILE_BYTES) {
      setError('Video must be 25 MB or smaller.');
      return;
    }
    if (previewVideoUrl) URL.revokeObjectURL(previewVideoUrl);
    setPendingVideoFile(file);
    setPreviewVideoUrl(URL.createObjectURL(file));
    setDraft((prev) => ({ ...prev, mediaType: 'video' }));
  };

  const handleSubmit = async () => {
    setError(null);
    const heading = draft.heading.trim();
    const nextLabel = draft.nextLabel.trim() || 'NEXT';
    if (!heading) {
      setError('Please enter a heading (for example, DALLARA SPEC SERIES or DSS).');
      return;
    }

    setSaving(true);
    try {
      let finalVideoUrl = draft.videoUrl.trim();
      if (draft.mediaType === 'video' && pendingVideoFile) {
        const lowerName = pendingVideoFile.name.toLowerCase();
        const isWebm =
          pendingVideoFile.type === 'video/webm' || lowerName.endsWith('.webm');
        const isMov =
          pendingVideoFile.type === 'video/quicktime' ||
          lowerName.endsWith('.mov');
        const ext = isWebm ? 'webm' : isMov ? 'mov' : 'mp4';
        const contentType = isWebm
          ? 'video/webm'
          : isMov
            ? 'video/quicktime'
            : 'video/mp4';

        if (pendingVideoFile.size <= MAX_INLINE_VIDEO_BYTES) {
          const rawDataUrl = await fileToDataUrl(pendingVideoFile);
          const base64Part = rawDataUrl.split(',')[1] || '';
          if (!base64Part) {
            throw new Error('Could not read video clip from your device. Please try another file.');
          }
          finalVideoUrl = `data:${contentType};base64,${base64Part}`;
        } else {
          const videoRef = ref(storage, `welcomeMedia/welcome_${Date.now()}.${ext}`);
          try {
            await uploadBytes(videoRef, pendingVideoFile, { contentType });
            finalVideoUrl = await getDownloadURL(videoRef);
          } catch {
            throw new Error(
              'Videos over 450 KB need Firebase Storage switched on in your Firebase console. Try a shorter clip under 450 KB or paste an HTTPS video link.'
            );
          }
        }
      }

      const trimmedImageUrl = draft.imageUrl.trim();
      if (trimmedImageUrl) {
        if (
          !trimmedImageUrl.startsWith('https://') &&
          !trimmedImageUrl.startsWith('data:image/')
        ) {
          throw new Error('Photo link must start with https:// or be uploaded from your device.');
        }
        if (trimmedImageUrl.startsWith('https://') && trimmedImageUrl.length > 500) {
          throw new Error('Photo link must be 500 characters or shorter. Try uploading the photo directly.');
        }
      }
      if (draft.mediaType === 'video' && finalVideoUrl) {
        if (
          !finalVideoUrl.startsWith('https://') &&
          !finalVideoUrl.startsWith('data:video/')
        ) {
          throw new Error('Video link must start with https:// or be uploaded from your device.');
        }
        if (finalVideoUrl.startsWith('https://') && finalVideoUrl.length > 800) {
          throw new Error('Video link must be 800 characters or shorter.');
        }
        if (finalVideoUrl.startsWith('data:video/') && finalVideoUrl.length > 640000) {
          throw new Error('Inline video clip is too large. Try a shorter clip under 450 KB.');
        }
      }

      await onSave({
        heading: heading.slice(0, 60),
        subheading: draft.subheading.trim().slice(0, 80),
        description: draft.description.trim().slice(0, 360),
        nextLabel: nextLabel.slice(0, 24),
        mediaType: draft.mediaType,
        imageKey: draft.imageKey,
        imageUrl: trimmedImageUrl,
        videoUrl: draft.mediaType === 'video' ? finalVideoUrl : '',
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save opening page.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetClick = async () => {
    setError(null);
    setResetting(true);
    try {
      await onReset();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset opening page.');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-editor-title"
      onClick={() => !saving && !resetting && !processingPhoto && onClose()}
    >
      <div
        className="w-full max-w-2xl bg-[#12141A] border border-white/15 rounded-md shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2
              id="welcome-editor-title"
              className="font-display font-bold text-2xl text-[#F5F7FA] leading-none"
            >
              Edit Opening Page
            </h2>
            <p className="text-xs text-[#9AA3B2] mt-1">
              Saves live to Firestore so everyone opening the site sees your photo, video, and wording.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving || resetting || processingPhoto}
            aria-label="Close editor"
            className="p-1.5 text-[#9AA3B2] hover:text-white rounded-sm cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Live mini-preview */}
          <div className="relative h-52 sm:h-56 w-full rounded-sm overflow-hidden border border-white/15 bg-[#0A0B0E]">
            {draft.mediaType === 'video' && activeVideoPreview ? (
              <video
                key={activeVideoPreview}
                src={activeVideoPreview}
                poster={previewImageSrc}
                autoPlay
                muted
                loop
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={previewImageSrc}
                alt="Opening page preview"
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 dss-welcome-scrim flex flex-col items-center justify-center text-center px-5">
              {draft.subheading && (
                <p className="text-[10px] tracking-[0.2em] uppercase text-white/80 mb-1.5">
                  {draft.subheading}
                </p>
              )}
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-white leading-none tracking-tight">
                {draft.heading || 'DALLARA SPEC SERIES'}
              </p>
              {draft.description && (
                <p className="text-[11px] text-white/85 mt-2 max-w-md line-clamp-2">
                  {draft.description}
                </p>
              )}
              <span className="mt-3.5 px-5 py-1.5 bg-[#FF6B00] text-white text-[11px] font-bold uppercase tracking-[0.14em] rounded-xs">
                {draft.nextLabel || 'NEXT'}
              </span>
            </div>
          </div>

          {/* Media Picker */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#D1D7E0]">
              Background photo or video
            </p>
            <div className="inline-flex items-center gap-1 p-1 bg-[#0A0B0E] border border-white/12 rounded-sm">
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, mediaType: 'image' }))}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-sm inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  draft.mediaType === 'image'
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Photo
              </button>
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, mediaType: 'video' }))}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-sm inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  draft.mediaType === 'video'
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                Video
              </button>
            </div>

            {draft.mediaType === 'image' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="px-3.5 py-2 bg-[#1A1D25] hover:bg-[#232936] border border-white/15 text-[#F5F7FA] text-xs font-semibold rounded-sm inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5 text-[#FF6B00]" />
                    {processingPhoto
                      ? 'Optimising photo…'
                      : 'Upload photo from camera roll'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoSelect}
                      disabled={processingPhoto}
                      className="sr-only"
                    />
                  </label>
                  <select
                    aria-label="Built-in SF23 photo"
                    value={draft.imageKey}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        imageKey: e.target.value as ImageKey,
                        imageUrl: '',
                      }))
                    }
                    className="px-3 py-2 bg-[#0A0B0E] border border-white/15 text-[#F5F7FA] text-xs rounded-sm"
                  >
                    {LEAGUE_IMAGE_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        Built-in: {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="url"
                  value={draft.imageUrl.startsWith('data:') ? '' : draft.imageUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, imageUrl: e.target.value }))
                  }
                  placeholder="Or paste an https:// photo link"
                  className="w-full px-3 py-2 bg-[#0A0B0E] border border-white/15 text-[#F5F7FA] text-xs rounded-sm placeholder:text-[#6B7485]"
                />
                {draft.imageUrl.startsWith('data:') ? (
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-emerald-400">
                      Camera roll photo ready to save.
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, imageUrl: '' }))
                      }
                      className="text-[#9AA3B2] hover:text-[#F5F7FA] underline cursor-pointer"
                    >
                      Remove custom photo
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#9AA3B2]">
                    Photos from your camera roll are automatically optimised for quick loading.
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="px-3.5 py-2 bg-[#1A1D25] hover:bg-[#232936] border border-white/15 text-[#F5F7FA] text-xs font-semibold rounded-sm inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5 text-[#FF6B00]" />
                    Upload video from camera roll
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleVideoSelect}
                      className="sr-only"
                    />
                  </label>
                  <select
                    aria-label="Fallback poster photo"
                    value={draft.imageKey}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        imageKey: e.target.value as ImageKey,
                      }))
                    }
                    className="px-3 py-2 bg-[#0A0B0E] border border-white/15 text-[#F5F7FA] text-xs rounded-sm"
                  >
                    {LEAGUE_IMAGE_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        Poster: {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="url"
                  value={draft.videoUrl.startsWith('data:') ? '' : draft.videoUrl}
                  onChange={(e) => {
                    setPendingVideoFile(null);
                    if (previewVideoUrl) {
                      URL.revokeObjectURL(previewVideoUrl);
                      setPreviewVideoUrl('');
                    }
                    setDraft((prev) => ({ ...prev, videoUrl: e.target.value }));
                  }}
                  placeholder="Or paste an https:// MP4/WebM video link"
                  className="w-full px-3 py-2 bg-[#0A0B0E] border border-white/15 text-[#F5F7FA] text-xs rounded-sm placeholder:text-[#6B7485]"
                />
                {pendingVideoFile ? (
                  <p className="text-[11px] text-emerald-400">
                    Selected {pendingVideoFile.name} (
                    {(pendingVideoFile.size / 1024).toFixed(0)} KB). Loops silently behind the heading.
                  </p>
                ) : draft.videoUrl ? (
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-emerald-400">
                      Custom background video active.
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, videoUrl: '' }))
                      }
                      className="text-[#9AA3B2] hover:text-[#F5F7FA] underline cursor-pointer"
                    >
                      Remove video
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#9AA3B2]">
                    Short clips under 450 KB save directly. Larger clips (up to 25 MB) need Firebase Storage enabled.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Text fields */}
          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#9AA3B2]">Heading</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        heading: 'DALLARA SPEC SERIES',
                      }))
                    }
                    className="px-2 py-0.5 text-[10px] font-semibold bg-[#1A1D25] hover:bg-[#232936] border border-white/12 text-[#D1D7E0] rounded-sm cursor-pointer"
                  >
                    DALLARA SPEC SERIES
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, heading: 'DSS' }))
                    }
                    className="px-2 py-0.5 text-[10px] font-semibold bg-[#1A1D25] hover:bg-[#232936] border border-white/12 text-[#D1D7E0] rounded-sm cursor-pointer"
                  >
                    DSS
                  </button>
                </div>
              </div>
              <input
                type="text"
                maxLength={60}
                value={draft.heading}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, heading: e.target.value }))
                }
                placeholder="DALLARA SPEC SERIES"
                className="w-full px-3 py-2 bg-[#0A0B0E] border border-white/15 text-[#F5F7FA] text-sm rounded-sm"
              />
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#9AA3B2]">
                Small line above heading (optional)
              </span>
              <input
                type="text"
                maxLength={80}
                value={draft.subheading}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, subheading: e.target.value }))
                }
                placeholder="Season 1 · Gran Turismo 7 Super Formula SF23"
                className="w-full px-3 py-2 bg-[#0A0B0E] border border-white/15 text-[#F5F7FA] text-sm rounded-sm"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#9AA3B2]">
                Information underneath
              </span>
              <textarea
                rows={3}
                maxLength={360}
                value={draft.description}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, description: e.target.value }))
                }
                className="w-full px-3 py-2 bg-[#0A0B0E] border border-white/15 text-[#F5F7FA] text-sm rounded-sm resize-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#9AA3B2]">
                Orange button text
              </span>
              <input
                type="text"
                maxLength={24}
                value={draft.nextLabel}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, nextLabel: e.target.value }))
                }
                placeholder="NEXT"
                className="w-full px-3 py-2 bg-[#0A0B0E] border border-white/15 text-[#F5F7FA] text-sm rounded-sm"
              />
            </label>
          </div>

          {error && (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-sm px-3 py-2">
              {error}
            </p>
          )}
        </div>

        <div className="px-6 py-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={handleResetClick}
            disabled={saving || resetting}
            className="px-3.5 py-2 text-xs font-semibold text-[#9AA3B2] hover:text-[#F5F7FA] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {resetting ? 'Resetting…' : 'Reset to default'}
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving || resetting || processingPhoto}
              className="px-4 py-2 bg-[#1A1D25] hover:bg-[#232936] border border-white/15 text-[#F5F7FA] text-xs font-semibold rounded-sm cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving || resetting || processingPhoto}
              className="px-5 py-2 bg-[#FF6B00] hover:bg-[#E05E00] text-white text-xs font-semibold rounded-sm cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save Cover'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
