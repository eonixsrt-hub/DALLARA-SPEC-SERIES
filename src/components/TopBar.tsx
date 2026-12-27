import { User } from 'firebase/auth';
import {
  Bug,
  Check,
  Copy,
  LogOut,
  Menu,
  Pencil,
  Settings,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getIconBgMeta, IconBgStyle } from '../hooks/useUserSettings';
import { AppLanguage, t, TranslationKey } from '../lib/i18n';
import { APP_VERSION, PageRoute, TierMode } from '../types/league';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  activePage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  tier: TierMode;
  onChangeTier: (tier: TierMode) => void;
  user: User | null;
  isAdmin: boolean;
  isOwner: boolean;
  iconBg?: IconBgStyle;
  username?: string;
  avatarUrl?: string;
  language?: AppLanguage;
  onOpenEditors: () => void;
  onOpenTeamEditor?: () => void;
  onSignIn: () => void;
  signingIn?: boolean;
  onSignOut: () => void;
  onSecretPitWall?: () => void;
  onSecretCodebreaker?: () => void;
}

const NAV_ITEMS: { id: PageRoute; labelKey: TranslationKey }[] = [
  { id: 'home', labelKey: 'nav.home' },
  { id: 'news', labelKey: 'nav.news' },
  { id: 'standings', labelKey: 'nav.standings' },
  { id: 'calendar', labelKey: 'nav.calendar' },
  { id: 'drivers', labelKey: 'nav.drivers' },
  { id: 'teams', labelKey: 'nav.teams' },
  { id: 'store', labelKey: 'nav.store' },
  { id: 'sponsors', labelKey: 'nav.sponsors' },
  { id: 'membership', labelKey: 'nav.membership' },
  { id: 'rules', labelKey: 'nav.rules' },
  { id: 'fantasy', labelKey: 'nav.fantasy' },
];

export function TopBar({
  activePage,
  onNavigate,
  tier,
  onChangeTier,
  user,
  isAdmin,
  isOwner,
  iconBg = 'black',
  username = '',
  avatarUrl = '',
  language = 'en-GB',
  onOpenEditors,
  onOpenTeamEditor,
  onSignIn,
  signingIn = false,
  onSignOut,
  onSecretPitWall,
  onSecretCodebreaker,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const copiedTimerRef = useRef<number | null>(null);
  const logoTapRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 });
  const tierTapRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 });

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const iconMeta = getIconBgMeta(iconBg);
  const effectiveAvatar = avatarUrl || user?.photoURL || '';

  useEffect(() => {
    setAvatarFailed(false);
  }, [effectiveAvatar]);

  useEffect(() => {
    if (!accountOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setAccountOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [accountOpen]);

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
    if (copiedTimerRef.current !== null) {
      window.clearTimeout(copiedTimerRef.current);
    }
    copiedTimerRef.current = window.setTimeout(() => {
      setCopiedId(false);
      copiedTimerRef.current = null;
    }, 2000);
  };

  const handleNav = (page: PageRoute) => {
    onNavigate(page);
    setMobileMenuOpen(false);
    setAccountOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTier = (nextTier: TierMode) => {
    const now = Date.now();
    if (nextTier !== tier) {
      if (now - tierTapRef.current.lastAt < 900) {
        tierTapRef.current.count += 1;
      } else {
        tierTapRef.current.count = 1;
      }
      tierTapRef.current.lastAt = now;
      if (tierTapRef.current.count >= 6) {
        tierTapRef.current.count = 0;
        onSecretCodebreaker?.();
      }
    }
    onChangeTier(nextTier);
    setMobileMenuOpen(false);
    setAccountOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBrandClick = () => {
    const now = Date.now();
    if (now - logoTapRef.current.lastAt < 700) {
      logoTapRef.current.count += 1;
    } else {
      logoTapRef.current.count = 1;
    }
    logoTapRef.current.lastAt = now;
    if (logoTapRef.current.count >= 5) {
      logoTapRef.current.count = 0;
      onSecretPitWall?.();
      return;
    }
    handleNav('home');
  };

  const displayName =
    username.trim() ||
    user?.displayName?.split(' ')[0] ||
    user?.email?.split('@')[0] ||
    'ACCOUNT';

  return (
    <header className="sticky top-0 z-40 border-t-2 border-t-[#FF6B00] border-b border-b-white/10 bg-[#0A0B0E]/95 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto h-[58px] px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          {/* Brand mark with dynamic app-icon background badge */}
          <button
            type="button"
            onClick={handleBrandClick}
            className="font-display-italic text-lg sm:text-xl tracking-tight whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] rounded-sm"
          >
            <span
              data-keep-dark="true"
              className="w-8 h-8 rounded-[7px] border flex items-center justify-center shrink-0 overflow-hidden relative"
              style={{
                background: iconMeta.cssBackground,
                borderColor: iconMeta.borderColor,
              }}
            >
              {(iconBg === 'pride' || iconBg === 'multicolour') && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-[radial-gradient(circle,rgba(10,11,14,0.48)_0%,rgba(10,11,14,0)_74%)]"
                />
              )}
              <img
                src="/assets/aistudio/IMG_2684_f3495f0c.jpeg"
                alt="DSS shield logo"
                className={`relative h-5 w-5 object-contain invert mix-blend-screen shrink-0 ${
                  iconBg === 'blm' ? '-translate-y-[1.5px]' : ''
                }`}
              />
            </span>
            <span className="flex flex-col items-start text-left leading-none">
              <span className="text-[#F5F7FA] leading-none">
                DALLARA <span className="text-[#FF6B00]">SPEC SERIES</span>
              </span>
              <span className="dss-version-label mt-0.5 text-[9px] font-sans font-medium tracking-[0.14em] uppercase leading-none">
                {APP_VERSION}
              </span>
            </span>
          </button>

          {/* Compact D1 / D2 Tier Switcher */}
          <div
            className="hidden sm:flex items-center bg-[#14161D] border border-white/12 rounded-sm p-0.5 shrink-0"
            role="group"
            aria-label="Championship tier switcher"
          >
            {(['d1', 'd2'] as TierMode[]).map((tMode) => (
              <button
                key={tMode}
                type="button"
                onClick={() => handleTier(tMode)}
                className={`px-2 py-0.5 font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-xs transition-colors cursor-pointer ${
                  tier === tMode
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-[#9AA3B2] hover:text-[#F5F7FA]'
                }`}
              >
                {tMode.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Single-line uppercase condensed F1 nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-2 xl:gap-3.5 h-full"
        >
          {NAV_ITEMS.map((item) => {
            const isShared =
              item.id === 'rules' ||
              item.id === 'store' ||
              item.id === 'sponsors' ||
              item.id === 'membership' ||
              item.id === 'settings' ||
              item.id === 'bugs' ||
              item.id === 'privacy';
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
                className={`relative h-full inline-flex items-center font-display italic font-bold text-[11px] xl:text-[12.5px] tracking-[0.04em] xl:tracking-[0.05em] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none ${
                  active
                    ? 'text-[#F5F7FA]'
                    : 'text-[#A0A8B8] hover:text-[#F5F7FA]'
                }`}
              >
                {t(language, item.labelKey)}
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#FF6B00]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Primary actions & Account/Settings icon */}
        <div className="relative flex items-center gap-2 shrink-0">
          <div className="hidden xl:flex items-center">
            <PWAInstallButton compact />
          </div>

          {user ? (
            <div ref={accountMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((prev) => !prev)}
                className="px-3.5 py-1.5 font-display italic font-bold text-sm tracking-[0.05em] uppercase text-[#F5F7FA] bg-[#161820] border border-white/15 rounded-sm hover:border-[#FF6B00]/70 transition-colors whitespace-nowrap shrink-0 max-w-[136px] truncate cursor-pointer"
              >
                {displayName}
              </button>
              {accountOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-[#12141A] border border-white/12 rounded-sm p-2 shadow-2xl z-50">
                  <div className="px-3 py-2 border-b border-white/10 mb-1">
                    <p className="text-sm font-semibold text-[#F5F7FA] truncate">
                      {username.trim() || user.displayName || displayName}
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
                  <button
                    type="button"
                    onClick={() => handleNav('settings')}
                    className="w-full flex items-center gap-2 text-left px-3 py-2 text-sm text-[#D1D7E0] hover:bg-white/5 rounded-sm transition-colors cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-[#9AA3B2] shrink-0" />
                    Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav('bugs')}
                    className="w-full flex items-center gap-2 text-left px-3 py-2 text-sm text-[#D1D7E0] hover:bg-white/5 rounded-sm transition-colors cursor-pointer"
                  >
                    <Bug className="w-4 h-4 text-[#9AA3B2] shrink-0" />
                    Bug Report Centre
                  </button>
                  {isAdmin && onOpenTeamEditor && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        onOpenTeamEditor();
                      }}
                      className="w-full flex items-center gap-2 text-left px-3 py-2 text-sm text-[#D1D7E0] hover:bg-white/5 rounded-sm transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4 text-[#FF6B00] shrink-0" />
                      Team Editor
                    </button>
                  )}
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
                    {t(language, 'nav.signOut')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              disabled={signingIn}
              onClick={onSignIn}
              className="px-3 py-1.5 font-display italic font-bold text-sm tracking-[0.06em] uppercase text-[#F5F7FA] hover:text-[#FF6B00] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {signingIn ? 'SIGNING IN…' : t(language, 'nav.signIn')}
            </button>
          )}

          {/* Small account outline icon button linking straight to Settings */}
          <button
            type="button"
            onClick={() => handleNav('settings')}
            aria-label="Settings"
            title="Settings"
            className={`w-8 h-8 rounded-full border flex items-center justify-center overflow-hidden shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] ${
              activePage === 'settings'
                ? 'border-[#FF6B00] text-[#FF6B00] bg-[#FF6B00]/12'
                : 'border-white/20 text-[#D1D7E0] hover:border-[#FF6B00] hover:text-[#FF6B00] bg-[#161820]'
            }`}
          >
            {effectiveAvatar && !avatarFailed ? (
              <img
                src={effectiveAvatar}
                alt="Account settings"
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <UserIcon className="w-4 h-4" strokeWidth={2} />
            )}
          </button>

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
            {(['d1', 'd2'] as TierMode[]).map((tMode) => (
              <button
                key={tMode}
                type="button"
                onClick={() => handleTier(tMode)}
                className={`flex-1 py-2 font-display italic font-bold text-xs tracking-[0.08em] uppercase rounded-sm transition-colors cursor-pointer ${
                  tier === tMode
                    ? 'bg-[#FF6B00] text-white'
                    : 'bg-[#12141A] text-[#A0A8B8]'
                }`}
              >
                {tMode === 'd1' ? 'DALLARA 1 (D1)' : 'DALLARA 2 (D2)'}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              ...NAV_ITEMS,
              { id: 'settings' as PageRoute, labelKey: 'nav.settings' as TranslationKey },
              { id: 'bugs' as PageRoute, labelKey: 'nav.bugs' as TranslationKey },
              { id: 'privacy' as PageRoute, labelKey: 'nav.privacy' as TranslationKey },
            ].map(
              (item) => {
                const isShared =
                  item.id === 'rules' ||
                  item.id === 'store' ||
                  item.id === 'sponsors' ||
                  item.id === 'membership' ||
                  item.id === 'settings' ||
                  item.id === 'bugs' ||
                  item.id === 'privacy';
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
                    {t(language, item.labelKey)}
                  </button>
                );
              }
            )}
          </div>
          {!user && (
            <button
              type="button"
              disabled={signingIn}
              onClick={() => {
                setMobileMenuOpen(false);
                onSignIn();
              }}
              className="w-full py-2.5 bg-[#FF6B00] hover:bg-[#E05E00] disabled:opacity-60 text-white font-display italic font-bold text-sm tracking-[0.06em] uppercase rounded-sm transition-colors cursor-pointer"
            >
              {signingIn ? 'SIGNING IN…' : 'Sign in with Google'}
            </button>
          )}
          <div className="pt-1">
            <PWAInstallButton />
          </div>
        </div>
      )}
    </header>
  );
}
