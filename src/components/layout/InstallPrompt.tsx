import { useState, useCallback, useRef, useEffect } from 'react';
import { Download, X, Share } from 'lucide-react';
import { useInstallPrompt } from '../../hooks/useInstallPrompt';
import { useLocaleStore } from '../../stores/useLocaleStore';

interface InstallPromptProps {
  /** Controls visibility without unmounting, so captured browser install events are retained. */
  enabled?: boolean;
  /** Lift the banner above the bottom tab bar when it is visible. */
  hasBottomNav?: boolean;
}

/**
 * Bottom banner prompting PWA install. Chromium: triggers native install dialog.
 * iOS: shows manual Add to Home Screen steps. Respects 30-day dismiss cooldown.
 * Visibility is controlled by the app shell so it never covers task pages,
 * shared payment pages, or the app-lock screen.
 */
export const InstallPrompt = ({ enabled = true, hasBottomNav = false }: InstallPromptProps) => {
  const t = useLocaleStore((s) => s.t);
  const { canShow, platform, promptInstall, dismiss } = useInstallPrompt();
  const [isExiting, setIsExiting] = useState(false);
  const settledRef = useRef(false);

  const handleDismiss = useCallback(() => {
    settledRef.current = false;
    setIsExiting(true);
  }, []);

  const handleAnimationEnd = useCallback(() => {
    if (!isExiting || settledRef.current) return;
    settledRef.current = true;
    dismiss();
    setIsExiting(false);
  }, [isExiting, dismiss]);

  // Safety fallback: dismiss even if animationend never fires
  // (e.g. prefers-reduced-motion, Chrome throttling, or tab backgrounding).
  // 400 ms > exit animation duration (300 ms) to avoid truncating the animation.
  useEffect(() => {
    if (!isExiting) return;
    const id = setTimeout(() => {
      if (settledRef.current) return;
      settledRef.current = true;
      dismiss();
      setIsExiting(false);
    }, 400);
    return () => clearTimeout(id);
  }, [isExiting, dismiss]);

  // Keep rendering while exiting so the slide-out animation can complete
  if (!enabled && !isExiting) return null;
  if ((!canShow && !isExiting) || !platform) return null;

  const bottomClass = hasBottomNav
    ? 'bottom-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom)+0.75rem)]'
    : 'bottom-6 pb-safe';

  return (
    <div
      role="complementary"
      aria-label={t.install.ariaLabel}
      className={`fixed ${bottomClass} left-1/2 -translate-x-1/2 z-90 w-[calc(100%-2.5rem)] max-w-sm motion-reduce:animate-none ${
        isExiting
          ? 'animate-out slide-out-to-bottom-4 fade-out duration-300'
          : 'animate-in slide-in-from-bottom-4 fade-in duration-300'
      }`}
      onAnimationEnd={handleAnimationEnd}
    >
      <div className="relative bg-white dark:bg-zinc-900 rounded-xl shadow-2xl border border-zinc-200 dark:border-zinc-800 p-4 pr-12">
        {/* Dismiss button */}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={t.install.dismiss}
          className="absolute top-3 right-3 p-2.5 min-w-11 min-h-11 flex items-center justify-center rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
        >
          <X size={16} aria-hidden="true" />
        </button>

        {platform === 'chromium' ? (
          /* ---------- Chromium: native install ---------- */
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
              <Download size={20} className="text-zinc-600 dark:text-zinc-300" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                {t.install.title}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                {t.install.chromiumDesc}
              </p>
              <button
                type="button"
                onClick={promptInstall}
                className="mt-2.5 px-4 py-2 rounded-xl text-sm font-semibold btn-accent active:scale-98 action-transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
              >
                {t.install.chromiumButton}
              </button>
            </div>
          </div>
        ) : (
          /* ---------- iOS Safari: manual instructions ---------- */
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
              <Download size={20} className="text-zinc-600 dark:text-zinc-300" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                {t.install.title}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                {t.install.iosInstructionBefore}
                <Share
                  size={14}
                  className="inline-block mx-0.5 -mt-0.5 text-blue-500"
                  aria-label={t.install.iosShareLabel}
                />
                {t.install.iosInstructionAfter}<span className="font-medium text-zinc-700 dark:text-zinc-300">{t.install.iosActionLabel}</span>{t.install.iosInstructionEnd}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
