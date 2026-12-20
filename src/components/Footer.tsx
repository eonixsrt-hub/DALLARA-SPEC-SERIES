import { PageRoute } from '../types/league';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const go = (p: PageRoute) => {
    onNavigate(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-white/10 bg-[#0A0B0E] mt-20">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <button
            type="button"
            onClick={() => go('home')}
            className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] rounded-sm"
          >
            <img
              src="/assets/aistudio/IMG_2685_80ae2bff.jpeg"
              alt="Dallara Spec Series"
              className="h-10 sm:h-11 w-auto object-contain invert mix-blend-screen"
            />
          </button>
          <p className="text-xs text-[#9AA3B2] mt-2">
            Season 1 · Gran Turismo 7 Super Formula SF23 Championship
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-5 font-display italic font-bold text-sm tracking-[0.06em] text-[#9AA3B2]"
        >
          {(
            [
              ['home', 'HOME'],
              ['news', 'NEWS'],
              ['standings', 'STANDINGS'],
              ['calendar', 'CALENDAR'],
              ['drivers', 'DRIVERS'],
              ['teams', 'TEAMS'],
              ['store', 'STORE'],
              ['rules', 'RULES'],
              ['fantasy', 'FANTASY'],
            ] as [PageRoute, string][]
          ).map(([route, label]) => (
            <button
              key={route}
              type="button"
              onClick={() => go(route)}
              className="hover:text-[#F5F7FA] transition-colors cursor-pointer"
            >
              {label}
            </button>
          ))}
        </nav>

        <p className="text-xs text-[#6B7485]">© 2026 Dallara Spec Series</p>
      </div>
    </footer>
  );
}
