import {
  ChevronLeft,
  ChevronRight,
  Crown,
  ExternalLink,
  EyeOff,
  Pencil,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
} from 'lucide-react';
import { TouchEvent, useEffect, useMemo, useRef, useState } from 'react';
import { TEAMS } from '../data/leagueData';
import { StoreCategory, StoreProduct, Team } from '../types/league';
import { PageBanner } from './PageBanner';
import { SaveStoreProductInput, StoreProductModal } from './StoreProductModal';
import { TeamLogo } from './TeamLogo';

type StoreFilter = 'all' | StoreCategory;

const STORE_CATEGORIES: { id: StoreFilter; label: string }[] = [
  { id: 'all', label: 'ALL' },
  { id: 'clothing', label: 'CLOTHING' },
  { id: 'accessories', label: 'ACCESSORIES' },
];

const EXAMPLE_CLOTHING_PREVIEW = [
  { id: 'preview-hoodie', name: 'DSS Team Hoodie', priceEur: 50, tag: 'Example' },
  { id: 'preview-tee', name: 'Paddock Tee', priceEur: 30, tag: 'Example' },
  { id: 'preview-jacket', name: 'Race Jacket', priceEur: 65, tag: 'Example' },
];

function getSafeHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'external link';
  }
}

interface StoreProductCardProps {
  product: StoreProduct;
  isAdmin: boolean;
  showClothingDiscount: boolean;
  vipDiscountPct: 25 | 30;
  onEdit: (product: StoreProduct) => void;
  onDelete: (productId: string) => Promise<void>;
}

function StoreProductCard({
  product,
  isAdmin,
  showClothingDiscount,
  vipDiscountPct,
  onEdit,
  onDelete,
}: StoreProductCardProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);

  const photos = product.photos.length > 0 ? product.photos.slice(0, 3) : [];
  const safeIndex = photos.length > 0 ? slideIndex % photos.length : 0;
  const currentPhoto = photos[safeIndex];
  const hasMultiplePhotos = photos.length > 1;
  const isLongDesc = product.description.length > 180;
  const hasPrice =
    typeof product.priceEur === 'number' &&
    Number.isFinite(product.priceEur) &&
    product.priceEur > 0;
  const discountedPrice =
    hasPrice && product.priceEur !== undefined
      ? product.priceEur * (1 - vipDiscountPct / 100)
      : null;

  const goPrev = () => {
    if (!hasMultiplePhotos) return;
    setSlideIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const goNext = () => {
    if (!hasMultiplePhotos) return;
    setSlideIndex((prev) => (prev + 1) % photos.length);
  };

  const handleTouchStart = (event: TouchEvent) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: TouchEvent) => {
    if (touchStartX.current === null || !hasMultiplePhotos) return;
    const endX = event.changedTouches[0]?.clientX;
    if (typeof endX !== 'number') return;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta < 0) goNext();
    else goPrev();
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await onDelete(product.id);
      setConfirmDelete(false);
    } catch {
      setDeleteError('Could not remove item.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <article className="border border-white/12 bg-[#12141A] rounded-md overflow-hidden flex flex-col">
      {/* Photo Slideshow Frame */}
      <div
        className="relative aspect-[4/3] bg-[#0A0B0E] border-b border-white/10 overflow-hidden select-none"
        data-keep-dark
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {currentPhoto ? (
          <img
            src={currentPhoto}
            alt={`${product.title} photo ${safeIndex + 1}`}
            className="w-full h-full object-contain"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <ShoppingBag className="w-8 h-8 text-[#5A6272]" />
          </div>
        )}

        {/* Slide count badge */}
        {photos.length > 0 && (
          <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-sm bg-black/75 border border-white/15 font-mono text-[10px] text-white">
            {safeIndex + 1} / {photos.length}
          </span>
        )}

        {/* Hidden indicator for editors */}
        {isAdmin && !product.active && (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-amber-500/90 text-[#0A0B0E] font-display italic font-bold text-[10px] uppercase tracking-[0.06em]">
            <EyeOff className="w-3 h-3" />
            Hidden
          </span>
        )}

        {/* Prev / Next Controls */}
        {hasMultiplePhotos && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous photo"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-sm bg-black/70 hover:bg-black/90 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next photo"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-sm bg-black/70 hover:bg-black/90 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2 py-1 rounded-sm bg-black/65 border border-white/15">
              {photos.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  aria-label={`View photo ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === safeIndex
                      ? 'w-4 bg-[#FF6B00]'
                      : 'w-1.5 bg-white/45 hover:bg-white/75'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Product Link directly underneath the photo slide */}
      <a
        href={product.productUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-between gap-2 px-4 py-2.5 bg-[#0A0B0E] border-b border-white/10 text-xs hover:bg-[#FF6B00]/12 transition-colors group"
      >
        <span className="inline-flex items-center gap-1.5 font-display italic font-bold uppercase tracking-[0.06em] text-[#FF8C33] group-hover:text-[#FF6B00]">
          View Product
          <ExternalLink className="w-3.5 h-3.5" />
        </span>
        <span className="text-[11px] text-[#9AA3B2] truncate max-w-[55%]">
          {getSafeHostname(product.productUrl)}
        </span>
      </a>

      {/* Details Body */}
      <div className="p-4 flex-1 flex flex-col gap-3">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display italic font-bold text-[10px] uppercase tracking-[0.12em] text-[#FF6B00]">
              {product.category === 'clothing' ? 'Clothing' : 'Accessories'}
            </span>
            {hasPrice && product.priceEur !== undefined && (
              showClothingDiscount && product.category === 'clothing' && discountedPrice !== null ? (
                <div className="flex items-baseline gap-1.5 font-mono text-xs">
                  <span className="text-[#6B7485] line-through">
                    €{product.priceEur.toFixed(2)}
                  </span>
                  <span className="font-bold text-[#FF8C33]">
                    €{discountedPrice.toFixed(2)}
                  </span>
                </div>
              ) : (
                <span className="font-mono text-xs font-bold text-[#F5F7FA]">
                  €{product.priceEur.toFixed(2)}
                </span>
              )
            )}
          </div>

          <h3 className="font-display-italic text-xl uppercase text-[#F5F7FA] leading-tight">
            {product.title}
          </h3>
        </div>

        {/* VIP Discount Label strictly on Clothing view */}
        {showClothingDiscount && product.category === 'clothing' && discountedPrice !== null && (
          <div className="inline-flex items-center gap-1.5 self-start px-2 py-1 rounded-sm bg-[#FF6B00]/12 border border-[#FF6B00]/35 text-[11px] font-semibold text-[#FF8C33]">
            <Crown className="w-3 h-3" />
            VIP {vipDiscountPct}% off preview
          </div>
        )}

        {/* Imported Description */}
        {product.description ? (
          <div className="text-xs sm:text-sm text-[#9AA3B2] leading-relaxed flex-1">
            <p className={`whitespace-pre-line ${expanded ? '' : 'line-clamp-4'}`}>
              {product.description}
            </p>
            {isLongDesc && (
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="mt-1.5 text-[11px] font-semibold text-[#FF8C33] hover:text-[#FF6B00] cursor-pointer"
              >
                {expanded ? 'Show less' : 'Read more'}
              </button>
            )}
          </div>
        ) : (
          <p className="text-xs text-[#6B7485] italic flex-1">
            Tap “View Product” above for full listing details.
          </p>
        )}

        {/* Editor Controls */}
        {isAdmin && (
          <div className="pt-3 border-t border-white/10 space-y-2">
            {deleteError && (
              <p className="text-[11px] text-red-300">{deleteError}</p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              {confirmDelete ? (
                <div className="flex items-center gap-2 w-full justify-between">
                  <span className="text-[11px] text-red-300 font-medium">
                    Remove this item?
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDelete(false);
                        setDeleteError(null);
                      }}
                      disabled={deleting}
                      className="px-2.5 py-1 rounded-sm border border-white/15 text-[11px] text-[#9AA3B2] hover:text-[#F5F7FA] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmDelete}
                      disabled={deleting}
                      className="px-2.5 py-1 rounded-sm bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      {deleting ? 'Removing…' : 'Confirm'}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onEdit(product)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border border-white/15 hover:border-[#FF6B00]/60 text-[11px] font-semibold text-[#F5F7FA] hover:text-[#FF8C33] transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDelete(true);
                      setDeleteError(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border border-red-500/25 hover:border-red-500/60 text-[11px] font-semibold text-red-300 hover:text-red-200 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

interface StorePageProps {
  teams?: Team[];
  products?: StoreProduct[];
  isAdmin?: boolean;
  initialCategory?: StoreFilter | null;
  onClearInitialCategory?: () => void;
  onSaveProduct?: (payload: SaveStoreProductInput) => Promise<void>;
  onDeleteProduct?: (productId: string) => Promise<void>;
  onOpenMembership?: () => void;
}

export function StorePage({
  teams = TEAMS,
  products = [],
  isAdmin = false,
  initialCategory = null,
  onClearInitialCategory,
  onSaveProduct,
  onDeleteProduct,
  onOpenMembership,
}: StorePageProps) {
  const [category, setCategory] = useState<StoreFilter>(initialCategory ?? 'all');
  const [vipDiscountPct, setVipDiscountPct] = useState<25 | 30>(25);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<StoreProduct | null>(null);

  useEffect(() => {
    if (!initialCategory) return;
    setCategory(initialCategory);
    onClearInitialCategory?.();
  }, [initialCategory, onClearInitialCategory]);

  const visibleProducts = useMemo(() => {
    return products.filter((item) => {
      if (!isAdmin && !item.active) return false;
      if (category !== 'all' && item.category !== category) return false;
      return true;
    });
  }, [products, isAdmin, category]);

  const pricedClothingProducts = useMemo(() => {
    return products.filter(
      (item) =>
        item.category === 'clothing' &&
        (isAdmin || item.active) &&
        typeof item.priceEur === 'number' &&
        Number.isFinite(item.priceEur) &&
        item.priceEur > 0
    );
  }, [products, isAdmin]);

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (product: StoreProduct) => {
    setEditingProduct(product);
    setModalOpen(true);
  };

  const handleSave = async (payload: SaveStoreProductInput) => {
    if (!onSaveProduct) {
      throw new Error('Saving products is not available right now.');
    }
    await onSaveProduct(payload);
  };

  const handleDelete = async (productId: string) => {
    if (!onDeleteProduct) return;
    await onDeleteProduct(productId);
  };

  const hiddenCount = isAdmin ? products.filter((p) => !p.active).length : 0;

  return (
    <div>
      <PageBanner
        kicker="Dallara Spec Series · Paddock Store"
        title="Store"
        subtitle="Official league clothing, paddock accessories, and team collections."
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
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
            {isAdmin && (
              <button
                type="button"
                onClick={handleOpenAdd}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#FF6B00] hover:bg-[#FF8C33] text-white font-display italic font-bold text-xs uppercase tracking-[0.06em] rounded-sm transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Product
              </button>
            )}
          </div>
        }
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* VIP Discount Store Preview — STRICTLY UNDER CLOTHING TAB ONLY */}
        {category === 'clothing' && (
          <section className="border border-[#FF6B00]/35 bg-[#12141A] rounded-md overflow-hidden">
            <div className="h-1 w-full bg-gradient-to-r from-[#FF6B00] via-[#FF8C33] to-transparent" />
            <div className="p-5 sm:p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Crown className="w-4 h-4 text-[#FF6B00]" />
                    <span className="font-display italic font-bold text-[11px] uppercase tracking-[0.14em] text-[#FF6B00]">
                      Clothing VIP Discount Preview
                    </span>
                  </div>
                  <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA] leading-none">
                    25–30% Off Store Clothing
                  </h2>
                  <p className="text-xs sm:text-sm text-[#9AA3B2] max-w-2xl leading-relaxed">
                    Preview only — see how much VIP members (€3.00 / month) save on official clothing drops. This discount preview applies to clothing items only.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1 p-1 bg-[#0A0B0E] border border-white/12 rounded-sm">
                    <button
                      type="button"
                      onClick={() => setVipDiscountPct(25)}
                      className={`px-3 py-1.5 font-display italic font-bold text-xs uppercase rounded-sm transition-colors cursor-pointer ${
                        vipDiscountPct === 25
                          ? 'bg-[#FF6B00] text-white'
                          : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                      }`}
                    >
                      25% OFF
                    </button>
                    <button
                      type="button"
                      onClick={() => setVipDiscountPct(30)}
                      className={`px-3 py-1.5 font-display italic font-bold text-xs uppercase rounded-sm transition-colors cursor-pointer ${
                        vipDiscountPct === 30
                          ? 'bg-[#FF6B00] text-white'
                          : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                      }`}
                    >
                      30% OFF
                    </button>
                  </div>
                  {onOpenMembership && (
                    <button
                      type="button"
                      onClick={onOpenMembership}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#FF6B00]/50 hover:border-[#FF6B00] text-[#FF8C33] font-display italic font-bold text-xs uppercase tracking-[0.06em] rounded-sm transition-colors whitespace-nowrap cursor-pointer"
                    >
                      View VIP Perks
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(pricedClothingProducts.length > 0
                  ? pricedClothingProducts.slice(0, 3).map((item) => ({
                      id: item.id,
                      name: item.title,
                      priceEur: item.priceEur ?? 0,
                      tag: item.active ? 'Live Clothing' : 'Hidden Draft',
                    }))
                  : EXAMPLE_CLOTHING_PREVIEW
                ).map((sample) => {
                  const vipPrice = sample.priceEur * (1 - vipDiscountPct / 100);
                  const savings = sample.priceEur - vipPrice;
                  return (
                    <div
                      key={sample.id}
                      className="p-4 rounded-sm bg-[#0A0B0E] border border-white/10 flex flex-col justify-between gap-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-display-italic text-lg uppercase text-[#F5F7FA] leading-tight">
                          {sample.name}
                        </p>
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-[#FF6B00]/15 border border-[#FF6B00]/35 font-mono text-[10px] font-bold text-[#FF8C33] shrink-0">
                          <Tag className="w-2.5 h-2.5" />-{vipDiscountPct}%
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-white/8">
                        <div className="flex items-baseline gap-2 font-mono">
                          <span className="text-xs text-[#6B7485] line-through">
                            €{sample.priceEur.toFixed(2)}
                          </span>
                          <span className="text-base font-bold text-[#F5F7FA]">
                            €{vipPrice.toFixed(2)}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#FF8C33] font-medium">
                          Save €{savings.toFixed(2)}
                        </span>
                      </div>
                      <p className="text-[10px] uppercase tracking-[0.1em] text-[#6B7485]">
                        {sample.tag}
                      </p>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-[#6B7485]">
                Preview only — VIP 25–30% clothing discount applies when drops go live. Final checkout takes place on each external product page.
              </p>
            </div>
          </section>
        )}

        {/* Editor notice bar */}
        {isAdmin && products.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-sm bg-[#12141A] border border-white/10 text-xs text-[#9AA3B2]">
            <span>
              Editor view: {visibleProducts.length} item{visibleProducts.length === 1 ? '' : 's'} shown
              {hiddenCount > 0 ? ` · ${hiddenCount} hidden from visitors` : ''}
            </span>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="text-[#FF8C33] hover:text-[#FF6B00] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add another product
            </button>
          </div>
        )}

        {/* Products Grid or Coming Soon Empty State */}
        {visibleProducts.length > 0 ? (
          <section className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA]">
                {category === 'all'
                  ? 'Shop Listings'
                  : category === 'clothing'
                    ? 'Clothing'
                    : 'Accessories'}
              </h2>
              <span className="text-xs text-[#9AA3B2]">
                {visibleProducts.length} product{visibleProducts.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {visibleProducts.map((product) => (
                <StoreProductCard
                  key={product.id}
                  product={product}
                  isAdmin={isAdmin}
                  showClothingDiscount={category === 'clothing'}
                  vipDiscountPct={vipDiscountPct}
                  onEdit={handleOpenEdit}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </section>
        ) : (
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
            {isAdmin && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleOpenAdd}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#FF6B00] hover:bg-[#FF8C33] text-white font-display italic font-bold text-xs uppercase tracking-[0.06em] rounded-sm transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add First Product
                </button>
              </div>
            )}
          </section>
        )}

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

      {isAdmin && (
        <StoreProductModal
          open={modalOpen}
          editingProduct={editingProduct}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
