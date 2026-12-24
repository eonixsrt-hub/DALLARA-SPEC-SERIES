import { useRef } from 'react';
import { AppLanguage, t, TranslationKey } from '../lib/i18n';
import { PageRoute } from '../types/league';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
  language?: AppLanguage;
  isAdmin?: boolean;
  onOpenWelcome?: () => void;
  onSecretRadio?: () => void;
  onSecretLights?: () => void;
}

const FOOTER_LINKS: [PageRoute, TranslationKey][] = [
  ['home', 'nav.home'],
  ['news', 'nav.news'],
  ['standings', 'nav.standings'],
  ['calendar', 'nav.calendar'],
  ['drivers', 'nav.drivers'],
  ['teams', 'nav.teams'],
  ['store', 'nav.store'],
  ['sponsors', 'nav.sponsors'],
  ['membership', 'nav.membership'],
  ['rules', 'nav.rules'],
  ['fantasy', 'nav.fantasy'],
  ['settings', 'nav.settings'],
  ['bugs', 'nav.bugs'],
  ['privacy', 'nav.privacy'],
];

export function Footer({
  onNavigate,
  language = 'en-GB',
  isAdmin = false,
  onOpenWelcome,
  onSecretRadio,
  onSecretLights,
}: FooterProps) {
  const logoTapRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 });
  const copyTapRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 });

  const go = (p: PageRoute) => {
    onNavigate(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFooterLogoClick = () => {
    const now = Date.now();
    if (now - logoTapRef.current.lastAt < 700) {
      logoTapRef.current.count += 1;
    } else {
      logoTapRef.current.count = 1;
    }
    logoTapRef.current.lastAt = now;
    if (logoTapRef.current.count >= 5) {
      logoTapRef.current.count = 0;
      onSecretRadio?.();
      return;
    }
    go('home');
  };

  const handleCopyrightClick = () => {
    const now = Date.now();
    if (now - copyTapRef.current.lastAt < 800) {
      copyTapRef.current.count += 1;
    } else {
      copyTapRef.current.count = 1;
    }
    copyTapRef.current.lastAt = now;
    if (copyTapRef.current.count >= 3) {
      copyTapRef.current.count = 0;
      onSecretLights?.();
    }
  };

  return (
    <footer className="border-t border-white/10 bg-[#0A0B0E] mt-20">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <button
            type="button"
            onClick={handleFooterLogoClick}
            className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] rounded-sm"
          >
            <img
              src="/assets/aistudio/IMG_2685_80ae2bff.jpeg"
              alt="Dallara Spec Series"
              className="dss-footer-logo-img h-10 sm:h-11 w-auto object-contain invert mix-blend-screen"
            />
          </button>
          <p className="text-xs text-[#9AA3B2] mt-2">
            Season 1 · Gran Turismo 7 Super Formula SF23 Championship
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-sm font-medium text-[#9AA3B2]"
        >
          {FOOTER_LINKS.map(([route, labelKey]) => (
            <button
              key={route}
              type="button"
              onClick={() => go(route)}
              className="hover:text-[#F5F7FA] transition-colors cursor-pointer"
            >
              {t(language, labelKey)}
            </button>
          ))}
          {isAdmin && onOpenWelcome && (
            <button
              type="button"
              onClick={onOpenWelcome}
              className="text-[#FF6B00] hover:text-[#F5F7FA] transition-colors cursor-pointer"
            >
              Opening Page
            </button>
          )}
        </nav>

        <p
          onClick={handleCopyrightClick}
          className="text-xs text-[#6B7485] select-none"
        >
          © 2026 Dallara Spec Series
        </p>
      </div>
    </footer>
  );
}
