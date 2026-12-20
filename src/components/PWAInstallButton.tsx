import { Download, Share, Smartphone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showIOSGuide]);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-1.5 font-display italic font-bold uppercase tracking-[0.06em] rounded-sm bg-[#FF6B00] hover:bg-[#E05E00] text-white transition-colors whitespace-nowrap cursor-pointer ${
          compact ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-2 text-xs w-full'
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 font-display italic font-bold uppercase tracking-[0.06em] rounded-sm bg-[#161820] hover:bg-[#232936] border border-white/15 text-[#F5F7FA] transition-colors whitespace-nowrap cursor-pointer ${
            compact ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-2 text-xs w-full'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
          Get App
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label="Install DSS Racing on iPhone or iPad"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm bg-[#12141A] border border-white/15 rounded-md p-6 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display italic font-bold text-xs tracking-[0.1em] uppercase text-[#FF6B00]">
                    Free App Install
                  </p>
                  <h3 className="font-display-italic text-2xl uppercase text-[#F5F7FA] mt-0.5">
                    Add to Home Screen
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="p-1 text-[#9AA3B2] hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="space-y-2.5 text-sm text-[#D1D7E0] leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-[#FF6B00] font-bold">1.</span>
                  <span>
                    Tap the <strong className="text-[#F5F7FA]">Share</strong>{' '}
                    <Share className="inline w-3.5 h-3.5 mx-0.5 text-[#FF6B00]" />{' '}
                    button in Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-[#FF6B00] font-bold">2.</span>
                  <span>
                    Scroll down and tap{' '}
                    <strong className="text-[#F5F7FA]">Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-[#FF6B00] font-bold">3.</span>
                  <span>
                    Tap <strong className="text-[#F5F7FA]">Add</strong> to launch{' '}
                    <strong className="text-[#F5F7FA]">DSS Racing</strong> full-screen.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 bg-[#FF6B00] hover:bg-[#E05E00] text-white font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm transition-colors cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
