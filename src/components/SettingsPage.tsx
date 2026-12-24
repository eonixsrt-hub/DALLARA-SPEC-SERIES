import { User } from 'firebase/auth';
import {
  Bell,
  Bug,
  Check,
  ChevronDown,
  Download,
  Globe,
  ImagePlus,
  Moon,
  Palette,
  RotateCcw,
  Search,
  ShieldCheck,
  Sun,
  Trash2,
  Type,
  User as UserIcon,
  X,
} from 'lucide-react';
import { ChangeEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  findLocaleEntry,
  getLocaleFlagCode,
  LocaleEntry,
  searchLocales,
  WORLD_LOCALES,
} from '../data/locales';
import {
  getIconBgMeta,
  ICON_BG_STYLES,
  IconBgStyle,
  NotificationPrefs,
  renderCustomIconDataUrl,
  TEXT_SIZE_OPTIONS,
  UserSettings,
} from '../hooks/useUserSettings';
import { t } from '../lib/i18n';
import { CountryFlag } from './CountryFlag';

interface SettingsPageProps {
  settings: UserSettings;
  user: User | null;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onUpdateNotificationPref: (key: keyof NotificationPrefs, value: boolean) => void;
  onResetSettings: () => void;
  onSignIn: () => void;
  onOpenBugCentre?: () => void;
  onOpenPrivacy?: () => void;
}

type NotifStatus =
  | 'granted'
  | 'denied'
  | 'default'
  | 'ios-install-required'
  | 'iframe-blocked'
  | 'insecure-context'
  | 'unsupported';

interface FeedbackMessage {
  type: 'success' | 'info' | 'error';
  text: string;
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    Boolean(nav.standalone) ||
    window.matchMedia?.('(display-mode: standalone)').matches
  );
}

function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function getNotificationStatus(): NotifStatus {
  if (typeof window === 'undefined') return 'unsupported';
  if (!window.isSecureContext) return 'insecure-context';

  const hasNotificationApi = 'Notification' in window;
  if (hasNotificationApi && Notification.permission === 'granted') {
    return 'granted';
  }

  if (isEmbeddedIframe()) {
    return 'iframe-blocked';
  }

  if (!hasNotificationApi) {
    return isIosDevice() && !isStandaloneMode()
      ? 'ios-install-required'
      : 'unsupported';
  }

  return Notification.permission;
}

function requestNotificationPermissionCompat(): Promise<NotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return Promise.reject(new Error('unsupported'));
  }
  return new Promise((resolve, reject) => {
    try {
      const maybePromise = Notification.requestPermission((result) => {
        resolve(result);
      });
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(resolve).catch(reject);
      }
    } catch (err) {
      reject(err);
    }
  });
}

async function deliverDeviceNotification(
  title: string,
  options: NotificationOptions
): Promise<boolean> {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const existingReg = await navigator.serviceWorker.getRegistration();
      const reg =
        existingReg ||
        (await Promise.race<ServiceWorkerRegistration | null>([
          navigator.serviceWorker.ready,
          new Promise<null>((resolve) =>
            window.setTimeout(() => resolve(null), 2500)
          ),
        ]));
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return true;
      }
    } catch {
      // Fall through to the Window Notification constructor on desktop browsers.
    }
  }

  if (typeof window !== 'undefined' && 'Notification' in window) {
    try {
      new Notification(title, options);
      return true;
    } catch {
      return false;
    }
  }

  return false;
}

function feedbackTextClass(type: FeedbackMessage['type']): string {
  if (type === 'success') return 'text-[#34A853]';
  if (type === 'info') return 'text-[#EAB308]';
  return 'text-[#FF6B00]';
}

const NOTIFICATION_ITEMS: {
  key: keyof NotificationPrefs;
  title: string;
  description: string;
}[] = [
  {
    key: 'raceReminders',
    title: 'Race Weekend Reminders',
    description: 'Alerts ahead of qualifying, sprint races, and lights out.',
  },
  {
    key: 'raceResults',
    title: 'Official Race Results',
    description: 'Notified when Race Direction publishes classified standings.',
  },
  {
    key: 'breakingNews',
    title: 'Paddock & Breaking News',
    description: 'Announcements, rule updates, and new feature stories.',
  },
  {
    key: 'fantasyReminders',
    title: 'Fantasy Lock Reminders',
    description: 'Reminders to pick your captain before the next DSS round.',
  },
];

async function resizeImageToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read image'));
      el.src = objectUrl;
    });
    const size = 192;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');

    const minSide = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - minSide) / 2;
    const sy = (img.naturalHeight - minSide) / 2;
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
    return canvas.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function SettingsPage({
  settings,
  user,
  onUpdateSettings,
  onUpdateNotificationPref,
  onResetSettings,
  onSignIn,
  onOpenBugCentre,
  onOpenPrivacy,
}: SettingsPageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const savedTimerRef = useRef<number | null>(null);
  const localeBoxRef = useRef<HTMLDivElement | null>(null);
  const [avatarUrlInput, setAvatarUrlInput] = useState(
    settings.avatarUrl.startsWith('https://') ? settings.avatarUrl : ''
  );
  const [avatarImgFailed, setAvatarImgFailed] = useState(false);
  const [avatarFeedback, setAvatarFeedback] = useState<FeedbackMessage | null>(
    null
  );
  const [downloadingIcon, setDownloadingIcon] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotifStatus>(() =>
    getNotificationStatus()
  );
  const [notifFeedback, setNotifFeedback] = useState<FeedbackMessage | null>(
    null
  );
  const [savedBanner, setSavedBanner] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const [localeQuery, setLocaleQuery] = useState('');
  const [localeMenuOpen, setLocaleMenuOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);

  const lang = settings.language;
  const activeIconMeta = getIconBgMeta(settings.iconBg);
  const activeLocale = useMemo(
    () => findLocaleEntry(settings.languageLocale || settings.language),
    [settings.languageLocale, settings.language]
  );
  const filteredLocales = useMemo(
    () => searchLocales(localeQuery),
    [localeQuery]
  );

  useEffect(() => {
    const syncPermission = () => {
      setNotifPermission(getNotificationStatus());
    };

    syncPermission();
    window.addEventListener('focus', syncPermission);
    document.addEventListener('visibilitychange', syncPermission);

    let permStatus: PermissionStatus | null = null;
    let active = true;
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'notifications' as PermissionName })
        .then((status) => {
          if (!active) return;
          permStatus = status;
          permStatus.onchange = syncPermission;
        })
        .catch(() => {
          // Permissions API not supported on all browsers (e.g. older Safari).
        });
    }

    return () => {
      active = false;
      window.removeEventListener('focus', syncPermission);
      document.removeEventListener('visibilitychange', syncPermission);
      if (permStatus) {
        permStatus.onchange = null;
      }
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setAvatarImgFailed(false);
    if (!settings.avatarUrl.startsWith('https://')) {
      setAvatarUrlInput('');
    }
  }, [settings.avatarUrl]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        localeBoxRef.current &&
        !localeBoxRef.current.contains(e.target as Node)
      ) {
        setLocaleMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [localeQuery]);

  useEffect(() => {
    if (!localeMenuOpen) return;
    const el = document.getElementById(`locale-option-${highlightedIdx}`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [highlightedIdx, localeMenuOpen]);

  const flashSaved = () => {
    setSavedBanner(true);
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => {
      setSavedBanner(false);
      savedTimerRef.current = null;
    }, 1600);
  };

  const handleSelectLocale = (entry: LocaleEntry) => {
    onUpdateSettings({
      language: entry.baseLang,
      languageLocale: entry.locale,
      countryName: entry.country,
    });
    setLocaleQuery('');
    setLocaleMenuOpen(false);
    flashSaved();
  };

  const handleLocaleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setLocaleMenuOpen(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!localeMenuOpen) {
        setLocaleMenuOpen(true);
        return;
      }
      setHighlightedIdx((prev) =>
        filteredLocales.length ? (prev + 1) % filteredLocales.length : 0
      );
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        filteredLocales.length
          ? (prev - 1 + filteredLocales.length) % filteredLocales.length
          : 0
      );
      return;
    }
    if (e.key === 'Enter' && localeMenuOpen && filteredLocales[highlightedIdx]) {
      e.preventDefault();
      handleSelectLocale(filteredLocales[highlightedIdx]);
    }
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFeedback(null);
    if (!file.type.startsWith('image/')) {
      setAvatarFeedback({
        type: 'error',
        text: 'Please pick a PNG, JPEG, or WebP image file.',
      });
      return;
    }
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setAvatarImgFailed(false);
      onUpdateSettings({ avatarUrl: dataUrl });
      setAvatarUrlInput('');
      setAvatarFeedback({ type: 'success', text: 'Profile photo updated.' });
      flashSaved();
    } catch {
      setAvatarFeedback({
        type: 'error',
        text: 'Could not load that image. Please try another file.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleApplyAvatarUrl = () => {
    const trimmed = avatarUrlInput.trim();
    if (!trimmed) {
      setAvatarImgFailed(false);
      onUpdateSettings({ avatarUrl: '' });
      setAvatarFeedback({ type: 'success', text: 'Profile photo cleared.' });
      return;
    }
    if (!trimmed.startsWith('https://')) {
      setAvatarFeedback({
        type: 'error',
        text: 'Image link must start with https://',
      });
      return;
    }
    setAvatarImgFailed(false);
    onUpdateSettings({ avatarUrl: trimmed });
    setAvatarFeedback({ type: 'success', text: 'Profile photo link saved.' });
    flashSaved();
  };

  const handleDownloadIcon = async () => {
    setDownloadingIcon(true);
    try {
      const dataUrl = await renderCustomIconDataUrl(settings.iconBg, 512, true);
      if (!dataUrl) return;
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `dss-icon-${settings.iconBg}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setDownloadingIcon(false);
    }
  };

  const explainNotificationStatus = (status: NotifStatus): FeedbackMessage => {
    switch (status) {
      case 'ios-install-required':
        return {
          type: 'info',
          text: 'On iPhone or iPad, tap Share → Add to Home Screen first, then open DSS Racing from your Home Screen to enable notifications.',
        };
      case 'iframe-blocked':
        return {
          type: 'info',
          text: 'Notifications cannot be enabled inside an embedded preview frame. Open the live site directly in your browser (dallara-spec-series.vercel.app) and try again.',
        };
      case 'insecure-context':
        return {
          type: 'error',
          text: 'Notifications require a secure HTTPS connection.',
        };
      case 'denied':
        return {
          type: 'error',
          text: 'Notifications are blocked for this site. Re-enable them in your phone or browser settings, then return here.',
        };
      case 'granted':
        return {
          type: 'success',
          text: 'Notifications are enabled for this device.',
        };
      case 'unsupported':
      default:
        return {
          type: 'error',
          text: 'This browser does not support device notifications.',
        };
    }
  };

  const handleRequestNotifications = async () => {
    setNotifFeedback(null);
    const status = getNotificationStatus();
    setNotifPermission(status);

    if (
      status === 'ios-install-required' ||
      status === 'iframe-blocked' ||
      status === 'insecure-context' ||
      status === 'unsupported' ||
      status === 'denied' ||
      status === 'granted'
    ) {
      setNotifFeedback(explainNotificationStatus(status));
      return;
    }

    try {
      const result = await requestNotificationPermissionCompat();
      setNotifPermission(result);
      if (result === 'granted') {
        setNotifFeedback({
          type: 'success',
          text: 'Notifications enabled for this device.',
        });
      } else if (result === 'denied') {
        setNotifFeedback(explainNotificationStatus('denied'));
      } else {
        setNotifFeedback({
          type: 'info',
          text: 'Permission prompt was dismissed. Tap Enable Notifications when you are ready.',
        });
      }
    } catch {
      setNotifFeedback({
        type: 'error',
        text: 'Unable to request notification permission right now. Please check your browser settings.',
      });
    }
  };

  const handleTestNotification = async () => {
    setNotifFeedback(null);
    let status = getNotificationStatus();
    setNotifPermission(status);

    if (status === 'default') {
      try {
        const result = await requestNotificationPermissionCompat();
        status = result;
        setNotifPermission(result);
      } catch {
        setNotifFeedback({
          type: 'error',
          text: 'Unable to request notification permission right now. Please check your browser settings.',
        });
        return;
      }
    }

    if (status !== 'granted') {
      setNotifFeedback(explainNotificationStatus(status));
      return;
    }

    try {
      const sent = await deliverDeviceNotification('Dallara Spec Series', {
        body: 'Test alert active — your device is ready for DSS race weekend notifications.',
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: 'dss-test-alert',
        data: { url: '/' },
      });
      if (sent) {
        setNotifFeedback({ type: 'success', text: 'Test alert sent.' });
      } else {
        setNotifFeedback({
          type: 'error',
          text: 'Could not display a notification on this browser.',
        });
      }
    } catch {
      setNotifFeedback({
        type: 'error',
        text: 'Your browser blocked the test alert. Try reopening the installed app from your Home Screen.',
      });
    }
  };

  const effectiveAvatar = settings.avatarUrl || user?.photoURL || '';
  const displayLabel =
    settings.username.trim() ||
    user?.displayName ||
    user?.email?.split('@')[0] ||
    'DSS Driver';

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="font-display italic font-bold text-xs tracking-[0.14em] uppercase text-[#FF6B00] mb-1">
            Account &amp; Preferences
          </p>
          <h1 className="font-display-italic text-4xl sm:text-5xl uppercase text-[#F5F7FA] leading-none">
            {t(lang, 'settings.title')}
          </h1>
          <p className="text-sm text-[#9AA3B2] mt-2 max-w-2xl">
            {t(lang, 'settings.subtitle')}
          </p>
        </div>

        <span
          className={`self-start sm:self-end text-xs font-mono-num px-3 py-1.5 rounded-sm border transition-colors ${
            savedBanner
              ? 'border-[#34A853]/60 text-[#34A853] bg-[#34A853]/10'
              : 'border-white/12 text-[#9AA3B2] bg-[#12141A]'
          }`}
        >
          {savedBanner ? `✓ ${t(lang, 'settings.saved')}` : t(lang, 'settings.saveChanges')}
        </span>
      </div>

      {/* 1. App Icon Customiser (Mozo-style) */}
      <section className="border border-white/10 bg-[#12141A] rounded-md p-6 sm:p-7 space-y-6">
        <div className="flex items-start gap-3">
          <Palette className="w-5 h-5 text-[#FF6B00] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA] leading-none">
              {t(lang, 'settings.appIcon')}
            </h2>
            <p className="text-xs sm:text-sm text-[#9AA3B2] mt-1.5">
              Choose your Dallara Spec Series badge background for the header emblem, browser tab icon, PWA install icon, Apple Home Screen icon, and downloadable 512×512 PNG.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Live App Icon Preview */}
          <div className="md:col-span-4 flex flex-col items-center justify-center p-5 rounded-md border border-white/10 bg-[#0A0B0E] space-y-3">
            <div
              data-keep-dark="true"
              className="w-28 h-28 rounded-[24px] flex items-center justify-center shadow-2xl border overflow-hidden relative"
              style={{
                background: activeIconMeta.cssBackground,
                borderColor: activeIconMeta.borderColor,
              }}
            >
              {(settings.iconBg === 'pride' || settings.iconBg === 'multicolour') && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[radial-gradient(circle,rgba(10,11,14,0.48)_0%,rgba(10,11,14,0)_72%)]"
                />
              )}
              <img
                src="/assets/aistudio/IMG_2684_f3495f0c.jpeg"
                alt="DSS app icon preview"
                className={`relative w-20 h-20 object-contain invert mix-blend-screen ${
                  settings.iconBg === 'blm' ? '-translate-y-1.5' : ''
                }`}
              />
            </div>
            <div className="text-center">
              <p className="font-display italic font-bold text-base uppercase text-[#F5F7FA]">
                {activeIconMeta.label}
              </p>
              <p className="text-[11px] text-[#9AA3B2] mt-0.5">
                {activeIconMeta.description}
              </p>
            </div>
          </div>

          {/* Background Swatches */}
          <div className="md:col-span-8 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ICON_BG_STYLES.map((style) => {
                const selected = settings.iconBg === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ iconBg: style.id as IconBgStyle });
                      flashSaved();
                    }}
                    className={`flex items-center gap-3 p-3 rounded-md border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#FF6B00] bg-[#FF6B00]/10'
                        : 'border-white/12 bg-[#0A0B0E] hover:border-white/30'
                    }`}
                  >
                    <span
                      data-keep-dark="true"
                      className="w-11 h-11 rounded-[10px] shrink-0 border flex items-center justify-center overflow-hidden relative"
                      style={{
                        background: style.cssBackground,
                        borderColor: style.borderColor,
                      }}
                    >
                      {(style.id === 'pride' || style.id === 'multicolour') && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 bg-[radial-gradient(circle,rgba(10,11,14,0.48)_0%,rgba(10,11,14,0)_72%)]"
                        />
                      )}
                      <img
                        src="/assets/aistudio/IMG_2684_f3495f0c.jpeg"
                        alt=""
                        aria-hidden="true"
                        className={`relative w-7 h-7 object-contain invert mix-blend-screen ${
                          style.id === 'blm' ? '-translate-y-[1px]' : ''
                        }`}
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-display italic font-bold text-sm uppercase text-[#F5F7FA] leading-tight truncate">
                        {style.label}
                      </p>
                      <p className="text-[11px] text-[#9AA3B2] truncate mt-0.5">
                        {selected ? 'Active' : 'Select'}
                      </p>
                    </div>
                    {selected && (
                      <Check className="w-4 h-4 text-[#FF6B00] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              <p className="text-[11px] text-[#9AA3B2] max-w-md leading-relaxed">
                This updates your header emblem, tab favicon, and the PWA install / Apple Touch icon automatically. Because iOS and Android lock an icon once added to your Home Screen, choose your style first and then install (or re-add) the app — or download the 512×512 PNG for custom shortcuts.
              </p>
              <button
                type="button"
                onClick={handleDownloadIcon}
                disabled={downloadingIcon}
                className="px-4 py-2 bg-[#FF6B00] hover:bg-[#E05E00] text-white font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                {downloadingIcon ? 'Preparing…' : t(lang, 'settings.downloadIcon')}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Profile: Username & Avatar */}
      <section className="border border-white/10 bg-[#12141A] rounded-md p-6 sm:p-7 space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-3">
            <UserIcon className="w-5 h-5 text-[#FF6B00] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA] leading-none">
                {t(lang, 'settings.profile')}
              </h2>
              <p className="text-xs sm:text-sm text-[#9AA3B2] mt-1.5">
                Customise your display username and profile image stored locally on this device.
              </p>
            </div>
          </div>

          {!user && (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 border border-[#FF6B00]/50 text-[#FF6B00] hover:bg-[#FF6B00]/10 font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm cursor-pointer"
            >
              Sign in with Google
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Avatar Preview */}
          <div className="md:col-span-4 flex flex-col items-center p-5 border border-white/10 bg-[#0A0B0E] rounded-md space-y-3">
            <div className="w-24 h-24 rounded-full border-2 border-[#FF6B00]/70 bg-[#12141A] overflow-hidden flex items-center justify-center">
              {effectiveAvatar && !avatarImgFailed ? (
                <img
                  src={effectiveAvatar}
                  alt={displayLabel}
                  onError={() => {
                    setAvatarImgFailed(true);
                    setAvatarFeedback({
                      type: 'error',
                      text: 'That image link could not be loaded. Try a different HTTPS URL or upload a photo.',
                    });
                  }}
                  className="w-full h-full object-cover"
                />
              ) : (
                <UserIcon className="w-11 h-11 text-[#9AA3B2]" strokeWidth={1.6} />
              )}
            </div>
            <p className="font-display italic font-bold text-lg uppercase text-[#F5F7FA] truncate max-w-full">
              {displayLabel}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 bg-[#FF6B00] hover:bg-[#E05E00] text-white font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                Upload Photo
              </button>
              {settings.avatarUrl && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ avatarUrl: '' });
                    setAvatarUrlInput('');
                    setAvatarFeedback({
                      type: 'success',
                      text: 'Custom photo removed.',
                    });
                    flashSaved();
                  }}
                  aria-label="Remove profile photo"
                  className="p-1.5 border border-white/15 text-[#9AA3B2] hover:text-[#FF6B00] hover:border-[#FF6B00]/50 rounded-sm cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </div>

          {/* Username & Image URL inputs */}
          <div className="md:col-span-8 space-y-4">
            <div>
              <label
                htmlFor="settings-username"
                className="block text-xs font-semibold text-[#D1D7E0] mb-1.5"
              >
                Username
              </label>
              <input
                id="settings-username"
                type="text"
                maxLength={32}
                value={settings.username}
                onChange={(e) => {
                  onUpdateSettings({ username: e.target.value });
                  flashSaved();
                }}
                placeholder={user?.displayName || 'Enter your paddock username'}
                className="w-full px-3.5 py-2.5 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA] placeholder:text-[#6B7485]"
              />
              <p className="text-[11px] text-[#9AA3B2] mt-1">
                Used in the header menu and as the default author name when editors post news.
              </p>
            </div>

            <div>
              <label
                htmlFor="settings-avatar-url"
                className="block text-xs font-semibold text-[#D1D7E0] mb-1.5"
              >
                Or paste a profile image URL (https://)
              </label>
              <div className="flex gap-2">
                <input
                  id="settings-avatar-url"
                  type="url"
                  maxLength={500}
                  value={avatarUrlInput}
                  onChange={(e) => setAvatarUrlInput(e.target.value)}
                  placeholder="https://example.com/my-helmet.png"
                  className="flex-1 min-w-0 px-3.5 py-2 bg-[#0B0D11] border border-white/15 rounded-md text-sm text-[#F5F7FA] placeholder:text-[#6B7485]"
                />
                <button
                  type="button"
                  onClick={handleApplyAvatarUrl}
                  className="px-4 py-2 border border-white/20 text-[#F5F7FA] hover:border-[#FF6B00] font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm cursor-pointer shrink-0"
                >
                  Apply
                </button>
              </div>
              {avatarFeedback && (
                <p
                  className={`text-xs mt-1.5 ${feedbackTextClass(avatarFeedback.type)}`}
                >
                  {avatarFeedback.text}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Phone Notifications */}
      <section className="border border-white/10 bg-[#12141A] rounded-md p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <Bell className="w-5 h-5 text-[#FF6B00] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA] leading-none">
                {t(lang, 'settings.notifications')}
              </h2>
              <p className="text-xs sm:text-sm text-[#9AA3B2] mt-1.5">
                Control which Dallara Spec Series alerts you want on this device.
              </p>
            </div>
          </div>

          <span
            className={`self-start text-[11px] font-mono-num uppercase px-2.5 py-1 rounded-sm border ${
              notifPermission === 'granted'
                ? 'border-[#34A853]/50 text-[#34A853] bg-[#34A853]/10'
                : notifPermission === 'denied' ||
                    notifPermission === 'insecure-context'
                  ? 'border-[#FF6B00]/50 text-[#FF6B00] bg-[#FF6B00]/10'
                  : notifPermission === 'ios-install-required' ||
                      notifPermission === 'iframe-blocked'
                    ? 'border-[#EAB308]/50 text-[#EAB308] bg-[#EAB308]/10'
                    : 'border-white/15 text-[#9AA3B2] bg-[#0A0B0E]'
            }`}
          >
            {notifPermission === 'granted'
              ? 'Device Enabled'
              : notifPermission === 'denied'
                ? 'Blocked in Browser'
                : notifPermission === 'ios-install-required'
                  ? 'Needs Home Screen'
                  : notifPermission === 'iframe-blocked'
                    ? 'Open in Browser'
                    : notifPermission === 'insecure-context'
                      ? 'HTTPS Required'
                      : notifPermission === 'unsupported'
                        ? 'Not Supported'
                        : 'Permission Needed'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleRequestNotifications}
            className="px-4 py-2 bg-[#FF6B00] hover:bg-[#E05E00] text-white font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm cursor-pointer"
          >
            {notifPermission === 'granted'
              ? 'Check Permission'
              : 'Enable Notifications'}
          </button>
          <button
            type="button"
            onClick={handleTestNotification}
            className="px-4 py-2 border border-white/20 text-[#F5F7FA] hover:border-[#FF6B00] font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm cursor-pointer"
          >
            Send Test Alert
          </button>
        </div>

        {notifFeedback && (
          <p className={`text-xs ${feedbackTextClass(notifFeedback.type)}`}>
            {notifFeedback.text}
          </p>
        )}

        <div className="divide-y divide-white/10 border border-white/10 bg-[#0A0B0E] rounded-md">
          {NOTIFICATION_ITEMS.map((item) => {
            const enabled = settings.notifications[item.key];
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 px-4 py-3.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#F5F7FA]">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#9AA3B2] mt-0.5">
                    {item.description}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={item.title}
                  onClick={() => {
                    onUpdateNotificationPref(item.key, !enabled);
                    flashSaved();
                  }}
                  className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                    enabled ? 'bg-[#FF6B00]' : 'bg-[#2A2F3A]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                      enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-[#9AA3B2] leading-relaxed">
          Background push alerts depend on your phone’s operating system and browser support (for example, iOS requires installing the app to your Home Screen first). Preferences are saved locally on this device.
        </p>
      </section>

      {/* 4. App Theme & Text Size */}
      <section className="border border-white/10 bg-[#12141A] rounded-md p-6 sm:p-7 space-y-6">
        <div className="flex items-start gap-3">
          <Type className="w-5 h-5 text-[#FF6B00] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA] leading-none">
              {t(lang, 'settings.appearance')}
            </h2>
            <p className="text-xs sm:text-sm text-[#9AA3B2] mt-1.5">
              Switch between Dark Mode and Light Mode, and adjust text scale across the app.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Theme toggle */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[#D1D7E0]">Display Mode</p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onUpdateSettings({ theme: 'dark' });
                  flashSaved();
                }}
                className={`flex items-center justify-center gap-2 py-3 px-4 rounded-md border font-display italic font-bold text-sm tracking-[0.06em] uppercase transition-colors cursor-pointer ${
                  settings.theme === 'dark'
                    ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                    : 'border-white/15 bg-[#0A0B0E] text-[#D1D7E0] hover:border-[#FF6B00]/60'
                }`}
              >
                <Moon className="w-4 h-4" />
                {t(lang, 'settings.darkMode')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateSettings({ theme: 'light' });
                  flashSaved();
                }}
                className={`flex items-center justify-center gap-2 py-3 px-4 rounded-md border font-display italic font-bold text-sm tracking-[0.06em] uppercase transition-colors cursor-pointer ${
                  settings.theme === 'light'
                    ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                    : 'border-white/15 bg-[#0A0B0E] text-[#D1D7E0] hover:border-[#FF6B00]/60'
                }`}
              >
                <Sun className="w-4 h-4" />
                {t(lang, 'settings.lightMode')}
              </button>
            </div>
          </div>

          {/* Text size selector */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[#D1D7E0]">
              {t(lang, 'settings.textSize')}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TEXT_SIZE_OPTIONS.map((opt) => {
                const active = settings.textSize === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ textSize: opt.id });
                      flashSaved();
                    }}
                    className={`py-2.5 px-2 rounded-md border text-center transition-colors cursor-pointer ${
                      active
                        ? 'border-[#FF6B00] bg-[#FF6B00]/12 text-[#FF6B00]'
                        : 'border-white/15 bg-[#0A0B0E] text-[#D1D7E0] hover:border-white/35'
                    }`}
                  >
                    <p className="font-display italic font-bold text-sm uppercase leading-tight">
                      {opt.label}
                    </p>
                    <p className="text-[10px] text-[#9AA3B2] mt-0.5">
                      {opt.sample}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Text Sample */}
        <div className="border border-white/10 bg-[#0A0B0E] rounded-md p-4">
          <p className="font-display italic font-bold text-xs tracking-[0.12em] uppercase text-[#FF6B00]">
            Live Preview
          </p>
          <p className="font-display-italic text-2xl uppercase text-[#F5F7FA] mt-1">
            Round 01 · Lights Out in Japan
          </p>
          <p className="text-sm text-[#9AA3B2] mt-1 leading-relaxed">
            Adjust the scale above until race schedules, standings, and paddock articles feel comfortable to read on your screen.
          </p>
        </div>
      </section>

      {/* 5. Language & Country Search Bar */}
      <section className="border border-white/10 bg-[#12141A] rounded-md p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <Globe className="w-5 h-5 text-[#FF6B00] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display-italic text-2xl sm:text-3xl uppercase text-[#F5F7FA] leading-none">
                {t(lang, 'settings.language')}
              </h2>
              <p className="text-xs sm:text-sm text-[#9AA3B2] mt-1.5">
                Type your country or language to search across {WORLD_LOCALES.length} country and language options.
              </p>
            </div>
          </div>

          {/* Active selection summary */}
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-md border border-[#FF6B00]/50 bg-[#FF6B00]/10 shrink-0 self-start">
            <CountryFlag
              flagCode={getLocaleFlagCode(activeLocale.locale)}
              country={activeLocale.country}
              size="lg"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#F5F7FA] leading-tight whitespace-nowrap">
                {activeLocale.nativeName}
              </p>
              <p className="text-[11px] text-[#9AA3B2] leading-tight whitespace-nowrap">
                {activeLocale.country} · <span className="font-mono-num">{activeLocale.locale}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Long Searchable Combobox */}
        <div ref={localeBoxRef} className="relative w-full">
          <div className="relative flex items-center w-full">
            <Search
              className="w-4 h-4 text-[#9AA3B2] absolute left-4 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="settings-language-search"
              type="text"
              role="combobox"
              aria-expanded={localeMenuOpen}
              aria-controls="settings-language-listbox"
              aria-activedescendant={
                localeMenuOpen && filteredLocales[highlightedIdx]
                  ? `locale-option-${highlightedIdx}`
                  : undefined
              }
              aria-autocomplete="list"
              aria-label="Search country or language"
              value={localeQuery}
              onFocus={() => setLocaleMenuOpen(true)}
              onChange={(e) => {
                setLocaleQuery(e.target.value);
                setLocaleMenuOpen(true);
              }}
              onKeyDown={handleLocaleKeyDown}
              placeholder={`Search country or language — current: ${activeLocale.country} (${activeLocale.language})`}
              className="w-full pl-11 pr-20 py-3.5 bg-[#0B0D11] border border-white/20 focus:border-[#FF6B00] focus:outline-none rounded-md text-sm sm:text-base text-[#F5F7FA] placeholder:text-[#6B7485] transition-colors"
            />
            <div className="absolute right-3 flex items-center gap-1">
              {localeQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setLocaleQuery('');
                    setLocaleMenuOpen(true);
                  }}
                  aria-label="Clear search"
                  className="p-1.5 text-[#9AA3B2] hover:text-[#F5F7FA] rounded-sm cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setLocaleMenuOpen((prev) => !prev)}
                aria-label={
                  localeMenuOpen ? 'Close language list' : 'Open language list'
                }
                className="p-1.5 text-[#9AA3B2] hover:text-[#F5F7FA] rounded-sm cursor-pointer"
              >
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    localeMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>
          </div>

          {localeMenuOpen && (
            <div className="mt-2 w-full rounded-md border border-white/15 bg-[#0B0D11] shadow-2xl overflow-hidden z-30">
              <div className="px-4 py-2 border-b border-white/10 flex items-center justify-between text-[11px] text-[#9AA3B2]">
                <span>
                  {filteredLocales.length}{' '}
                  {filteredLocales.length === 1 ? 'match' : 'matches'}
                </span>
                <span>Use ↑ ↓ keys &amp; Enter to select</span>
              </div>

              {filteredLocales.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-[#9AA3B2]">
                  No country or language matched “{localeQuery.trim()}”. Try another spelling (e.g. UK, Spain, Brazil, Japan, Arabic).
                </div>
              ) : (
                <ul
                  id="settings-language-listbox"
                  role="listbox"
                  className="max-h-72 overflow-y-auto divide-y divide-white/8"
                >
                  {filteredLocales.map((entry, idx) => {
                    const isSelected = entry.locale === activeLocale.locale;
                    const isHighlighted = idx === highlightedIdx;
                    return (
                      <li
                        key={`${entry.locale}-${entry.country}`}
                        id={`locale-option-${idx}`}
                        role="option"
                        aria-selected={isSelected}
                      >
                        <button
                          type="button"
                          onMouseEnter={() => setHighlightedIdx(idx)}
                          onClick={() => handleSelectLocale(entry)}
                          className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#FF6B00]/14'
                              : isHighlighted
                                ? 'bg-white/5'
                                : ''
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <CountryFlag
                              flagCode={getLocaleFlagCode(entry.locale)}
                              country={entry.country}
                              size="md"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#F5F7FA] truncate">
                                {entry.nativeName}{' '}
                                <span className="font-normal text-[#9AA3B2]">
                                  · {entry.language}
                                </span>
                              </p>
                              <p className="text-xs text-[#9AA3B2] truncate">
                                {entry.country} ·{' '}
                                <span className="font-mono-num">
                                  {entry.locale}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {!entry.translated && (
                              <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded-sm border border-white/15 text-[#9AA3B2] hidden sm:inline">
                                EN menu
                              </span>
                            )}
                            {isSelected && (
                              <Check className="w-4 h-4 text-[#FF6B00]" />
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        <p className="text-[11px] text-[#9AA3B2] leading-relaxed">
          {activeLocale.translated
            ? 'Navigation, Settings, and key Home labels update immediately in your selected language.'
            : 'Your country and language preference are saved on this device. Full menu translation for this language is not bundled yet, so the interface falls back cleanly to English.'}
        </p>
      </section>

      {/* Bug Report Centre shortcut */}
      {onOpenBugCentre && (
        <section className="border border-white/10 bg-[#12141A] rounded-md px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Bug className="w-5 h-5 text-[#FF6B00] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display-italic text-xl uppercase text-[#F5F7FA] leading-none">
                Spotted a Bug?
              </h2>
              <p className="text-xs text-[#9AA3B2] mt-1">
                Report layout issues, language bugs, or scoring errors in the Bug Report Centre.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenBugCentre}
            className="px-4 py-2 border border-[#FF6B00]/50 text-[#FF6B00] hover:bg-[#FF6B00]/10 font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm cursor-pointer whitespace-nowrap"
          >
            Open Bug Report Centre
          </button>
        </section>
      )}

      {onOpenPrivacy && (
        <section className="border border-white/10 bg-[#12141A] rounded-md px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#FF6B00] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display-italic text-xl uppercase text-[#F5F7FA] leading-none">
                Privacy Policy &amp; Disclaimers
              </h2>
              <p className="text-xs text-[#9AA3B2] mt-1">
                See what data we store, how Firebase is used, your deletion rights, and trademark notices.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="px-4 py-2 border border-white/15 text-[#F5F7FA] hover:border-[#FF6B00]/60 hover:text-[#FF6B00] font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm cursor-pointer whitespace-nowrap transition-colors"
          >
            View Privacy Policy
          </button>
        </section>
      )}

      {/* Reset All */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10">
        <p className="text-xs text-[#9AA3B2]">
          Preferences are stored locally on this device and never affect other drivers or league standings.
        </p>
        {confirmReset ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetSettings();
                setAvatarUrlInput('');
                setAvatarImgFailed(false);
                setAvatarFeedback(null);
                setLocaleQuery('');
                setLocaleMenuOpen(false);
                setConfirmReset(false);
                flashSaved();
              }}
              className="px-4 py-2 bg-[#FF6B00] text-white font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm cursor-pointer"
            >
              Confirm Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-2 text-xs text-[#9AA3B2] hover:text-[#F5F7FA] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="px-4 py-2 border border-white/15 text-[#9AA3B2] hover:text-[#FF6B00] hover:border-[#FF6B00]/50 font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t(lang, 'settings.resetAll')}
          </button>
        )}
      </div>
    </div>
  );
}
