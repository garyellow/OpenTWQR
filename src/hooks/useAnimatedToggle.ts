import { useState, useCallback } from 'react';
import { useOverlayHistoryClose } from './useOverlayHistoryClose';

interface UseAnimatedToggleOptions {
  /** When true, browser Back / swipe-back closes this layer before leaving the page. */
  historyBack?: boolean;
}

export interface AnimatedToggleClose {
  (): void;
  (onClosed: () => void): void;
}

/**
 * Manages visibility + closing animation state for overlays, with optional
 * browser Back / swipe-back support.
 *
 * Usage:
 *   const toggle = useAnimatedToggle();
 *   // `close()` starts exit animation; the overlay unmounts when the
 *   //  `onAnimationEnd` handler fires or the safety timeout elapses.
 *   // Optionally run a callback after unmount: `close(() => doSomething())`.
 */
export const useAnimatedToggle = (options: UseAnimatedToggleOptions = {}) => {
  const { historyBack = false } = options;
  const [isOpen, setIsOpen] = useState(false);

  const handleFinalise = useCallback(() => {
    setIsOpen(false);
  }, []);

  const { isClosing, triggerClose, resetForOpen, onAnimationEnd } = useOverlayHistoryClose({
    active: isOpen,
    historyBack,
    layerPrefix: 'animated-toggle',
    onFinalise: handleFinalise,
  });

  const open = useCallback(() => {
    resetForOpen();
    setIsOpen(true);
  }, [resetForOpen]);

  const close: AnimatedToggleClose = triggerClose;

  return { isOpen, isClosing, open, close, onAnimationEnd } as const;
};
