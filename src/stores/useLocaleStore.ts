import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { safeLocalStorage } from '../utils/safeStorage';
import zhTW from '../locales/zh-TW';
import type { Translations } from '../locales/zh-TW';

export type Locale = 'zh-TW' | 'en-US';

const loadedLocales: Partial<Record<Locale, Translations>> = {
  'zh-TW': zhTW,
};

const loadTranslations = async (locale: Locale): Promise<Translations> => {
  const cached = loadedLocales[locale];
  if (cached) return cached;

  if (locale === 'en-US') {
    const mod = await import('../locales/en-US');
    loadedLocales['en-US'] = mod.default;
    return mod.default;
  }

  return zhTW;
};

/**
 * Detect the best locale from the browser's language preferences.
 * Returns 'en-US' for any English variant, 'zh-TW' for any Chinese variant,
 * and 'zh-TW' as the ultimate fallback.
 */
const detectLocale = (): Locale => {
  if (typeof navigator === 'undefined') return 'zh-TW';

  const langs = [
    ...(Array.isArray(navigator.languages) ? navigator.languages : []),
    navigator.language,
  ].filter((lang): lang is string => typeof lang === 'string' && lang.length > 0);

  for (const lang of langs) {
    const l = lang.toLowerCase();
    if (l.startsWith('en')) return 'en-US';
    if (l.startsWith('zh')) return 'zh-TW';
  }
  return 'zh-TW';
};

interface LocaleState {
  /** `null` means "follow system". A string means the user manually chose. */
  userLocale: Locale | null;
  /** Resolved locale used for rendering. */
  locale: Locale;
  /** The translation object for the current locale. */
  t: Translations;
  /** Set a manual locale override; pass `null` to return to system. */
  setLocale: (locale: Locale | null) => void;
  /** Toggle between zh-TW and en-US. */
  toggle: () => void;
}

const resolveLocale = (userLocale: Locale | null): Locale =>
  userLocale ?? detectLocale();

const applyDocumentLocale = (locale: Locale) => {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale;
};

let localeRequestSeq = 0;

const applyLocaleAsync = (userLocale: Locale | null, resolved: Locale) => {
  const reqId = ++localeRequestSeq;
  const cached = loadedLocales[resolved];

  if (cached) {
    useLocaleStore.setState({ userLocale, locale: resolved, t: cached });
    applyDocumentLocale(resolved);
    return;
  }

  useLocaleStore.setState({ userLocale, locale: resolved });
  applyDocumentLocale(resolved);

  loadTranslations(resolved).then((translations) => {
    if (reqId !== localeRequestSeq) return;
    useLocaleStore.setState({ t: translations });
  });
};

/**
 * Preload the active locale bundle before mounting React so non-default
 * locales (e.g. en-US) render without any language flash while staying
 * code-split out of the default zh-TW initial bundle.
 */
export const initLocale = async (): Promise<void> => {
  const resolved = resolveLocale(useLocaleStore.getState().userLocale);
  const translations = await loadTranslations(resolved);
  useLocaleStore.setState({ locale: resolved, t: translations });
  applyDocumentLocale(resolved);
};

export const useLocaleStore = create<LocaleState>()(
  persist(
    (_set, get) => {
      const initial = resolveLocale(null);
      return {
        userLocale: null,
        locale: initial,
        t: loadedLocales[initial] ?? zhTW,
        setLocale: (locale) => {
          const resolved = resolveLocale(locale);
          applyLocaleAsync(locale, resolved);
        },
        toggle: () => {
          const current = get().locale;
          const next: Locale = current === 'zh-TW' ? 'en-US' : 'zh-TW';
          applyLocaleAsync(next, next);
        },
      };
    },
    {
      name: 'opentwqr-locale',
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({
        userLocale: state.userLocale,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          const resolved = resolveLocale(state.userLocale);
          const cached = loadedLocales[resolved];
          state.locale = resolved;
          if (cached) {
            state.t = cached;
          } else {
            loadTranslations(resolved).then((translations) => {
              if (useLocaleStore.getState().locale === resolved) {
                useLocaleStore.setState({ t: translations });
              }
            });
          }
          applyDocumentLocale(resolved);
        }
      },
    },
  ),
);
