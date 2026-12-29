import {
  AlertTriangle,
  ArrowRight,
  Award,
  Check,
  Copy,
  Crown,
  Mail,
  Megaphone,
  Mic,
  ShieldAlert,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  CurrencyCode,
  MEMBERSHIP_PACKAGE,
  REFERENCE_EUR_RATES,
  SPONSOR_CONTACT_EMAIL,
  SUPPORTED_CURRENCIES,
  formatCurrencyAmount,
} from '../data/sponsorsData';
import { PageBanner } from './PageBanner';

const FX_TARGETS = SUPPORTED_CURRENCIES.filter((c) => c.code !== 'EUR')
  .map((c) => c.code)
  .join(',');

const PERK_ICONS = [
  Sparkles,
  Mic,
  Megaphone,
  Tag,
  Award,
  Crown,
  Crown,
];

interface MembershipPageProps {
  onOpenStoreClothing?: () => void;
}

export function MembershipPage({ onOpenStoreClothing }: MembershipPageProps) {
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>('EUR');
  const [rates, setRates] =
    useState<Record<CurrencyCode, number>>(REFERENCE_EUR_RATES);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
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
    const controller = new AbortController();
    fetch(`https://api.frankfurter.app/latest?from=EUR&to=${FX_TARGETS}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { rates?: Partial<Record<CurrencyCode, number>> } | null) => {
        if (!data?.rates) return;
        setRates((prev) => ({
          ...prev,
          ...data.rates,
          EUR: 1,
        }));
      })
      .catch(() => {
        // Keep ECB reference fallback rates silently when offline or unreachable.
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!enquiryOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEnquiryOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enquiryOpen]);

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

  const baseFormatted = formatCurrencyAmount(
    MEMBERSHIP_PACKAGE.priceEur,
    'EUR',
    rates
  );
  const selectedFormatted = formatCurrencyAmount(
    MEMBERSHIP_PACKAGE.priceEur,
    selectedCurrency,
    rates
  );
  const priceNote =
    selectedCurrency === 'EUR'
      ? `${baseFormatted} EUR ${MEMBERSHIP_PACKAGE.billingPeriod}`
      : `${baseFormatted} EUR ${MEMBERSHIP_PACKAGE.billingPeriod} (approx. ${selectedFormatted} ${selectedCurrency} ${MEMBERSHIP_PACKAGE.billingPeriod})`;

  const buildMailtoHref = () => {
    const subject = encodeURIComponent(
      'Dallara Spec Series — Monthly VIP Membership Enquiry'
    );
    const body = encodeURIComponent(
      `Hi Dallara Spec Series team,\n\nI would like to enquire about joining the ${MEMBERSHIP_PACKAGE.name} (${priceNote}) and confirm I understand cancellations take effect at the end of the current paid month with no refunds.\n\nName / Handle:\nPreferred Currency: ${selectedCurrency}\nPreferred Series (DSS1 / DSS2 / Both):\nQuestions:\n`
    );
    return `mailto:${SPONSOR_CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  };

  const buildCancelMailtoHref = () => {
    const subject = encodeURIComponent('Cancel VIP Membership');
    const body = encodeURIComponent(
      `Hi Dallara Spec Series team,\n\nPlease cancel my monthly ${MEMBERSHIP_PACKAGE.name} before the next monthly renewal date. I understand my VIP access remains active until the end of the current paid month and that payments are non-refundable.\n\nAccount Name / Handle:\nAccount Email:\n`
    );
    return `mailto:${SPONSOR_CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  };

  return (
    <div>
      <PageBanner
        kicker="Dallara Spec Series · VIP Access"
        title="Membership"
        subtitle="Upgrade your Dallara Spec Series experience for €3.00 per month with insider paddock intel, live interview access, clothing discounts, rewards, and VIP status."
        rightSlot={
          <div className="inline-flex items-center gap-2.5 px-4 py-2.5 bg-[#0A0B0E]/90 border border-[#FF6B00]/50 rounded-sm">
            <Crown className="w-4 h-4 text-[#F59E0B] shrink-0" />
            <span className="font-display italic font-bold text-xs tracking-[0.1em] uppercase text-[#F5F7FA]">
              {MEMBERSHIP_PACKAGE.name} · {selectedFormatted} {MEMBERSHIP_PACKAGE.billingShort}
            </span>
          </div>
        }
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* Featured Premium Member Package Catalogue Card */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-white/10 pb-2.5">
            <h2 className="font-display-italic text-3xl sm:text-4xl uppercase text-[#F5F7FA]">
              Membership Catalogue
            </h2>
            <span className="text-xs text-[#9AA3B2]">
              Official VIP tier · Billed monthly at €3.00 EUR per month · No refunds
            </span>
          </div>

          <div className="border border-white/12 bg-[#0E1015] rounded-sm overflow-hidden">
            <div className="h-1 w-full bg-[#FF6B00]" />

            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left: Package Overview & Prominent VIP Perks */}
              <div className="lg:col-span-7 p-6 sm:p-8 space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-display italic font-bold text-xs tracking-[0.12em] uppercase text-[#FF6B00] inline-flex items-center gap-1.5 mb-1.5">
                      <Crown className="w-3.5 h-3.5 text-[#F59E0B]" />
                      {MEMBERSHIP_PACKAGE.tagline}
                    </p>
                    <h3 className="font-display-italic text-4xl sm:text-5xl uppercase text-[#F5F7FA] leading-none">
                      {MEMBERSHIP_PACKAGE.name}
                    </h3>
                  </div>
                  <span className="px-3 py-1 text-xs font-display italic font-bold tracking-[0.1em] uppercase rounded-sm border border-[#F59E0B]/50 bg-[#F59E0B]/15 text-[#F59E0B] shrink-0">
                    VIP · Monthly
                  </span>
                </div>

                <p className="text-sm sm:text-base text-[#B6BDC9] leading-relaxed">
                  {MEMBERSHIP_PACKAGE.summary}
                </p>

                <div className="pt-5 border-t border-white/10 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-display italic font-bold text-sm tracking-[0.1em] uppercase text-[#F5F7FA] inline-flex items-center gap-2">
                      <Crown className="w-4 h-4 text-[#F59E0B]" />
                      All {MEMBERSHIP_PACKAGE.perks.length} VIP Member Perks Included
                    </p>
                    {onOpenStoreClothing && (
                      <button
                        type="button"
                        onClick={onOpenStoreClothing}
                        className="text-xs font-semibold text-[#FF6B00] hover:text-[#E05E00] inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        Preview clothing discount
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    {MEMBERSHIP_PACKAGE.perks.map((perk, idx) => {
                      const Icon = PERK_ICONS[idx % PERK_ICONS.length];
                      return (
                        <li
                          key={perk.title}
                          className="flex items-start gap-3 bg-[#13151C] border border-white/10 rounded-sm px-4 py-3.5"
                        >
                          <div className="w-7 h-7 rounded-sm bg-[#F59E0B]/15 border border-[#F59E0B]/35 flex items-center justify-center shrink-0 mt-0.5">
                            <Icon className="w-3.5 h-3.5 text-[#F59E0B]" />
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <p className="font-semibold text-[#F5F7FA] leading-snug">
                              {perk.title}
                            </p>
                            <p className="text-xs text-[#9AA3B2] leading-relaxed">
                              {perk.detail}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              {/* Right: Monthly Pricing & Multi-Currency Converter */}
              <div className="lg:col-span-5 bg-[#0A0B0E] border-t lg:border-t-0 lg:border-l border-white/10 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-5">
                  <div>
                    <p className="font-display italic font-bold text-xs tracking-[0.12em] uppercase text-[#FF6B00]">
                      Monthly VIP Membership Price
                    </p>
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 mt-1.5">
                      <span className="font-mono-num text-5xl font-bold text-[#F5F7FA] leading-none">
                        {selectedFormatted}
                      </span>
                      <span className="font-display italic font-bold text-lg uppercase text-[#F59E0B]">
                        {MEMBERSHIP_PACKAGE.billingPeriod}
                      </span>
                    </div>
                    <p className="text-xs font-mono-num text-[#9AA3B2] mt-2">
                      {selectedCurrency === 'EUR'
                        ? 'Billed monthly in EUR · Cancel anytime · No refunds'
                        : `Base price: ${baseFormatted} EUR ${MEMBERSHIP_PACKAGE.billingPeriod} · Cancel anytime · No refunds`}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="membership-currency-select"
                      className="block font-display italic font-bold text-[11px] tracking-[0.1em] uppercase text-[#9AA3B2]"
                    >
                      Convert Currency
                    </label>
                    <select
                      id="membership-currency-select"
                      value={selectedCurrency}
                      onChange={(e) =>
                        setSelectedCurrency(e.target.value as CurrencyCode)
                      }
                      className="w-full bg-[#13151C] border border-[#FF6B00]/40 text-[#F5F7FA] text-sm font-mono-num px-3 py-2.5 rounded-sm focus:outline-none focus:border-[#FF6B00] cursor-pointer"
                    >
                      {SUPPORTED_CURRENCIES.map((cur) => (
                        <option key={cur.code} value={cur.code}>
                          {cur.code} — {cur.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <p className="font-display italic font-bold text-[11px] tracking-[0.1em] uppercase text-[#9AA3B2]">
                      Other Currencies (per month)
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2">
                      {SUPPORTED_CURRENCIES.filter(
                        (cur) => cur.code !== selectedCurrency
                      ).map((cur) => (
                        <button
                          key={cur.code}
                          type="button"
                          onClick={() => setSelectedCurrency(cur.code)}
                          title={`Switch display to ${cur.label}`}
                          className="px-3 py-2 rounded-sm border border-white/10 bg-[#13151C] hover:border-[#FF6B00]/60 text-left transition-colors cursor-pointer flex items-center justify-between gap-2"
                        >
                          <span className="text-xs tracking-[0.06em] uppercase text-[#9AA3B2]">
                            {cur.code}
                          </span>
                          <span className="font-mono-num text-xs sm:text-sm text-[#F5F7FA] font-semibold">
                            {formatCurrencyAmount(
                              MEMBERSHIP_PACKAGE.priceEur,
                              cur.code,
                              rates
                            )}
                            <span className="text-[10px] font-normal text-[#9AA3B2] ml-0.5">
                              /mo
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-[#8E97A8] pt-1">
                      Conversions from €3.00 EUR per month are approximate mid-market equivalents.
                    </p>
                  </div>

                  {/* Quick inline No Refunds callout */}
                  <div className="flex items-start gap-2.5 p-3 rounded-sm border border-[#F59E0B]/40 bg-[#F59E0B]/10">
                    <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                    <p className="text-xs text-[#E2E6EE] leading-relaxed">
                      <strong className="font-semibold text-[#F59E0B]">No refunds:</strong>{' '}
                      Recurring monthly billing. Cancel any time before renewal; all payments are final and non-refundable.
                    </p>
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setEnquiryOpen(true)}
                    className="w-full py-3 px-4 bg-[#FF6B00] hover:bg-[#E05E00] text-white font-display italic font-bold text-sm tracking-[0.08em] uppercase rounded-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Mail className="w-4 h-4" />
                    Join Waitlist / Enquire
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="w-full py-2.5 px-4 bg-[#14161D] hover:bg-[#1D202A] border border-white/12 text-[#D1D7E0] text-xs font-semibold rounded-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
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
              </div>
            </div>
          </div>
        </section>

        {/* Cancellation Process & Strict No-Refund Policy */}
        <section className="border border-white/12 bg-[#0E1015] rounded-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
            <div className="space-y-1">
              <p className="font-display italic font-bold text-xs tracking-[0.12em] uppercase text-[#FF6B00]">
                Billing &amp; Terms
              </p>
              <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA] leading-none">
                How to Cancel &amp; Refund Policy
              </h2>
            </div>
            <span className="px-3 py-1 text-xs font-display italic font-bold tracking-[0.08em] uppercase rounded-sm border border-red-500/40 bg-red-500/10 text-[#F5F7FA]">
              No Refunds
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <ol className="lg:col-span-7 space-y-3">
              {MEMBERSHIP_PACKAGE.cancellationSteps.map((step, idx) => (
                <li
                  key={step}
                  className="flex items-start gap-3.5 p-4 bg-[#13151C] border border-white/10 rounded-sm"
                >
                  <span className="w-7 h-7 rounded-sm bg-[#FF6B00]/15 border border-[#FF6B00]/40 text-[#FF6B00] font-mono-num text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <p className="text-sm text-[#D1D7E0] leading-relaxed">{step}</p>
                </li>
              ))}
            </ol>

            <div className="lg:col-span-5 space-y-4">
              <div className="border border-red-500/35 bg-red-500/10 rounded-sm p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-[#F5F7FA]">
                  <ShieldAlert className="w-5 h-5 text-[#FF6B00] shrink-0" />
                  <h3 className="font-display-italic text-xl uppercase leading-none">
                    No Refunds Policy
                  </h3>
                </div>
                <p className="text-sm text-[#E2E6EE] leading-relaxed">
                  {MEMBERSHIP_PACKAGE.noRefundNotice}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <a
                  href={buildCancelMailtoHref()}
                  className="flex-1 py-2.5 px-4 bg-[#1A1E27] hover:bg-[#232936] border border-white/15 text-[#F5F7FA] text-xs font-semibold rounded-sm inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-[#FF6B00]" />
                  Request Cancellation
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="py-2.5 px-4 bg-[#0A0B0E] hover:bg-[#14161D] border border-white/12 text-[#D1D7E0] text-xs font-semibold rounded-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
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
            </div>
          </div>
        </section>
      </div>

      {/* Membership Enquiry Modal */}
      {enquiryOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEnquiryOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="membership-modal-title"
        >
          <div
            className="w-full max-w-lg bg-[#12141A] border border-white/15 rounded-sm overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1 w-full bg-[#FF6B00]" />
            <div className="p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-display italic font-bold text-xs tracking-[0.1em] uppercase text-[#F59E0B]">
                    Monthly Enquiry · {MEMBERSHIP_PACKAGE.seriesScope}
                  </p>
                  <h3
                    id="membership-modal-title"
                    className="font-display-italic text-3xl uppercase text-[#F5F7FA] mt-1 leading-none"
                  >
                    {MEMBERSHIP_PACKAGE.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEnquiryOpen(false)}
                  aria-label="Close membership enquiry dialog"
                  className="p-1.5 text-[#9AA3B2] hover:text-white rounded-sm cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-sm text-[#B6BDC9] leading-relaxed">
                Register your interest in the {MEMBERSHIP_PACKAGE.name} ({priceNote}). Email league management for sign-up instructions, launch dates, and VIP badge details.
              </p>

              <p className="text-xs text-[#E2E6EE] p-3 rounded-sm border border-[#F59E0B]/40 bg-[#F59E0B]/10 leading-relaxed">
                Billed monthly. You can cancel anytime before your next renewal by emailing {SPONSOR_CONTACT_EMAIL} — <strong className="text-[#F59E0B]">no refunds</strong> apply for paid months.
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
                  href={buildMailtoHref()}
                  className="flex-1 py-2.5 px-4 bg-[#FF6B00] hover:bg-[#E05E00] text-white font-display italic font-bold text-xs tracking-[0.08em] uppercase rounded-sm inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  Open Email Draft
                </a>
                <button
                  type="button"
                  onClick={() => setEnquiryOpen(false)}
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
