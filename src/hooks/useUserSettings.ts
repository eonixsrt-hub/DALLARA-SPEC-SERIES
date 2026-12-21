import { useCallback, useEffect, useState } from 'react';
import { AppLanguage, SUPPORTED_APP_LANGUAGES } from '../lib/i18n';

export type IconBgStyle = 'black' | 'orange' | 'multicolour' | 'pride' | 'blm';
export type ThemeMode = 'dark' | 'light';
export type TextSize = 'sm' | 'md' | 'lg' | 'xl';

export interface NotificationPrefs {
  raceReminders: boolean;
  raceResults: boolean;
  breakingNews: boolean;
  fantasyReminders: boolean;
}

export interface UserSettings {
  username: string;
  avatarUrl: string;
  iconBg: IconBgStyle;
  theme: ThemeMode;
  textSize: TextSize;
  language: AppLanguage;
  languageLocale: string;
  countryName: string;
  notifications: NotificationPrefs;
}

export const SETTINGS_STORAGE_KEY = 'dss-user-settings';

export const DEFAULT_USER_SETTINGS: UserSettings = {
  username: '',
  avatarUrl: '',
  iconBg: 'black',
  theme: 'dark',
  textSize: 'md',
  language: 'en-GB',
  languageLocale: 'en-GB',
  countryName: 'United Kingdom',
  notifications: {
    raceReminders: true,
    raceResults: true,
    breakingNews: false,
    fantasyReminders: true,
  },
};

export interface IconBgMeta {
  id: IconBgStyle;
  label: string;
  description: string;
  cssBackground: string;
  borderColor: string;
}

export const ICON_BG_STYLES: IconBgMeta[] = [
  {
    id: 'black',
    label: 'Carbon Black',
    description: 'Default signature paddock black.',
    cssBackground: '#0A0B0E',
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  {
    id: 'orange',
    label: 'Racing Orange',
    description: 'Official Dallara Spec Series orange.',
    cssBackground: 'linear-gradient(135deg, #FF6B00 0%, #E04F00 100%)',
    borderColor: 'rgba(255, 133, 51, 0.85)',
  },
  {
    id: 'multicolour',
    label: 'Multi-Coloured',
    description: 'Bold motorsport spectrum gradient.',
    cssBackground:
      'linear-gradient(135deg, #FF6B00 0%, #FACC15 24%, #10B981 50%, #3B82F6 75%, #A855F7 100%)',
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  {
    id: 'pride',
    label: 'Pride Flag',
    description: 'Classic six-stripe Pride colours.',
    cssBackground:
      'linear-gradient(180deg, #E40303 0%, #E40303 16.66%, #FF8C00 16.66%, #FF8C00 33.33%, #FFED00 33.33%, #FFED00 50%, #008026 50%, #008026 66.66%, #004DFF 66.66%, #004DFF 83.33%, #750787 83.33%, #750787 100%)',
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  {
    id: 'blm',
    label: 'Black Lives Matter',
    description: 'Solidarity black & gold emblem finish.',
    cssBackground:
      'linear-gradient(180deg, #09090B 0%, #09090B 78%, #F4C430 78%, #F4C430 88%, #09090B 88%, #09090B 100%)',
    borderColor: 'rgba(244, 196, 48, 0.7)',
  },
];

export const TEXT_SIZE_OPTIONS: {
  id: TextSize;
  label: string;
  sample: string;
  rootPx: string;
}[] = [
  { id: 'sm', label: 'Small', sample: 'Compact', rootPx: '14.4px' },
  { id: 'md', label: 'Standard', sample: 'Default', rootPx: '16px' },
  { id: 'lg', label: 'Large', sample: 'Comfortable', rootPx: '17.6px' },
  { id: 'xl', label: 'Extra Large', sample: 'Accessible', rootPx: '19.2px' },
];

export function getIconBgMeta(style: IconBgStyle): IconBgMeta {
  return ICON_BG_STYLES.find((s) => s.id === style) ?? ICON_BG_STYLES[0];
}

function loadSettings(): UserSettings {
  if (typeof window === 'undefined') return DEFAULT_USER_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_USER_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    const validIconBg = ICON_BG_STYLES.some((s) => s.id === parsed.iconBg)
      ? (parsed.iconBg as IconBgStyle)
      : 'black';
    const validTheme: ThemeMode = parsed.theme === 'light' ? 'light' : 'dark';
    const validTextSize: TextSize =
      parsed.textSize && ['sm', 'md', 'lg', 'xl'].includes(parsed.textSize)
        ? parsed.textSize
        : 'md';
    const validLang: AppLanguage =
      parsed.language && SUPPORTED_APP_LANGUAGES.includes(parsed.language)
        ? parsed.language
        : 'en-GB';
    const validLocale =
      typeof parsed.languageLocale === 'string' && parsed.languageLocale.trim()
        ? parsed.languageLocale.trim().slice(0, 16)
        : validLang;
    const validCountry =
      typeof parsed.countryName === 'string' && parsed.countryName.trim()
        ? parsed.countryName.trim().slice(0, 64)
        : 'United Kingdom';

    return {
      username: typeof parsed.username === 'string' ? parsed.username.slice(0, 32) : '',
      avatarUrl: typeof parsed.avatarUrl === 'string' ? parsed.avatarUrl : '',
      iconBg: validIconBg,
      theme: validTheme,
      textSize: validTextSize,
      language: validLang,
      languageLocale: validLocale,
      countryName: validCountry,
      notifications: {
        raceReminders:
          typeof parsed.notifications?.raceReminders === 'boolean'
            ? parsed.notifications.raceReminders
            : true,
        raceResults:
          typeof parsed.notifications?.raceResults === 'boolean'
            ? parsed.notifications.raceResults
            : true,
        breakingNews:
          typeof parsed.notifications?.breakingNews === 'boolean'
            ? parsed.notifications.breakingNews
            : false,
        fantasyReminders:
          typeof parsed.notifications?.fantasyReminders === 'boolean'
            ? parsed.notifications.fantasyReminders
            : true,
      },
    };
  } catch {
    return DEFAULT_USER_SETTINGS;
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fillIconBackground(
  ctx: CanvasRenderingContext2D,
  style: IconBgStyle,
  size: number
) {
  if (style === 'black') {
    ctx.fillStyle = '#0A0B0E';
    ctx.fillRect(0, 0, size, size);
  } else if (style === 'orange') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#FF6B00');
    grad.addColorStop(1, '#E04F00');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else if (style === 'multicolour') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#FF6B00');
    grad.addColorStop(0.24, '#FACC15');
    grad.addColorStop(0.5, '#10B981');
    grad.addColorStop(0.75, '#3B82F6');
    grad.addColorStop(1, '#A855F7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else if (style === 'pride') {
    const stripes = ['#E40303', '#FF8C00', '#FFED00', '#008026', '#004DFF', '#750787'];
    const stripeH = size / stripes.length;
    stripes.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(0, i * stripeH, size, stripeH + 1);
    });
  } else if (style === 'blm') {
    ctx.fillStyle = '#09090B';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#F4C430';
    ctx.fillRect(0, size * 0.78, size, size * 0.1);
  }
}

export async function renderCustomIconDataUrl(
  style: IconBgStyle,
  size = 512,
  rounded = false,
  emblemScale = 0.66
): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.save();
  if (rounded) {
    drawRoundedRect(ctx, 0, 0, size, size, size * 0.22);
    ctx.clip();
  }
  fillIconBackground(ctx, style, size);

  // Subtle dark scrim behind emblem on Pride/Multicolour for crisp shield legibility
  if (style === 'pride' || style === 'multicolour') {
    const rad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.08,
      size / 2,
      size / 2,
      size * 0.44
    );
    rad.addColorStop(0, 'rgba(10, 11, 14, 0.52)');
    rad.addColorStop(1, 'rgba(10, 11, 14, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, size, size);
  }

  // Load DSS shield logo and convert dark ink on light paper to crisp white transparent mark
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Logo load failed'));
      el.src = '/assets/aistudio/IMG_2684_f3495f0c.jpeg';
    });

    const off = document.createElement('canvas');
    off.width = img.naturalWidth || 256;
    off.height = img.naturalHeight || 256;
    const octx = off.getContext('2d');
    if (octx) {
      octx.drawImage(img, 0, 0);
      const imageData = octx.getImageData(0, 0, off.width, off.height);
      const d = imageData.data;
      for (let i = 0; i < d.length; i += 4) {
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        const alpha = Math.max(0, Math.min(255, (230 - lum) * 1.65));
        d[i] = 255;
        d[i + 1] = 255;
        d[i + 2] = 255;
        d[i + 3] = alpha;
      }
      octx.putImageData(imageData, 0, 0);

      const scale = Math.min(
        (size * emblemScale) / off.width,
        (size * emblemScale) / off.height
      );
      const drawW = off.width * scale;
      const drawH = off.height * scale;
      const yOffset = style === 'blm' ? -size * (emblemScale * 0.09) : 0;
      ctx.drawImage(
        off,
        (size - drawW) / 2,
        (size - drawH) / 2 + yOffset,
        drawW,
        drawH
      );
    }
  } catch {
    // Fallback crisp monogram if image fails to load
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `italic 900 ${Math.round(size * 0.34)}px "Barlow Condensed", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DSS', size / 2, size / 2);
  }

  ctx.restore();
  return canvas.toDataURL('image/png');
}

export function useUserSettings() {
  const [settings, setSettings] = useState<UserSettings>(loadSettings);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next: UserSettings = { ...prev, ...patch };
      try {
        window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors gracefully
      }
      return next;
    });
  }, []);

  const updateNotificationPref = useCallback(
    (key: keyof NotificationPrefs, value: boolean) => {
      setSettings((prev) => {
        const next: UserSettings = {
          ...prev,
          notifications: {
            ...prev.notifications,
            [key]: value,
          },
        };
        try {
          window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors gracefully
        }
        return next;
      });
    },
    []
  );

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_USER_SETTINGS);
    try {
      window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  // Apply theme, text size, language, and theme-color meta tag
  useEffect(() => {
    const html = document.documentElement;
    if (settings.theme === 'light') {
      html.classList.remove('dark');
      html.classList.add('light');
      html.style.colorScheme = 'light';
    } else {
      html.classList.remove('light');
      html.classList.add('dark');
      html.style.colorScheme = 'dark';
    }

    const sizeMeta = TEXT_SIZE_OPTIONS.find((o) => o.id === settings.textSize);
    html.style.fontSize = sizeMeta?.rootPx ?? '16px';
    html.lang = settings.languageLocale || settings.language;

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        settings.theme === 'light' ? '#F4F5F7' : '#0A0B0E'
      );
    }
  }, [settings.theme, settings.textSize, settings.language, settings.languageLocale]);

  // Dynamically update browser favicon, Apple Touch Icon, and PWA manifest when icon style changes
  useEffect(() => {
    let cancelled = false;
    let blobUrlToRevoke: string | null = null;

    const restoreDefaultManifest = () => {
      const manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
      if (!manifestLink) return;
      const originalHref = manifestLink.getAttribute('data-dss-original-href');
      if (originalHref) {
        manifestLink.href = originalHref;
      }
    };

    (async () => {
      const [faviconUrl, appleIconUrl, pwa192Url, pwa512Url, pwaMaskableUrl] =
        await Promise.all([
          renderCustomIconDataUrl(settings.iconBg, 64, true, 0.68),
          renderCustomIconDataUrl(settings.iconBg, 180, false, 0.66),
          settings.iconBg === 'black'
            ? Promise.resolve('')
            : renderCustomIconDataUrl(settings.iconBg, 192, false, 0.66),
          settings.iconBg === 'black'
            ? Promise.resolve('')
            : renderCustomIconDataUrl(settings.iconBg, 512, false, 0.66),
          settings.iconBg === 'black'
            ? Promise.resolve('')
            : renderCustomIconDataUrl(settings.iconBg, 512, false, 0.52),
        ]);

      if (cancelled) return;

      // 1. Browser tab favicon
      if (faviconUrl) {
        let iconLink = document.querySelector<HTMLLinkElement>('link[data-dss-dynamic-icon]');
        if (!iconLink) {
          iconLink = document.createElement('link');
          iconLink.rel = 'icon';
          iconLink.type = 'image/png';
          iconLink.setAttribute('data-dss-dynamic-icon', 'true');
          document.head.appendChild(iconLink);
        }
        iconLink.href = faviconUrl;
      }

      // 2. iOS Safari Home Screen icon (apple-touch-icon)
      const appleLink = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
      if (appleLink) {
        if (!appleLink.getAttribute('data-dss-original-href')) {
          appleLink.setAttribute(
            'data-dss-original-href',
            appleLink.getAttribute('href') || '/apple-touch-icon.png'
          );
        }
        appleLink.href =
          settings.iconBg === 'black'
            ? appleLink.getAttribute('data-dss-original-href') || '/apple-touch-icon.png'
            : appleIconUrl || '/apple-touch-icon.png';
      }

      // 3. Dynamic Web App Manifest for Chromium / Android PWA install time
      const manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
      if (manifestLink) {
        if (!manifestLink.getAttribute('data-dss-original-href')) {
          manifestLink.setAttribute(
            'data-dss-original-href',
            manifestLink.getAttribute('href') || '/manifest.webmanifest'
          );
        }

        if (settings.iconBg === 'black' || !pwa192Url || !pwa512Url || !pwaMaskableUrl) {
          restoreDefaultManifest();
        } else {
          const origin = window.location.origin;
          const themeColor = settings.theme === 'light' ? '#F4F5F7' : '#0A0B0E';
          const bgColor = settings.iconBg === 'orange' ? '#FF6B00' : '#0A0B0E';
          const dynamicManifest = {
            id: `${origin}/`,
            name: 'Dallara Spec Series',
            short_name: 'DSS Racing',
            description:
              'Official hub for the GT7 Super Formula SF23 Dallara Spec Series: DSS1 & DSS2 calendars, standings, fantasy leagues, sponsorship catalogue, and rules.',
            theme_color: themeColor,
            background_color: bgColor,
            display: 'standalone',
            start_url: `${origin}/`,
            scope: `${origin}/`,
            icons: [
              {
                src: pwa192Url,
                sizes: '192x192',
                type: 'image/png',
                purpose: 'any',
              },
              {
                src: pwa512Url,
                sizes: '512x512',
                type: 'image/png',
                purpose: 'any',
              },
              {
                src: pwaMaskableUrl,
                sizes: '512x512',
                type: 'image/png',
                purpose: 'maskable',
              },
            ],
          };

          const blob = new Blob([JSON.stringify(dynamicManifest)], {
            type: 'application/manifest+json',
          });
          blobUrlToRevoke = URL.createObjectURL(blob);
          manifestLink.href = blobUrlToRevoke;
        }
      }
    })();

    return () => {
      cancelled = true;
      if (blobUrlToRevoke) {
        URL.revokeObjectURL(blobUrlToRevoke);
      }
    };
  }, [settings.iconBg, settings.theme]);

  return {
    settings,
    updateSettings,
    updateNotificationPref,
    resetSettings,
  };
}
