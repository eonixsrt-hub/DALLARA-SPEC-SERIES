import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

const UPDATE_CHECK_THROTTLE_MS = 30_000;
const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000;
const RELOAD_COOLDOWN_MS = 15_000;
const RELOAD_TS_KEY = 'dss-pwa-last-reload-ts';

if (import.meta.env.PROD && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  try {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let isReloading = false;
    let lastUpdateCheck = 0;

    const safeReloadForUpdate = () => {
      if (!import.meta.env.PROD || !hadController || isReloading) return;
      try {
        const lastRaw = window.sessionStorage.getItem(RELOAD_TS_KEY);
        const lastTs = lastRaw ? Number(lastRaw) : 0;
        if (Number.isFinite(lastTs) && Date.now() - lastTs < RELOAD_COOLDOWN_MS) {
          return;
        }
        window.sessionStorage.setItem(RELOAD_TS_KEY, String(Date.now()));
      } catch {
        // Ignore sessionStorage restrictions in private/embedded browsers
      }
      isReloading = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', safeReloadForUpdate);

    registerSW({
      immediate: true,
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;

        const checkForUpdates = () => {
          const now = Date.now();
          if (now - lastUpdateCheck < UPDATE_CHECK_THROTTLE_MS) return;
          if (!navigator.onLine) return;
          lastUpdateCheck = now;
          registration.update().catch(() => {
            // Ignore transient network errors during background update checks
          });
        };

        // Check whenever the installed PWA returns to the foreground or reconnects
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            checkForUpdates();
          }
        });
        window.addEventListener('focus', checkForUpdates);
        window.addEventListener('online', checkForUpdates);

        // Gentle periodic check for long-running sessions
        window.setInterval(() => {
          if (document.visibilityState === 'visible') {
            checkForUpdates();
          }
        }, UPDATE_CHECK_INTERVAL_MS);
      },
      onRegisterError() {
        // Ignore service worker failures in restricted or automated browsers
      },
    });
  } catch {
    // Continue booting normally when service workers are blocked
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(<App />);
}
