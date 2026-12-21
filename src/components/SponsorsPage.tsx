import { Check, Copy, Handshake, Mail, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  CURRENT_PARTNERS,
  SPONSOR_CATEGORIES,
  SPONSOR_CONTACT_EMAIL,
  SPONSOR_TIERS,
  SponsorCategory,
  SponsorTier,
} from '../data/sponsorsData';
import { PageBanner } from './PageBanner';

export function SponsorsPage() {
  const [category, setCategory] = useState<SponsorCategory>('all');
  const [selectedTier, setSelectedTier] = useState<SponsorTier | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!selectedTier) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedTier(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedTier]);

  const visibleTiers =
    category === 'all'
      ? SPONSOR_TIERS
      : SPONSOR_TIERS.filter((tier) => tier.category === category);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SPONSOR_CONTACT_EMAIL);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = SPONSOR_CONTACT_EMAIL;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedEmail(true);
    if (copiedTimerRef.current !== null) {
      window.clearTimeout(copiedTimerRef.current);
    }
    copiedTimerRef.current = window.setTimeout(() => {
      setCopiedEmail(false);
      copiedTimerRef.current = null;
    }, 2200);
  };

  const buildMailtoHref = (tier: SponsorTier) => {
    const subject = encodeURIComponent(
      `Dallara Spec Series Sponsorship Enquiry — ${tier.name}`
    );
    const body = encodeURIComponent(
      `Hi Dallara Spec Series team,\n\nI would like to enquire about the ${tier.name} (${tier.seriesScope}) package for Season 1.\n\nBrand / Organisation:\nWebsite / Social Link:\nPreferred Series or Round (DSS1 / DSS2):\nAdditional Details:\n`
    );
    return `mailto:${SPONSOR_CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  };

  return (
    <div>
      <PageBanner
        kicker="Dallara Spec Series · Partnerships"
        title="Sponsors"
        subtitle="Explore Season 1 partnership tiers across championship branding, team liveries, rounds, and community activations."
        rightSlot={
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0A0B0E]/85 border border-white/12 rounded-sm">
            {SPONSOR_CATEGORIES.map((item) => (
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

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-12">
        {/* Sponsorship Catalogue */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-white/10 pb-2.5">
            <h2 className="font-display-italic text-3xl sm:text-4xl uppercase text-[#F5F7FA]">
              Sponsorship Catalogue
            </h2>
            <span className="text-xs text-[#9AA3B2]">
              Enquire for availability, pricing, and Season 1 terms
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {visibleTiers.map((tier) => (
              <div
                key={tier.id}
                className="border border-white/10 bg-[#12141A] hover:border-white/25 rounded-md overflow-hidden flex flex-col transition-colors"
              >
                <div
                  className="h-1.5 w-full"
                  style={{ backgroundColor: tier.accentColor }}
                />
                <div className="p-6 flex flex-col flex-1 justify-between gap-6">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-display italic font-bold text-xs tracking-[0.1em] uppercase mb-1 text-[#FF6B00]">
                          {tier.seriesScope} · {tier.slotsLabel}
                        </p>
                        <h3 className="font-display-italic text-3xl uppercase text-[#F5F7FA] leading-none">
                          {tier.name}
                        </h3>
                      </div>
                      <span
                        className={`px-2.5 py-1 text-[11px] font-display italic font-bold tracking-[0.08em] uppercase rounded-sm border shrink-0 ${
                          tier.availability === 'LIMITED'
                            ? 'border-[#FF6B00]/40 bg-[#FF6B00]/10 text-[#FF6B00]'
                            : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                        }`}
                      >
                        {tier.availability}
                      </span>
                    </div>

                    <p className="text-sm text-[#B6BDC9] leading-relaxed">
                      {tier.summary}
                    </p>

                    <div className="pt-4 border-t border-white/8 space-y-2.5">
                      <p className="font-display italic font-bold text-[11px] tracking-[0.1em] uppercase text-[#9AA3B2]">
                        What&apos;s Included
                      </p>
                      <ul className="space-y-2 text-sm text-[#D1D7E0]">
                        {tier.deliverables.map((item) => (
                          <li key={item} className="flex items-start gap-2.5">
                            <ShieldCheck
                              className="w-4 h-4 shrink-0 mt-0.5"
                              style={{ color: tier.accentColor }}
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-white/8 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#9AA3B2]">
                      Tailored Season 1 package
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedTier(tier)}
                      className="px-4 py-2 bg-[#FF6B00] hover:bg-[#E05E00] text-white font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Enquire
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Official Partners Directory */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-white/10 pb-2.5">
            <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA]">
              Official Partners
            </h2>
            <span className="text-xs text-[#9AA3B2]">
              DSS1 &amp; DSS2 · Season 1
            </span>
          </div>

          {CURRENT_PARTNERS.length === 0 ? (
            <div className="f1-panel-bg border border-dashed border-white/15 rounded-md p-10 sm:p-12 text-center space-y-4">
              <div className="w-12 h-12 mx-auto bg-[#0A0B0E] border border-white/12 rounded-sm flex items-center justify-center">
                <Handshake className="w-6 h-6 text-[#FF6B00]" />
              </div>
              <h3 className="font-display-italic text-3xl uppercase text-[#F5F7FA]">
                Season 1 Partner Slots Open
              </h3>
              <p className="text-sm text-[#9AA3B2] max-w-xl mx-auto leading-relaxed">
                Confirmed partners will be showcased here as Season 1 agreements are finalised. Reach out directly to discuss custom packages, livery partnerships, or community collaborations.
              </p>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="px-4 py-2 bg-[#1A1E27] hover:bg-[#232936] border border-white/15 text-[#F5F7FA] font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                {copiedEmail ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied {SPONSOR_CONTACT_EMAIL}
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy {SPONSOR_CONTACT_EMAIL}
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {CURRENT_PARTNERS.map((partner) => (
                <div
                  key={partner.id}
                  className="border border-white/10 bg-[#12141A] rounded-md p-5 text-center space-y-2"
                >
                  <p className="font-display-italic text-xl uppercase text-[#F5F7FA]">
                    {partner.name}
                  </p>
                  <p className="text-xs text-[#9AA3B2]">{partner.tier}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Enquiry Modal */}
      {selectedTier && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedTier(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="sponsor-modal-title"
        >
          <div
            className="w-full max-w-lg bg-[#12141A] border border-white/15 rounded-md overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="h-1.5 w-full"
              style={{ backgroundColor: selectedTier.accentColor }}
            />
            <div className="p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-display italic font-bold text-xs tracking-[0.1em] uppercase text-[#FF6B00]">
                    Sponsorship Enquiry · {selectedTier.seriesScope}
                  </p>
                  <h3
                    id="sponsor-modal-title"
                    className="font-display-italic text-3xl uppercase text-[#F5F7FA] mt-1 leading-none"
                  >
                    {selectedTier.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTier(null)}
                  aria-label="Close enquiry dialog"
                  className="p-1.5 text-[#9AA3B2] hover:text-white rounded-sm cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-sm text-[#B6BDC9] leading-relaxed">
                Send your brand details and preferred race dates or team goals straight to league management. We&apos;ll reply with availability and custom Season 1 options.
              </p>

              <div className="border border-white/10 bg-[#0A0B0E] rounded-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-[0.08em] text-[#9AA3B2]">
                    Direct Contact Email
                  </p>
                  <p className="font-mono-num text-sm text-[#F5F7FA] mt-0.5 truncate">
                    {SPONSOR_CONTACT_EMAIL}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="px-3 py-1.5 bg-[#1A1E27] hover:bg-[#232936] border border-white/15 text-[#F5F7FA] text-xs font-semibold rounded-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Email
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={buildMailtoHref(selectedTier)}
                  className="flex-1 py-2.5 px-4 bg-[#FF6B00] hover:bg-[#E05E00] text-white font-display italic font-bold text-xs tracking-[0.08em] uppercase rounded-sm inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  Open Email Draft
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedTier(null)}
                  className="py-2.5 px-4 bg-[#1A1E27] hover:bg-[#232936] border border-white/12 text-[#F5F7FA] font-display italic font-bold text-xs tracking-[0.08em] uppercase rounded-sm transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
