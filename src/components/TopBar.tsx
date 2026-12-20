import { User } from 'firebase/auth';
import { Check, Copy, LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { PageRoute, TierMode } from '../types/league';

interface TopBarProps {
  activePage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  tier: TierMode;
  onChangeTier: (tier: TierMode) => void;
  user: User | null;
  isAdmin: boolean;
  isOwner: boolean;
  onOpenEditors: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: PageRoute; label: string }[] = [
  { id: 'home', label: 'HOME' },
  { id: 'news', label: 'NEWS' },
  { id: 'standings', label: 'STANDINGS' },
  { id: 'calendar', label: 'CALENDAR' },
  { id: 'drivers', label: 'DRIVERS' },
  { id: 'teams', label: 'TEAMS' },
  { id: 'store', label: 'STORE' },
  { id: 'rules', label: 'RULES' },
  { id: 'fantasy', label: 'FANTASY' },
];

export function TopBar({
  activePage,
  onNavigate,
  tier,
  onChangeTier,
  user,
  isAdmin,
  isOwner,
  onOpenEditors,
  onSignIn,
  onSignOut,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const handleCopyEditorId = async () => {
    if (!user?.uid) return;
    try {
      await navigator.clipboard.writeText(user.uid);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = user.uid;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleNav = (page: PageRoute) => {
    onNavigate(page);
    setMobileMenuOpen(false);
    setAccountOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTier = (nextTier: TierMode) => {
    onChangeTier(nextTier);
    setMobileMenuOpen(false);
    setAccountOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const displayName =
    user?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || 'ACCOUNT';

  return (
    <header className="sticky top-0 z-40 border-t-2 border-t-[#FF6B00] border-b border-b-white/10 bg-[#0A0B0E]/95 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto h-[58px] px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          {/* Brand mark with official DSS shield emblem */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="font-display-italic text-lg sm:text-xl tracking-tight whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] rounded-sm"
          >
            <img
              src="/assets/aistudio/IMG_2684_f3495f0c.jpeg"
              alt="DSS shield logo"
              className="h-7 w-auto object-contain invert mix-blend-screen shrink-0 -my-1"
            />
            <span className="text-[#F5F7FA]">
              DALLARA <span className="text-[#FF6B00]">SPEC SERIES</span>
            </span>
          </button>

          {/* Compact D1 / D2 Tier Switcher */}
          <div
            className="hidden sm:flex items-center bg-[#14161D] border border-white/12 rounded-sm p-0.5 shrink-0"
            role="group"
            aria-label="Championship tier switcher"
          >
            {(['d1', 'd2'] as TierMode[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleTier(t)}
                className={`px-2 py-0.5 font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-xs transition-colors cursor-pointer ${
                  tier === t
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                }`}
              >
                {t.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Single-line uppercase condensed F1 nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-3.5 xl:gap-5 h-full"
        >
          {NAV_ITEMS.map((item) => {
            const isShared = item.id === 'rules' || item.id === 'store';
            const active =
              tier === 'd1'
                ? activePage === item.id
                : isShared && activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (tier === 'd2' && !isShared) {
                    onChangeTier('d1');
                  }
                  handleNav(item.id);
                }}
                className={`relative h-full inline-flex items-center font-display italic font-bold text-[13px] xl:text-[14px] tracking-[0.05em] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none ${
                  active
                    ? 'text-[#F5F7FA]'
                    : 'text-[#A0A8B8] hover:text-[#F5F7FA]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#FF6B00]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Primary action */}
        <div className="relative flex items-center gap-2 shrink-0">
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((prev) => !prev)}
                className="px-4 py-1.5 font-display italic font-bold text-sm tracking-[0.05em] uppercase text-[#F5F7FA] bg-[#161820] border border-white/15 rounded-sm hover:border-[#FF6B00]/70 transition-colors whitespace-nowrap shrink-0 max-w-[150px] truncate cursor-pointer"
              >
                {displayName}
              </button>
              {accountOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-[#12141A] border border-white/12 rounded-sm p-2 shadow-2xl z-50">
                  <div className="px-3 py-2 border-b border-white/10 mb-1">
                    <p className="text-sm font-semibold text-[#F5F7FA] truncate">
                      {user.displayName || displayName}
                    </p>
                    <p className="text-xs text-[#9AA3B2] truncate">
                      {isOwner
                        ? 'League Owner'
                        : isAdmin
                          ? 'Editor / Race Director'
                          : 'Fantasy Manager'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNav('fantasy')}
                    className="w-full text-left px-3 py-2 text-sm text-[#D1D7E0] hover:bg-white/5 rounded-sm transition-colors cursor-pointer"
                  >
                    My Fantasy Team
                  </button>
                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        onOpenEditors();
                      }}
                      className="w-full flex items-center gap-2 text-left px-3 py-2 text-sm text-[#D1D7E0] hover:bg-white/5 rounded-sm transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#FF6B00] shrink-0" />
                      Manage Editors
                    </button>
                  )}
                  {!isOwner && (
                    <button
                      type="button"
                      onClick={handleCopyEditorId}
                      className="w-full flex items-center gap-2 text-left px-3 py-2 text-sm text-[#D1D7E0] hover:bg-white/5 rounded-sm transition-colors cursor-pointer"
                    >
                      {copiedId ? (
                        <>
                          <Check className="w-4 h-4 text-[#34A853] shrink-0" />
                          Copied Editor ID
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 text-[#9AA3B2] shrink-0" />
                          Copy My Editor ID
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      onSignOut();
                    }}
                    className="w-full flex items-center gap-2 text-left px-3 py-2 text-sm text-[#FF6B00] hover:bg-white/5 rounded-sm transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-1.5 font-display italic font-bold text-sm tracking-[0.06em] uppercase text-[#F5F7FA] hover:text-[#FF6B00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              SIGN IN
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}
            className="lg:hidden p-2 text-[#F5F7FA] hover:bg-white/5 rounded-sm cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#0A0B0E] border-t border-white/10 px-4 py-3 space-y-2.5">
          <div className="flex items-center gap-1.5 sm:hidden">
            {(['d1', 'd2'] as TierMode[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleTier(t)}
                className={`flex-1 py-2 font-display italic font-bold text-xs tracking-[0.08em] uppercase rounded-sm transition-colors cursor-pointer ${
                  tier === t
                    ? 'bg-[#FF6B00] text-white'
                    : 'bg-[#12141A] text-[#A0A8B8]'
                }`}
              >
                {t === 'd1' ? 'DALLARA 1 (D1)' : 'DALLARA 2 (D2)'}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isShared = item.id === 'rules' || item.id === 'store';
              const active =
                tier === 'd1'
                  ? activePage === item.id
                  : isShared && activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (tier === 'd2' && !isShared) {
                      onChangeTier('d1');
                    }
                    handleNav(item.id);
                  }}
                  className={`text-left px-3 py-2 font-display italic font-bold text-sm tracking-[0.06em] rounded-sm transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FF6B00] text-white'
                      : 'bg-[#12141A] text-[#A0A8B8] hover:text-[#F5F7FA]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
