import { useRef, useEffect } from 'react';
import { useDelayedClose, type DelayedCloseRequest } from '../../hooks/useDelayedClose';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useScrollLock } from '../../hooks/useScrollLock';

interface AnimatedModalProps {
  /** Called after the exit animation completes to remove the modal from the tree. */
  onClose: () => void;
  /** Render prop — receives `requestClose` to trigger the animated close. */
  children: (requestClose: DelayedCloseRequest) => React.ReactNode;
  /** Additional Tailwind classes on the fixed overlay (e.g. z-index). */
  overlayClass?: string;
  /** Additional Tailwind classes on the dialog card (e.g. max-width, padding). */
  cardClass?: string;
  ariaLabelledby?: string;
  ariaDescribedby?: string;
  /** When true, backdrop click and Escape are ignored. */
  preventClose?: boolean;
  /** Enable body scroll lock (default: true). */
  scrollLock?: boolean;
  /** Ref to the element receiving initial focus. */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  /** When true, browser Back / swipe-back closes this modal before leaving the page. */
  historyBack?: boolean;
  /** When true, keyboard focus trap is disabled (use when a sibling overlay is on top). */
  disableFocusTrap?: boolean;
}

/**
 * A self-contained modal component with backdrop, card entrance / exit
 * animation, scroll lock, focus trap and Escape-to-close.
 *
 * Architecture:
 *   - Backdrop is a sibling of the card (not a parent), so its animation
 *     events never bubble into the card's `onAnimationEnd` handler.
 *   - `onAnimationEnd` is attached **only** to the card, eliminating the
 *     need to filter events from the overlay's own animation.
 *   - The centering wrapper uses `pointer-events-none` so that clicks
 *     outside the card fall through to the backdrop and trigger close.
 *
 * Render it conditionally: `{showModal && <AnimatedModal ...>}`
 */
export const AnimatedModal = ({
  onClose,
  children,
  overlayClass = '',
  cardClass = '',
  ariaLabelledby,
  ariaDescribedby,
  preventClose = false,
  scrollLock = true,
  initialFocusRef,
  historyBack = true,
  disableFocusTrap = false,
}: AnimatedModalProps) => {
  const { isClosing, requestClose, onAnimationEnd } = useDelayedClose(onClose, {
    historyBack: historyBack && !preventClose,
  });
  const cardRef = useRef<HTMLDivElement>(null);

  useScrollLock(scrollLock);
  useFocusTrap(cardRef, !disableFocusTrap, initialFocusRef);

  useEffect(() => {
    if (preventClose || disableFocusTrap) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [requestClose, preventClose, disableFocusTrap]);

  return (
    <div className={`fixed inset-0 ${overlayClass}`}>
      {/* Backdrop — animated independently; clicks close the modal */}
      <div
        className={`absolute inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm motion-reduce:animate-none ${
          isClosing ? 'animate-out fade-out duration-150' : 'animate-in fade-in duration-200'
        }`}
        onClick={() => !preventClose && requestClose()}
        aria-hidden="true"
      />

      {/* Card — all interaction lives here; onAnimationEnd drives close */}
      <div className="absolute inset-0 flex items-center justify-center p-5 pointer-events-none">
        <div
          ref={cardRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={ariaLabelledby}
          aria-describedby={ariaDescribedby}
          className={`pointer-events-auto w-full bg-white dark:bg-zinc-900 app-modal-shell shadow-2xl overscroll-contain motion-reduce:animate-none ${
            isClosing
              ? 'animate-out fade-out zoom-out-95 duration-150'
              : 'animate-in fade-in zoom-in-95 duration-200'
          } ${cardClass}`}
          onAnimationEnd={onAnimationEnd}
        >
          {children(requestClose)}
        </div>
      </div>
    </div>
  );
};
