import { useState, useCallback, useEffect, useRef } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw } from 'lucide-react';
import { useLocaleStore } from '../../stores/useLocaleStore';
import { prefersReducedMotion } from '../../utils/motion';

interface ReloadPromptProps {
  /** Lift the toast above the bottom tab bar when it is visible. */
  hasBottomNav?: boolean;
}

/**
 * Displays a non-intrusive toast when a new service worker is ready,
 * prompting the user to reload for the latest version.
 *
 * The "稍後" action plays a slide-out + fade-out animation; `onAnimationEnd`
 * removes the toast from the tree once the animation completes. A reduced-motion
 * fast path and safety timeout ensure it can never get stuck open.
 */
export const ReloadPrompt = ({ hasBottomNav = false }: ReloadPromptProps) => {
  const t = useLocaleStore((s) => s.t);
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  const [isClosing, setIsClosing] = useState(false);
  const settledRef = useRef(false);

  const finishClose = useCallback(() => {
    if (settledRef.current) return;
    settledRef.current = true;
    setNeedRefresh(false);
    setIsClosing(false);
  }, [setNeedRefresh]);

  const handleDismiss = useCallback(() => {
    settledRef.current = false;
    if (prefersReducedMotion()) {
      finishClose();
      return;
    }
    setIsClosing(true);
  }, [finishClose]);

  const handleAnimationEnd = useCallback(() => {
    if (isClosing) {
      finishClose();
    }
  }, [isClosing, finishClose]);

  useEffect(() => {
    if (!isClosing) return;
    const id = window.setTimeout(finishClose, 400);
    return () => window.clearTimeout(id);
  }, [isClosing, finishClose]);

  if (!needRefresh) return null;

  const bottomClass = hasBottomNav
    ? 'bottom-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom)+0.75rem)]'
    : 'bottom-[calc(env(safe-area-inset-bottom)+1.5rem)]';

  return (
    <div
      role="alert"
      className={`fixed ${bottomClass} left-1/2 -translate-x-1/2 z-100 flex items-center gap-3 px-5 py-3 rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-2xl border border-zinc-700 dark:border-zinc-300 motion-reduce:animate-none ${
        isClosing
          ? 'animate-out slide-out-to-bottom-4 fade-out duration-300'
          : 'animate-in slide-in-from-bottom-4 fade-in duration-300'
      }`}
      onAnimationEnd={handleAnimationEnd}
    >
      <RefreshCw size={18} className="shrink-0" aria-hidden="true" />
      <span className="text-sm font-medium">{t.reload.newVersion}</span>
      <button
        type="button"
        onClick={() => updateServiceWorker(true)}
        className="ml-1 px-3 py-1.5 text-sm font-semibold rounded-lg bg-white/20 dark:bg-black/10 hover:bg-white/30 dark:hover:bg-black/20 transition-colors"
      >
        {t.reload.update}
      </button>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label={t.reload.dismiss}
        className="ml-1 px-3 py-2 text-sm rounded-lg text-white/60 dark:text-zinc-900/60 hover:text-white dark:hover:text-zinc-900 transition-colors"
      >
        {t.reload.later}
      </button>
    </div>
  );
};
