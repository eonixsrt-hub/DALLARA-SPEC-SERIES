import { RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const TRIGGER_THRESHOLD_PX = 72;
const MAX_PULL_PX = 108;
const RESISTANCE = 0.48;

function getScrollTop(): number {
  return (
    window.scrollY ||
    document.documentElement.scrollTop ||
    document.body.scrollTop ||
    0
  );
}

function hasScrollableAncestor(target: EventTarget | null): boolean {
  let node = target instanceof Element ? target : null;
  while (node && node !== document.body && node !== document.documentElement) {
    if (
      node.getAttribute('role') === 'dialog' ||
      node.getAttribute('aria-modal') === 'true'
    ) {
      return true;
    }
    const tag = node.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      return true;
    }
    const style = window.getComputedStyle(node);
    const canScrollY =
      (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
      node.scrollHeight > node.clientHeight + 2;
    if (canScrollY && node.scrollTop > 0) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

async function refreshApp(): Promise<'reloaded' | 'offline'> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 'offline';
  }
  // Ask the service worker to check for a newly deployed version before reloading
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await Promise.race([
          reg.update(),
          new Promise<void>((resolve) => window.setTimeout(resolve, 1400)),
        ]);
      }
    } catch {
      // Proceed with reload even if update check times out or fails
    }
  }
  await new Promise<void>((resolve) => window.setTimeout(resolve, 260));
  window.location.reload();
  return 'reloaded';
}

export function PullToRefresh() {
  const [pullDistance, setPullDistance] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'pulling' | 'refreshing' | 'offline'>('idle');

  const startYRef = useRef<number | null>(null);
  const startXRef = useRef<number | null>(null);
  const trackingRef = useRef(false);
  const pullRef = useRef(0);
  const phaseRef = useRef(phase);
  const hapticFiredRef = useRef(false);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    const resetPull = () => {
      startYRef.current = null;
      startXRef.current = null;
      trackingRef.current = false;
      hapticFiredRef.current = false;
      pullRef.current = 0;
      setPullDistance(0);
      if (phaseRef.current === 'pulling') {
        setPhase('idle');
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (phaseRef.current === 'refreshing' || phaseRef.current === 'offline') return;
      if (e.touches.length !== 1) return;
      if (getScrollTop() > 1) return;
      if (hasScrollableAncestor(e.target)) return;

      startYRef.current = e.touches[0].clientY;
      startXRef.current = e.touches[0].clientX;
      trackingRef.current = true;
      hapticFiredRef.current = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!trackingRef.current || startYRef.current === null || startXRef.current === null) {
        return;
      }
      if (e.touches.length !== 1 || getScrollTop() > 1) {
        resetPull();
        return;
      }

      const deltaY = e.touches[0].clientY - startYRef.current;
      const deltaX = Math.abs(e.touches[0].clientX - startXRef.current);

      // Ignore horizontal swipes (e.g. carousels or tab bars)
      if (deltaY <= 0 || (pullRef.current === 0 && deltaX > deltaY)) {
        if (pullRef.current > 0) {
          resetPull();
        } else if (deltaX > 12 || deltaY < -8) {
          trackingRef.current = false;
        }
        return;
      }

      // Only claim the gesture once clearly pulling down at top
      const dampened = Math.min(MAX_PULL_PX, deltaY * RESISTANCE);
      if (dampened > 10) {
        if (e.cancelable) {
          e.preventDefault();
        }
        pullRef.current = dampened;
        setPullDistance(dampened);
        if (phaseRef.current !== 'pulling') {
          setPhase('pulling');
        }
        if (dampened >= TRIGGER_THRESHOLD_PX && !hapticFiredRef.current) {
          hapticFiredRef.current = true;
          try {
            navigator.vibrate?.(12);
          } catch {
            // Haptics unavailable on this device
          }
        } else if (dampened < TRIGGER_THRESHOLD_PX && hapticFiredRef.current) {
          hapticFiredRef.current = false;
        }
      }
    };

    const onTouchEnd = () => {
      if (!trackingRef.current) return;
      const pulled = pullRef.current;
      startYRef.current = null;
      startXRef.current = null;
      trackingRef.current = false;
      hapticFiredRef.current = false;

      if (pulled >= TRIGGER_THRESHOLD_PX && phaseRef.current === 'pulling') {
        pullRef.current = 64;
        setPullDistance(64);
        setPhase('refreshing');
        void refreshApp().then((status) => {
          if (status === 'offline') {
            setPhase('offline');
            window.setTimeout(() => {
              pullRef.current = 0;
              setPullDistance(0);
              setPhase('idle');
            }, 1800);
          }
        });
      } else {
        resetPull();
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    };
  }, []);

  if (phase === 'idle' && pullDistance === 0) return null;

  const progress = Math.min(1, pullDistance / TRIGGER_THRESHOLD_PX);
  const ready = pullDistance >= TRIGGER_THRESHOLD_PX;
  const label =
    phase === 'refreshing'
      ? 'Refreshing…'
      : phase === 'offline'
        ? 'Offline — cached data'
        : ready
          ? 'Release to refresh'
          : 'Pull to refresh';

  return (
    <div
      aria-live="polite"
      className="fixed left-1/2 top-0 z-50 pointer-events-none select-none flex items-center justify-center"
      style={{
        transform: `translate(-50%, ${Math.round(pullDistance - 48)}px)`,
        opacity: phase === 'idle' ? 0 : Math.min(1, 0.35 + progress * 0.65),
        transition:
          phase === 'pulling'
            ? 'none'
            : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease',
      }}
    >
      <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-sm bg-[#12141A] border border-white/15 shadow-lg">
        <RefreshCw
          className={`w-4 h-4 shrink-0 transition-colors ${
            phase === 'refreshing'
              ? 'animate-spin text-[#FF6B00]'
              : ready
                ? 'text-[#FF6B00]'
                : 'text-[#9AA3B2]'
          }`}
          style={
            phase === 'refreshing'
              ? undefined
              : { transform: `rotate(${Math.round(progress * 270)}deg)` }
          }
        />
        <span className="font-display italic font-bold text-xs tracking-[0.08em] uppercase text-[#F5F7FA] whitespace-nowrap">
          {label}
        </span>
      </div>
    </div>
  );
}
