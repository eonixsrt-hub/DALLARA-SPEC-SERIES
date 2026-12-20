import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  EVIDENCE_PRIORITY,
  FEATURE_POINTS_TABLE,
  FLAG_NOTICES,
  LIVERY_REGULATIONS,
  PENALTY_BANDS,
  SEVERITY_LEVELS,
  SF23_REGULATIONS,
  SPORTING_SECTIONS,
  SPRINT_POINTS_TABLE,
} from '../data/regulationsData';
import { PageBanner } from './PageBanner';

type RegTab = 'overview' | 'sf23' | 'sporting' | 'penalties' | 'livery';

const TABS: { id: RegTab; label: string }[] = [
  { id: 'overview', label: 'OVERVIEW & POINTS' },
  { id: 'sf23', label: 'SF23 & FLAGS' },
  { id: 'sporting', label: 'SPORTING §1–§17' },
  { id: 'penalties', label: 'PENALTIES' },
  { id: 'livery', label: 'LIVERY' },
];

export function RegulationsPage() {
  const [activeTab, setActiveTab] = useState<RegTab>('overview');
  const [search, setSearch] = useState('');
  const [openSectionIds, setOpenSectionIds] = useState<Set<string>>(
    new Set(['sec-1', 'sec-3', 'sec-7']),
  );

  const toggleSection = (id: string) => {
    setOpenSectionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredSections = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return SPORTING_SECTIONS;
    return SPORTING_SECTIONS.map((sec) => {
      const matchesSection =
        sec.title.toLowerCase().includes(q) ||
        sec.number.toLowerCase().includes(q);
      const clauses = matchesSection
        ? sec.clauses
        : sec.clauses.filter(
            (c) =>
              c.code.toLowerCase().includes(q) ||
              c.title.toLowerCase().includes(q) ||
              c.text.toLowerCase().includes(q),
          );
      return { ...sec, clauses };
    }).filter((sec) => sec.clauses.length > 0);
  }, [search]);

  return (
    <div>
      <PageBanner
        kicker="Est. August 28, 2026 · Version 1.0"
        title="Rulebook & Regulations"
        subtitle="Official championship format, SF23 technical procedures, sporting code §1–§17, penalty bands, and livery rules."
        rightSlot={
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0A0B0E]/85 border border-white/12 rounded-sm">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 font-display italic font-bold text-xs tracking-[0.06em] rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* TAB: OVERVIEW & POINTS */}
        {activeTab === 'overview' && (
          <>
            <section className="f1-panel-bg border border-white/12 rounded-md p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div>
                <p className="font-display italic font-bold text-xs tracking-[0.12em] uppercase text-[#FF6B00] mb-2">
                  Race · Compete · Represent
                </p>
                <h2 className="font-display-italic text-3xl sm:text-4xl uppercase text-[#F5F7FA] leading-none mb-4">
                  Dallara Spec Series Charter
                </h2>
                <p className="text-sm sm:text-base text-[#C5CBD6] leading-relaxed max-w-3xl">
                  The Dallara Spec Series showcases a range of driving skill in
                  open-wheel Gran Turismo 7 racing across two tiers — Dallara 1 (B
                  to A+ drivers) and Dallara 2 (drivers below rating B and academy
                  teams). Modelled on Formula One and Formula Two, the series
                  combines structured regulations, wheel-to-wheel racing, active
                  stewarding, and dedicated league management.
                </p>
              </div>
              <div className="w-24 h-24 sm:w-28 sm:h-28 bg-white rounded-sm p-2.5 shrink-0 flex items-center justify-center border border-white/20">
                <img
                  src="/assets/aistudio/IMG_2684_f3495f0c.jpeg"
                  alt="Official DSS Rulebook Seal"
                  className="w-full h-full object-contain"
                />
              </div>
            </section>

            {/* D1 vs D2 */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-white/10 bg-[#12141A] rounded-md p-6 space-y-4">
                <div className="flex items-baseline justify-between gap-4 border-b border-white/8 pb-3">
                  <h3 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA]">
                    D1 · Dallara 1
                  </h3>
                  <span className="font-mono-num text-xs font-bold text-[#FF6B00]">
                    B – A+
                  </span>
                </div>
                <p className="text-sm text-[#B6BDC9] leading-relaxed">
                  The top tier for higher-rated, competitive drivers. Toward the
                  end of the season, D1 drivers must complete a mandatory missed
                  open practice session to give rookie drivers track time.
                </p>
                <div className="pt-3 border-t border-white/8 flex items-center justify-between text-xs">
                  <span className="text-[#9AA3B2] uppercase font-semibold tracking-wider">
                    Minimum Attendance
                  </span>
                  <span className="font-mono-num font-bold text-[#F5F7FA]">
                    9 / 12 Races (75%)
                  </span>
                </div>
              </div>

              <div className="border border-white/10 bg-[#12141A] rounded-md p-6 space-y-4">
                <div className="flex items-baseline justify-between gap-4 border-b border-white/8 pb-3">
                  <h3 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA]">
                    D2 · Dallara 2
                  </h3>
                  <span className="font-mono-num text-xs font-bold text-[#9AA3B2]">
                    BELOW B
                  </span>
                </div>
                <p className="text-sm text-[#B6BDC9] leading-relaxed">
                  Feeder championship featuring academy teams and self-owned
                  outfits. Drivers may belong to a D1 team academy while racing
                  in D2 to build a clear path up the ranks.
                </p>
                <div className="pt-3 border-t border-white/8 flex items-center justify-between text-xs">
                  <span className="text-[#9AA3B2] uppercase font-semibold tracking-wider">
                    Minimum Attendance
                  </span>
                  <span className="font-mono-num font-bold text-[#F5F7FA]">
                    6 / 8 Races (75%)
                  </span>
                </div>
              </div>
            </section>

            {/* Points System Tables */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA]">
                  Official Point System
                </h2>
                <span className="font-display italic font-bold text-xs tracking-[0.08em] uppercase text-[#FF6B00]">
                  Pole Position Bonus: +1 Championship Point
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-white/10 bg-[#12141A] rounded-md overflow-hidden">
                  <div className="px-5 py-3 border-b border-white/10 bg-[#0E1015]">
                    <h3 className="font-display italic font-bold text-base uppercase tracking-wide text-[#F5F7FA]">
                      Feature Race Points
                    </h3>
                  </div>
                  <div className="divide-y divide-white/6">
                    {FEATURE_POINTS_TABLE.map((row) => (
                      <div
                        key={row.pos}
                        className="px-5 py-2.5 flex items-center justify-between text-sm"
                      >
                        <span className="font-mono-num text-[#B6BDC9]">
                          {row.pos}
                        </span>
                        <span className="font-mono-num font-bold text-[#F5F7FA]">
                          {row.pts} pts
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border border-white/10 bg-[#12141A] rounded-md overflow-hidden">
                  <div className="px-5 py-3 border-b border-white/10 bg-[#0E1015]">
                    <h3 className="font-display italic font-bold text-base uppercase tracking-wide text-[#F5F7FA]">
                      Sprint Race Points
                    </h3>
                  </div>
                  <div className="divide-y divide-white/6">
                    {SPRINT_POINTS_TABLE.map((row) => (
                      <div
                        key={row.pos}
                        className="px-5 py-2.5 flex items-center justify-between text-sm"
                      >
                        <span className="font-mono-num text-[#B6BDC9]">
                          {row.pos}
                        </span>
                        <span className="font-mono-num font-bold text-[#F5F7FA]">
                          {row.pts} pts
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {/* TAB: SF23 & FLAGS */}
        {activeTab === 'sf23' && (
          <>
            <section className="space-y-4">
              <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA]">
                SF23 Technical &amp; Session Rules
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {SF23_REGULATIONS.map((item) => (
                  <div
                    key={item.code}
                    className="border border-white/10 bg-[#12141A] rounded-md p-6 space-y-2"
                  >
                    <p className="font-display italic font-bold text-xs tracking-[0.12em] uppercase text-[#FF6B00]">
                      {item.code}
                    </p>
                    <h3 className="font-display-italic text-xl uppercase text-[#F5F7FA]">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#B6BDC9] leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA]">
                Flag &amp; Safety Car Notices
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {FLAG_NOTICES.map((flag) => (
                  <div
                    key={flag.code}
                    className="border border-white/10 bg-[#12141A] rounded-md p-6 space-y-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-xs shrink-0"
                        style={{ backgroundColor: flag.accent }}
                        aria-hidden="true"
                      />
                      <p className="font-display italic font-bold text-xs tracking-[0.12em] uppercase text-[#D1D7E0]">
                        {flag.code}
                      </p>
                    </div>
                    <h3 className="font-display-italic text-xl uppercase text-[#F5F7FA]">
                      {flag.title}
                    </h3>
                    <p className="text-sm text-[#B6BDC9] leading-relaxed">
                      {flag.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {/* TAB: SPORTING REGULATIONS §1–§17 */}
        {activeTab === 'sporting' && (
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA]">
                  Sporting Regulations · v1.0
                </h2>
                <p className="text-xs text-[#9AA3B2] mt-1">
                  Sections §1–§17 (see the Penalties tab for §13 bands and §14
                  severity levels).
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-[#9AA3B2] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search rules (e.g. dive-bomb, 7.6)..."
                  className="w-full pl-9 pr-3 py-2 bg-[#12141A] border border-white/12 rounded-sm text-sm text-[#F5F7FA] placeholder:text-[#6B7485] focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
            </div>

            <div className="space-y-3">
              {filteredSections.map((sec) => {
                const isOpen =
                  search.trim().length > 0 || openSectionIds.has(sec.id);
                return (
                  <div
                    key={sec.id}
                    className="border border-white/10 bg-[#12141A] rounded-md overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSection(sec.id)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                    >
                      <div className="flex items-baseline gap-3 min-w-0">
                        <span className="font-mono-num text-sm font-bold text-[#FF6B00] shrink-0">
                          {sec.number}
                        </span>
                        <span className="font-display-italic text-xl sm:text-2xl uppercase text-[#F5F7FA] truncate">
                          {sec.title}
                        </span>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-5 h-5 text-[#9AA3B2] shrink-0" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-[#9AA3B2] shrink-0" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="border-t border-white/8 divide-y divide-white/6">
                        {sec.clauses.map((clause) => (
                          <div
                            key={clause.code}
                            className="px-5 py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2 text-sm"
                          >
                            <div className="sm:col-span-3 flex items-baseline gap-2.5">
                              <span className="font-mono-num text-xs font-bold text-[#9AA3B2] shrink-0">
                                {clause.code}
                              </span>
                              <span className="font-semibold text-[#F5F7FA]">
                                {clause.title}
                              </span>
                            </div>
                            <p className="sm:col-span-9 text-[#B6BDC9] leading-relaxed">
                              {clause.text}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {filteredSections.length === 0 && (
                <div className="border border-white/10 bg-[#12141A] rounded-md p-10 text-center">
                  <p className="font-display-italic text-xl uppercase text-[#F5F7FA]">
                    No Matching Clauses Found
                  </p>
                  <p className="text-xs text-[#9AA3B2] mt-1">
                    Try another keyword such as "track limits", "overtake", or
                    "appeal".
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB: PENALTIES */}
        {activeTab === 'penalties' && (
          <>
            <section className="f1-panel-bg border border-white/12 rounded-md p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="font-display italic font-bold text-xs tracking-[0.12em] uppercase text-[#FF6B00] mb-1">
                  §11.2 Official Formula
                </p>
                <h2 className="font-display-italic text-2xl sm:text-4xl uppercase text-[#F5F7FA]">
                  Total Penalty = Time Compensation (A) + Fixed Penalty (B)
                </h2>
              </div>
              <span className="font-mono-num text-xs text-[#B6BDC9] shrink-0">
                24-Hour Appeal Window (§17.4)
              </span>
            </section>

            {/* §13 Fixed Additional Penalties */}
            <section className="space-y-4">
              <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA]">
                §13 Fixed Additional Penalties (B)
              </h2>
              <div className="border border-white/10 bg-[#12141A] rounded-md overflow-hidden divide-y divide-white/8">
                {PENALTY_BANDS.map((band) => (
                  <div
                    key={band.code}
                    className="p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
                  >
                    <div className="md:col-span-3">
                      <span
                        className={`font-display-italic text-xl uppercase ${
                          band.accent ? 'text-[#FF6B00]' : 'text-[#F5F7FA]'
                        }`}
                      >
                        {band.label}
                      </span>
                    </div>
                    <p className="md:col-span-9 text-sm text-[#B6BDC9] leading-relaxed">
                      {band.summary}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* §14 Severity Table + §16 Evidence Order */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 space-y-4">
                <h2 className="font-display-italic text-2xl uppercase text-[#F5F7FA]">
                  §14 Incident Severity Bands
                </h2>
                <div className="border border-white/10 bg-[#12141A] rounded-md overflow-hidden divide-y divide-white/8">
                  {SEVERITY_LEVELS.map((sev) => (
                    <div
                      key={sev.level}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <span className="font-mono-num text-xs font-bold text-[#FF6B00] pt-0.5 shrink-0">
                          {sev.level}
                        </span>
                        <div>
                          <p className="font-semibold text-sm text-[#F5F7FA]">
                            {sev.name}
                          </p>
                          <p className="text-xs text-[#B6BDC9] mt-0.5">
                            {sev.criteria}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-[#F5F7FA] shrink-0">
                        {sev.penalty}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 space-y-4">
                <h2 className="font-display-italic text-2xl uppercase text-[#F5F7FA]">
                  §16 Evidence Priority
                </h2>
                <div className="border border-white/10 bg-[#12141A] rounded-md divide-y divide-white/8">
                  {EVIDENCE_PRIORITY.map((item, idx) => (
                    <div
                      key={item}
                      className="px-4 py-3 flex items-center gap-3 text-sm"
                    >
                      <span className="font-mono-num text-xs font-bold text-[#FF6B00] w-5 shrink-0">
                        {idx + 1}.
                      </span>
                      <span className="text-[#D1D7E0]">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {/* TAB: LIVERY REGULATIONS */}
        {activeTab === 'livery' && (
          <section className="space-y-4">
            <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA]">
              Mandatory Livery Regulations
            </h2>
            <p className="text-sm text-[#9AA3B2] max-w-3xl">
              All Dallara SF23 entries (Toyota or Honda only) must display the
              following required markings to compete in Season 1.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {LIVERY_REGULATIONS.map((item) => (
                <div
                  key={item.number}
                  className="border border-white/10 bg-[#12141A] rounded-md p-6 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-xs font-bold text-[#FF6B00]">
                      RULE {item.number}
                    </span>
                    <span className="font-display italic font-bold text-xs tracking-[0.06em] uppercase text-[#9AA3B2]">
                      {item.zone}
                    </span>
                  </div>
                  <p className="text-sm text-[#D1D7E0] leading-relaxed">
                    {item.requirement}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
