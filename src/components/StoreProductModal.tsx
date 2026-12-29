import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { StoreCategory, StoreProduct } from '../types/league';

export interface SaveStoreProductInput {
  id: string;
  title: string;
  description: string;
  category: StoreCategory;
  productUrl: string;
  photos: string[];
  priceEur?: number;
  active: boolean;
}

const MAX_PHOTOS = 3;
const MAX_DESC_LENGTH = 1200;
const MAX_DATA_URL_LENGTH = 155000; // safely below 160,000 in firestore.rules

function isValidHttpsUrl(raw: string, maxLen = 500): boolean {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('https://') || trimmed.length > maxLen) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

async function compressImageToDataUrl(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Please choose a JPEG, PNG, or WebP image.');
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image.'));
      el.src = bitmapUrl;
    });

    const maxSizes = [800, 640, 480, 360];
    const qualities = [0.82, 0.7, 0.56, 0.44];

    for (const maxSize of maxSizes) {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height, 1));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Could not prepare image encoder.');
      }
      // Fill dark neutral background behind transparent PNGs before JPEG export
      ctx.fillStyle = '#0A0B0E';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      for (const quality of qualities) {
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
          return dataUrl;
        }
      }
    }

    throw new Error('Image is still too large after compression. Try a smaller photo.');
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

interface StoreProductModalProps {
  open: boolean;
  editingProduct: StoreProduct | null;
  onClose: () => void;
  onSave: (payload: SaveStoreProductInput) => Promise<void>;
}

export function StoreProductModal({
  open,
  editingProduct,
  onClose,
  onSave,
}: StoreProductModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<StoreCategory>('clothing');
  const [productUrl, setProductUrl] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [active, setActive] = useState(true);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingProduct) {
      setTitle(editingProduct.title);
      setCategory(editingProduct.category);
      setProductUrl(editingProduct.productUrl);
      setPriceInput(
        typeof editingProduct.priceEur === 'number' && Number.isFinite(editingProduct.priceEur)
          ? String(editingProduct.priceEur)
          : ''
      );
      setDescription(editingProduct.description);
      setPhotos(editingProduct.photos.slice(0, MAX_PHOTOS));
      setActive(editingProduct.active);
    } else {
      setTitle('');
      setCategory('clothing');
      setProductUrl('');
      setPriceInput('');
      setDescription('');
      setPhotos([]);
      setActive(true);
    }
    setPhotoUrlInput('');
    setError(null);
    setUploading(false);
    setSaving(false);
  }, [open, editingProduct]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving && !uploading) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, saving, uploading, onClose]);

  if (!open) return null;

  const busy = saving || uploading;
  const parsedPrice = priceInput.trim() === '' ? undefined : Number(priceInput);
  const validPreviewPrice =
    typeof parsedPrice === 'number' && Number.isFinite(parsedPrice) && parsedPrice > 0 && parsedPrice <= 5000
      ? parsedPrice
      : null;

  const handleUploadFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = MAX_PHOTOS - photos.length;
    if (remainingSlots <= 0) {
      setError(`Maximum of ${MAX_PHOTOS} photos reached. Remove a photo to add another.`);
      return;
    }

    const chosen = files.slice(0, remainingSlots);
    setUploading(true);
    setError(null);

    try {
      const uploaded: string[] = [];
      for (const file of chosen) {
        const compressed = await compressImageToDataUrl(file);
        uploaded.push(compressed);
      }
      setPhotos((prev) => [...prev, ...uploaded].slice(0, MAX_PHOTOS));
      if (files.length > remainingSlots) {
        setError(`Only the first ${remainingSlots} photo${remainingSlots === 1 ? '' : 's'} fitted (max ${MAX_PHOTOS} per product).`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process the selected photo.');
    } finally {
      setUploading(false);
    }
  };

  const handleAddPhotoUrl = () => {
    const trimmed = photoUrlInput.trim();
    if (!trimmed) return;
    if (photos.length >= MAX_PHOTOS) {
      setError(`Maximum of ${MAX_PHOTOS} photos reached.`);
      return;
    }
    if (!isValidHttpsUrl(trimmed, 500)) {
      setError('Image link must be a valid https:// URL (500 characters max).');
      return;
    }
    if (photos.includes(trimmed)) {
      setError('That image link is already added.');
      return;
    }
    setPhotos((prev) => [...prev, trimmed]);
    setPhotoUrlInput('');
    setError(null);
  };

  const movePhoto = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= photos.length) return;
    setPhotos((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    setError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;

    const cleanTitle = title.trim();
    const cleanUrl = productUrl.trim();
    const cleanDesc = description.trim();

    if (cleanTitle.length < 2 || cleanTitle.length > 100) {
      setError('Product title must be between 2 and 100 characters.');
      return;
    }
    if (!isValidHttpsUrl(cleanUrl, 500) || cleanUrl.length < 10) {
      setError('Please enter a valid https:// product link (10–500 characters).');
      return;
    }
    if (photos.length < 1 || photos.length > MAX_PHOTOS) {
      setError(`Please add between 1 and ${MAX_PHOTOS} product photos.`);
      return;
    }
    if (cleanDesc.length > MAX_DESC_LENGTH) {
      setError(`Description must be ${MAX_DESC_LENGTH} characters or fewer.`);
      return;
    }
    if (priceInput.trim() !== '') {
      if (parsedPrice === undefined || !Number.isFinite(parsedPrice) || parsedPrice < 0 || parsedPrice > 5000) {
        setError('Price must be between €0 and €5,000, or left blank.');
        return;
      }
    }

    setSaving(true);
    setError(null);

    try {
      const id =
        editingProduct?.id ??
        `prod_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      const payload: SaveStoreProductInput = {
        id,
        title: cleanTitle,
        description: cleanDesc,
        category,
        productUrl: cleanUrl,
        photos: photos.slice(0, MAX_PHOTOS),
        active,
        ...(priceInput.trim() !== '' && parsedPrice !== undefined
          ? { priceEur: Math.round(parsedPrice * 100) / 100 }
          : {}),
      };

      await onSave(payload);
      onClose();
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      if (rawMsg.startsWith('{') && rawMsg.includes('operationType')) {
        setError(
          'Could not save this product right now. Make sure you are signed in with a verified editor account and online.'
        );
      } else {
        setError(
          rawMsg || 'Could not save this product. Please try again.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="store-product-modal-title"
    >
      <div className="w-full max-w-2xl bg-[#12141A] border border-white/15 rounded-md overflow-hidden shadow-2xl my-auto">
        <div className="h-1 w-full bg-gradient-to-r from-[#FF6B00] via-[#FF8C33] to-transparent" />

        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-white/10">
          <div>
            <p className="font-display italic font-bold text-[11px] uppercase tracking-[0.14em] text-[#FF6B00]">
              Editor Shop Manager
            </p>
            <h2
              id="store-product-modal-title"
              className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA] leading-tight mt-0.5"
            >
              {editingProduct ? 'Edit Product' : 'Add Product'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close product editor"
            className="p-2 rounded-sm border border-white/10 text-[#9AA3B2] hover:text-[#F5F7FA] hover:border-white/25 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5 max-h-[82vh] overflow-y-auto">
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-sm bg-red-500/10 border border-red-500/35 text-xs text-red-200 leading-relaxed">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Title & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="block font-display italic font-bold text-xs uppercase tracking-[0.08em] text-[#9AA3B2]">
                Product Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
                placeholder="e.g. DSS Team Hoodie"
                className="w-full px-3 py-2.5 bg-[#0A0B0E] border border-white/15 rounded-sm text-sm text-[#F5F7FA] placeholder-[#5A6272] focus:outline-none focus:border-[#FF6B00]"
                disabled={busy}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-display italic font-bold text-xs uppercase tracking-[0.08em] text-[#9AA3B2]">
                Category *
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#0A0B0E] border border-white/15 rounded-sm">
                <button
                  type="button"
                  onClick={() => setCategory('clothing')}
                  disabled={busy}
                  className={`py-1.5 font-display italic font-bold text-[11px] uppercase rounded-sm transition-colors cursor-pointer ${
                    category === 'clothing'
                      ? 'bg-[#FF6B00] text-white'
                      : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                  }`}
                >
                  Clothing
                </button>
                <button
                  type="button"
                  onClick={() => setCategory('accessories')}
                  disabled={busy}
                  className={`py-1.5 font-display italic font-bold text-[11px] uppercase rounded-sm transition-colors cursor-pointer ${
                    category === 'accessories'
                      ? 'bg-[#FF6B00] text-white'
                      : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                  }`}
                >
                  Accessories
                </button>
              </div>
            </div>
          </div>

          {/* Photos (up to 3 max) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-display italic font-bold text-xs uppercase tracking-[0.08em] text-[#9AA3B2] flex items-center gap-1.5">
                <ImagePlus className="w-3.5 h-3.5 text-[#FF6B00]" />
                Photo Slide (Up to {MAX_PHOTOS} max) *
              </label>
              <span className="font-mono text-[11px] text-[#9AA3B2]">
                {photos.length} / {MAX_PHOTOS} photos
              </span>
            </div>

            {photos.length > 0 && (
              <div className="grid grid-cols-3 gap-2.5">
                {photos.map((src, idx) => (
                  <div
                    key={`${idx}-${src.slice(0, 28)}`}
                    className="border border-white/12 rounded-sm overflow-hidden bg-[#0A0B0E]"
                    data-keep-dark
                  >
                    <div className="relative aspect-[4/3] bg-[#0A0B0E]" data-keep-dark>
                      <img
                        src={src}
                        alt={`Product slide ${idx + 1}`}
                        className="w-full h-full object-contain"
                      />
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-sm bg-black/80 text-[10px] font-mono text-white border border-white/15">
                        #{idx + 1}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1 px-1.5 py-1 border-t border-white/10 bg-[#12141A]">
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => movePhoto(idx, -1)}
                          disabled={idx === 0 || busy}
                          aria-label="Move photo left"
                          className="p-1 text-[#9AA3B2] hover:text-[#F5F7FA] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => movePhoto(idx, 1)}
                          disabled={idx === photos.length - 1 || busy}
                          aria-label="Move photo right"
                          className="p-1 text-[#9AA3B2] hover:text-[#F5F7FA] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removePhoto(idx)}
                        disabled={busy}
                        aria-label={`Remove photo ${idx + 1}`}
                        className="p-1 text-red-400 hover:text-red-300 cursor-pointer disabled:opacity-40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={handleUploadFiles}
                disabled={busy || photos.length >= MAX_PHOTOS}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={busy || photos.length >= MAX_PHOTOS}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 bg-[#0A0B0E] border border-[#FF6B00]/50 hover:border-[#FF6B00] text-[#FF8C33] rounded-sm font-display italic font-bold text-xs uppercase tracking-[0.06em] transition-colors whitespace-nowrap disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                {uploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                {uploading ? 'Optimising…' : 'Upload from Photos'}
              </button>

              <div className="flex flex-1 gap-1.5">
                <input
                  type="url"
                  value={photoUrlInput}
                  onChange={(e) => setPhotoUrlInput(e.target.value)}
                  placeholder="Or paste https:// image URL…"
                  disabled={busy || photos.length >= MAX_PHOTOS}
                  className="flex-1 min-w-0 px-3 py-2 bg-[#0A0B0E] border border-white/15 rounded-sm text-xs text-[#F5F7FA] placeholder-[#5A6272] focus:outline-none focus:border-[#FF6B00] disabled:opacity-40"
                />
                <button
                  type="button"
                  onClick={handleAddPhotoUrl}
                  disabled={busy || photos.length >= MAX_PHOTOS || !photoUrlInput.trim()}
                  className="inline-flex items-center gap-1 px-3 py-2 bg-white/8 hover:bg-white/14 border border-white/15 rounded-sm text-xs font-semibold text-[#F5F7FA] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
            </div>
            <p className="text-[11px] text-[#6B7485]">
              Upload JPEG, PNG, or WebP from your photos (automatically optimised) or add direct https:// image links. Use arrows to reorder slides.
            </p>
          </div>

          {/* Product Link */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="font-display italic font-bold text-xs uppercase tracking-[0.08em] text-[#9AA3B2] flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-[#FF6B00]" />
                Product Link (Shown Underneath Slide) *
              </label>
              <input
                type="url"
                value={productUrl}
                onChange={(e) => setProductUrl(e.target.value)}
                maxLength={500}
                placeholder="https://yourshop.example/product/dss-hoodie"
                className="w-full px-3 py-2.5 bg-[#0A0B0E] border border-white/15 rounded-sm text-sm text-[#F5F7FA] placeholder-[#5A6272] focus:outline-none focus:border-[#FF6B00]"
                disabled={busy}
              />
              {isValidHttpsUrl(productUrl, 500) && (
                <a
                  href={productUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-[#FF8C33] hover:underline"
                >
                  Test product link
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block font-display italic font-bold text-xs uppercase tracking-[0.08em] text-[#9AA3B2]">
                Price (EUR, optional)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                max="5000"
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                placeholder="e.g. 50.00"
                className="w-full px-3 py-2.5 bg-[#0A0B0E] border border-white/15 rounded-sm text-sm text-[#F5F7FA] placeholder-[#5A6272] focus:outline-none focus:border-[#FF6B00]"
                disabled={busy}
              />
              {category === 'clothing' && validPreviewPrice !== null && (
                <p className="text-[11px] text-[#FF8C33] leading-snug">
                  VIP preview: €{(validPreviewPrice * 0.75).toFixed(2)} (25% off) – €{(validPreviewPrice * 0.7).toFixed(2)} (30% off)
                </p>
              )}
            </div>
          </div>

          {/* Imported Description */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="font-display italic font-bold text-xs uppercase tracking-[0.08em] text-[#9AA3B2]">
                Product Description (Imported / Pasted)
              </label>
              <span className="font-mono text-[11px] text-[#6B7485]">
                {description.length} / {MAX_DESC_LENGTH}
              </span>
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={MAX_DESC_LENGTH}
              rows={4}
              placeholder="Paste the description from the product listing (fabric, fit, sizing, delivery notes, etc.)…"
              className="w-full px-3 py-2.5 bg-[#0A0B0E] border border-white/15 rounded-sm text-sm text-[#F5F7FA] placeholder-[#5A6272] focus:outline-none focus:border-[#FF6B00] resize-y leading-relaxed"
              disabled={busy}
            />
            <p className="text-[11px] text-[#6B7485]">
              Paste the listing description straight from your shop supplier so visitors can read full details without leaving the app.
            </p>
          </div>

          {/* Live Toggle */}
          <label className="flex items-center justify-between gap-3 p-3 rounded-sm bg-[#0A0B0E] border border-white/12 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-[#F5F7FA]">
                Show in live store
              </p>
              <p className="text-[11px] text-[#9AA3B2]">
                Turn off to keep this item hidden while preparing a drop.
              </p>
            </div>
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              disabled={busy}
              className="w-4 h-4 accent-[#FF6B00] cursor-pointer"
            />
          </label>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="px-4 py-2.5 rounded-sm border border-white/15 text-xs font-display italic font-bold uppercase tracking-[0.06em] text-[#9AA3B2] hover:text-[#F5F7FA] transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-[#FF6B00] hover:bg-[#FF8C33] text-white text-xs font-display italic font-bold uppercase tracking-[0.06em] transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {saving ? 'Saving…' : editingProduct ? 'Save Changes' : 'Add to Store'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
