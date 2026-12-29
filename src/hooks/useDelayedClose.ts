import { useOverlayHistoryClose } from './useOverlayHistoryClose';

interface UseDelayedCloseOptions {
  /** When true, browser Back / swipe-back closes this layer before leaving the page. */
  historyBack?: boolean;
}

export interface DelayedCloseRequest {
  (): void;
  (onClosed: () => void): void;
  (event: unknown): void;
}

/**
 * Adds a short "closing" phase before the consumer's `onClose` is called,
 * giving CSS exit animations time to play and coordinating browser Back.
 *
 * Usage:
 *   const { isClosing, requestClose, onAnimationEnd } = useDelayedClose(onClose);
 *   // Replace every direct `onClose()` call with `requestClose()`.
 *   // Apply `animate-out` classes when `isClosing === true`.
 *   // Attach `onAnimationEnd` to the **overlay** element.
 */
export const useDelayedClose = (onClose: () => void, options: UseDelayedCloseOptions = {}) => {
  const { historyBack = false } = options;

  const { isClosing, triggerClose, onAnimationEnd } = useOverlayHistoryClose({
    active: true,
    historyBack,
    layerPrefix: 'delayed-close',
    onFinalise: onClose,
  });

  const requestClose: DelayedCloseRequest = triggerClose;

  return { isClosing, requestClose, onAnimationEnd };
};
