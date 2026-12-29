import { useState, useCallback, useEffect, useLayoutEffect, useRef, type AnimationEvent } from 'react';
import { createHistoryLayerToken, historyStateHasLayer, pushHistoryLayer } from '../utils/historyLayers';
import { prefersReducedMotion } from '../utils/motion';

type ClosePhase = 'idle' | 'closing-ui' | 'closing-history' | 'awaiting-history-pop';

interface UseOverlayHistoryCloseOptions {
  /** Whether the overlay is currently mounted / open. */
  active: boolean;
  /** When true, browser Back / swipe-back closes this layer before leaving the page. */
  historyBack: boolean;
  /** Prefix used when creating synthetic history layer tokens. */
  layerPrefix: string;
  /** Called once after exit animation and history pop settle. */
  onFinalise: () => void;
}

/**
 * Shared state machine for overlays that play a CSS exit animation and
 * optionally integrate with the browser history stack for Back-to-close.
 *
 * Used by both `useDelayedClose` (unmount-driven overlays) and
 * `useAnimatedToggle` (self-managed open/close overlays).
 */
export const useOverlayHistoryClose = ({
  active,
  historyBack,
  layerPrefix,
  onFinalise,
}: UseOverlayHistoryCloseOptions) => {
  const [isClosing, setIsClosing] = useState(false);
  const onFinaliseRef = useRef(onFinalise);
  const onClosedRef = useRef<(() => void) | null>(null);
  const settledRef = useRef(false);
  const activeRef = useRef(active);
  const isClosingRef = useRef(false);
  const closePhaseRef = useRef<ClosePhase>('idle');
  const animationFallbackTimerRef = useRef<number | null>(null);
  const popFallbackTimerRef = useRef<number | null>(null);
  const historyLayerTokenRef = useRef<string | null>(null);

  useEffect(() => {
    onFinaliseRef.current = onFinalise;
  }, [onFinalise]);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    isClosingRef.current = isClosing;
  }, [isClosing]);

  const clearFallbackTimers = useCallback(() => {
    if (animationFallbackTimerRef.current !== null) {
      window.clearTimeout(animationFallbackTimerRef.current);
      animationFallbackTimerRef.current = null;
    }

    if (popFallbackTimerRef.current !== null) {
      window.clearTimeout(popFallbackTimerRef.current);
      popFallbackTimerRef.current = null;
    }
  }, []);

  const finalise = useCallback(() => {
    if (settledRef.current) return;

    settledRef.current = true;
    clearFallbackTimers();
    isClosingRef.current = false;
    setIsClosing(false);
    closePhaseRef.current = 'idle';

    const onClosed = onClosedRef.current;
    onClosedRef.current = null;

    onFinaliseRef.current();
    onClosed?.();
  }, [clearFallbackTimers]);

  const settleCloseAfterAnimation = useCallback(() => {
    if (!isClosingRef.current) return;

    if (!historyBack || !historyLayerTokenRef.current) {
      finalise();
      return;
    }

    if (closePhaseRef.current === 'closing-history') {
      finalise();
      return;
    }

    if (closePhaseRef.current === 'closing-ui') {
      if (!historyStateHasLayer(window.history.state, historyLayerTokenRef.current)) {
        finalise();
        return;
      }

      closePhaseRef.current = 'awaiting-history-pop';
      popFallbackTimerRef.current = window.setTimeout(() => {
        finalise();
      }, 180);
      window.history.back();
    }
  }, [finalise, historyBack]);

  const resetForOpen = useCallback(() => {
    clearFallbackTimers();
    onClosedRef.current = null;
    settledRef.current = false;
    closePhaseRef.current = 'idle';
    activeRef.current = true;
    isClosingRef.current = false;
    setIsClosing(false);
  }, [clearFallbackTimers]);

  const triggerClose = useCallback((onClosed?: unknown) => {
    // Some call sites pass `onClick={requestClose}`; React forwards a SyntheticEvent
    // as the first argument, so only store real callback functions.
    if (typeof onClosed === 'function') {
      onClosedRef.current = onClosed as () => void;
    } else if (onClosed === undefined) {
      onClosedRef.current = null;
    }

    if (!activeRef.current || isClosingRef.current) return;

    settledRef.current = false;
    closePhaseRef.current = 'closing-ui';
    isClosingRef.current = true;
    setIsClosing(true);

    if (prefersReducedMotion()) {
      settleCloseAfterAnimation();
    }
  }, [settleCloseAfterAnimation]);

  const onAnimationEnd = useCallback((e: AnimationEvent) => {
    // Ignore events bubbling up from child element animations.
    if (e.currentTarget !== e.target) return;
    settleCloseAfterAnimation();
  }, [settleCloseAfterAnimation]);

  // Safety fallback if `animationend` never fires (e.g. prefers-reduced-motion
  // or animation-duration: 0).
  useEffect(() => {
    if (!isClosing) return;

    if (prefersReducedMotion()) {
      settleCloseAfterAnimation();
      return;
    }

    animationFallbackTimerRef.current = window.setTimeout(() => {
      settleCloseAfterAnimation();
    }, 200);

    return () => {
      if (animationFallbackTimerRef.current !== null) {
        window.clearTimeout(animationFallbackTimerRef.current);
        animationFallbackTimerRef.current = null;
      }
    };
  }, [isClosing, settleCloseAfterAnimation]);

  useLayoutEffect(() => {
    if (!historyBack || !active) return;

    const historyLayerToken = createHistoryLayerToken(layerPrefix);
    historyLayerTokenRef.current = historyLayerToken;
    pushHistoryLayer(historyLayerToken);

    const handlePopState = (event: PopStateEvent) => {
      if (historyStateHasLayer(event.state, historyLayerToken)) return;

      if (closePhaseRef.current === 'awaiting-history-pop') {
        finalise();
        return;
      }

      if (closePhaseRef.current === 'closing-ui') {
        closePhaseRef.current = 'closing-history';
        return;
      }

      if (isClosingRef.current) return;

      settledRef.current = false;
      closePhaseRef.current = 'closing-history';
      isClosingRef.current = true;
      setIsClosing(true);

      if (prefersReducedMotion()) settleCloseAfterAnimation();
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      historyLayerTokenRef.current = null;
      window.removeEventListener('popstate', handlePopState);
      clearFallbackTimers();
    };
  }, [active, clearFallbackTimers, finalise, historyBack, layerPrefix, settleCloseAfterAnimation]);

  useEffect(() => {
    return () => {
      clearFallbackTimers();
    };
  }, [clearFallbackTimers]);

  return { isClosing, triggerClose, resetForOpen, onAnimationEnd };
};
