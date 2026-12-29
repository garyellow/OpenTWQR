import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ShareData } from '../../types';
import { haptic } from '../../utils/haptics';
import { prefersReducedMotion } from '../../utils/motion';

/** Data for a renderable QR card in the carousel. */
export interface QRDisplayCard {
  id: string;
  label?: string;
  value: string;
  bankName?: string;
  bankCode?: string;
  accountNumber?: string;
  bankIconUrl?: string;
  shareData?: ShareData;
}

export interface QRRenderSlide {
  renderKey: string;
  card: QRDisplayCard;
  logicalIndex: number;
}

const SCROLL_SETTLE_DELAY_MS = 160;

function clampIndex(index: number, length: number) {
  if (length <= 0) return 0;
  return Math.min(length - 1, Math.max(0, index));
}

function findCardIndex(cards: QRDisplayCard[], cardId?: string) {
  if (cards.length === 0) return 0;
  if (!cardId) return 0;
  const found = cards.findIndex((card) => card.id === cardId);
  return found >= 0 ? found : 0;
}

function buildRenderSlides(cards: QRDisplayCard[]): QRRenderSlide[] {
  if (cards.length <= 1) {
    return cards.map((card, logicalIndex) => ({
      renderKey: `real-${card.id}`,
      card,
      logicalIndex,
    }));
  }

  const lastLogicalIndex = cards.length - 1;

  return [
    {
      renderKey: `clone-head-${cards[lastLogicalIndex].id}`,
      card: cards[lastLogicalIndex],
      logicalIndex: lastLogicalIndex,
    },
    ...cards.map((card, logicalIndex) => ({
      renderKey: `real-${card.id}`,
      card,
      logicalIndex,
    })),
    {
      renderKey: `clone-tail-${cards[0].id}`,
      card: cards[0],
      logicalIndex: 0,
    },
  ];
}

function getNearestRenderIndex(scrollLeft: number, viewportWidth: number, renderSlideCount: number) {
  if (renderSlideCount <= 1 || viewportWidth <= 0) return 0;
  return clampIndex(Math.round(scrollLeft / viewportWidth), renderSlideCount);
}

function getRealRenderIndex(logicalIndex: number, logicalCount: number) {
  if (logicalCount <= 1) return 0;
  return clampIndex(logicalIndex, logicalCount) + 1;
}

function getLoopedRenderIndex(rawRenderIndex: number, logicalCount: number) {
  if (logicalCount <= 1) return 0;
  if (rawRenderIndex === 0) return logicalCount;
  if (rawRenderIndex === logicalCount + 1) return 1;
  return clampIndex(rawRenderIndex, logicalCount + 2);
}

interface UseQRCarouselOptions {
  allCards: QRDisplayCard[];
  activeCardId?: string;
  onActiveCardChange?: (cardId: string) => void;
  /** Disable Left/Right keyboard switching while a sub-overlay is open. */
  keyboardBlocked: boolean;
}

/**
 * Infinite-loop native scroll-snap carousel controller for multi-account QR views.
 * Manages clone slides, scroll settle synchronisation, picker jumps, and arrow keys.
 */
export function useQRCarousel({
  allCards,
  activeCardId,
  onActiveCardChange,
  keyboardBlocked,
}: UseQRCarouselOptions) {
  const externalActiveIndex = useMemo(
    () => findCardIndex(allCards, activeCardId),
    [allCards, activeCardId],
  );

  const renderSlides = useMemo(() => buildRenderSlides(allCards), [allCards]);
  const canSwitch = allCards.length > 1;
  const hasExternalSync = canSwitch && activeCardId != null && typeof onActiveCardChange === 'function';

  const [currentRenderIndex, setCurrentRenderIndex] = useState(() =>
    getRealRenderIndex(externalActiveIndex, allCards.length),
  );
  const currentRenderIndexRef = useRef(currentRenderIndex);
  const scrollViewportRef = useRef<HTMLDivElement>(null);
  const scrollSettleTimerRef = useRef<number | null>(null);

  const syncCurrentRenderIndex = useCallback((nextRenderIndex: number) => {
    currentRenderIndexRef.current = nextRenderIndex;
    setCurrentRenderIndex(nextRenderIndex);
  }, []);

  const clearScrollSettleTimer = useCallback(() => {
    if (scrollSettleTimerRef.current) {
      window.clearTimeout(scrollSettleTimerRef.current);
      scrollSettleTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearScrollSettleTimer, [clearScrollSettleTimer]);

  const scrollToRenderIndex = useCallback(
    (targetRenderIndex: number, behavior: 'smooth' | 'instant' = 'smooth') => {
      const viewport = scrollViewportRef.current;
      if (!viewport || !canSwitch) return;

      const nextRenderIndex = clampIndex(targetRenderIndex, renderSlides.length);
      const left = viewport.clientWidth * nextRenderIndex;

      if (behavior !== 'smooth' || prefersReducedMotion()) {
        viewport.scrollLeft = left;
        return;
      }

      try {
        viewport.scrollTo({ left, behavior: 'smooth' });
      } catch {
        viewport.scrollLeft = left;
      }
    },
    [canSwitch, renderSlides.length],
  );

  const commitLogicalIndex = useCallback(
    (nextLogicalIndex: number) => {
      const safeIndex = clampIndex(nextLogicalIndex, allCards.length);
      const nextCardId = allCards[safeIndex]?.id;

      if (hasExternalSync && nextCardId && nextCardId !== activeCardId) {
        onActiveCardChange?.(nextCardId);
      }
    },
    [activeCardId, allCards, hasExternalSync, onActiveCardChange],
  );

  const syncActiveIndexFromScroll = useCallback(() => {
    const viewport = scrollViewportRef.current;
    if (!viewport || !canSwitch) return;

    const rawRenderIndex = getNearestRenderIndex(viewport.scrollLeft, viewport.clientWidth, renderSlides.length);
    const nextRenderIndex = getLoopedRenderIndex(rawRenderIndex, allCards.length);
    const nextSlide = renderSlides[nextRenderIndex];
    if (!nextSlide) return;

    if (nextRenderIndex !== currentRenderIndexRef.current) {
      syncCurrentRenderIndex(nextRenderIndex);
    }

    commitLogicalIndex(nextSlide.logicalIndex);

    if (nextRenderIndex !== rawRenderIndex) {
      scrollToRenderIndex(nextRenderIndex, 'instant');
    }
  }, [allCards.length, canSwitch, commitLogicalIndex, renderSlides, scrollToRenderIndex, syncCurrentRenderIndex]);

  const syncVisibleRenderIndexFromScroll = useCallback(() => {
    const viewport = scrollViewportRef.current;
    if (!viewport || !canSwitch) return;

    const rawRenderIndex = getNearestRenderIndex(viewport.scrollLeft, viewport.clientWidth, renderSlides.length);
    if (rawRenderIndex !== currentRenderIndexRef.current) {
      syncCurrentRenderIndex(rawRenderIndex);
    }
  }, [canSwitch, renderSlides.length, syncCurrentRenderIndex]);

  const handleViewportScroll = useCallback(() => {
    if (!canSwitch) return;

    syncVisibleRenderIndexFromScroll();
    clearScrollSettleTimer();

    scrollSettleTimerRef.current = window.setTimeout(() => {
      syncActiveIndexFromScroll();
    }, SCROLL_SETTLE_DELAY_MS);
  }, [canSwitch, clearScrollSettleTimer, syncActiveIndexFromScroll, syncVisibleRenderIndexFromScroll]);

  useEffect(() => {
    const viewport = scrollViewportRef.current;
    if (!viewport || !canSwitch) return;

    const handleScrollEnd = () => {
      clearScrollSettleTimer();
      syncActiveIndexFromScroll();
    };

    viewport.addEventListener('scrollend', handleScrollEnd as EventListener);
    return () => viewport.removeEventListener('scrollend', handleScrollEnd as EventListener);
  }, [canSwitch, clearScrollSettleTimer, syncActiveIndexFromScroll]);

  useLayoutEffect(() => {
    if (!canSwitch) return;
    const desiredRenderIndex = getRealRenderIndex(externalActiveIndex, allCards.length);

    if (desiredRenderIndex !== currentRenderIndexRef.current) {
      syncCurrentRenderIndex(desiredRenderIndex);
    }

    scrollToRenderIndex(desiredRenderIndex, 'instant');
  }, [allCards.length, canSwitch, externalActiveIndex, scrollToRenderIndex, syncCurrentRenderIndex]);

  useEffect(() => {
    if (!canSwitch) return;

    const handleResize = () => {
      scrollToRenderIndex(currentRenderIndexRef.current, 'instant');
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [canSwitch, scrollToRenderIndex]);

  const goToRenderIndex = useCallback(
    (targetRenderIndex: number) => {
      const nextRenderIndex = clampIndex(targetRenderIndex, renderSlides.length);
      if (nextRenderIndex === currentRenderIndexRef.current) return;
      haptic();
      scrollToRenderIndex(nextRenderIndex, 'smooth');
    },
    [renderSlides.length, scrollToRenderIndex],
  );

  const normalizeLoopBoundaryForNavigation = useCallback(() => {
    if (!canSwitch) return currentRenderIndexRef.current;

    const nextRenderIndex = getLoopedRenderIndex(currentRenderIndexRef.current, allCards.length);
    if (nextRenderIndex === currentRenderIndexRef.current) return nextRenderIndex;

    const nextSlide = renderSlides[nextRenderIndex];
    if (!nextSlide) return currentRenderIndexRef.current;

    clearScrollSettleTimer();
    syncCurrentRenderIndex(nextRenderIndex);
    commitLogicalIndex(nextSlide.logicalIndex);
    scrollToRenderIndex(nextRenderIndex, 'instant');

    return nextRenderIndex;
  }, [allCards.length, canSwitch, clearScrollSettleTimer, commitLogicalIndex, renderSlides, scrollToRenderIndex, syncCurrentRenderIndex]);

  const handleGoPrev = useCallback(() => {
    if (!canSwitch) return;
    const baseRenderIndex = normalizeLoopBoundaryForNavigation();
    const targetRenderIndex = baseRenderIndex <= 1 ? 0 : baseRenderIndex - 1;
    goToRenderIndex(targetRenderIndex);
  }, [canSwitch, goToRenderIndex, normalizeLoopBoundaryForNavigation]);

  const handleGoNext = useCallback(() => {
    if (!canSwitch) return;
    const baseRenderIndex = normalizeLoopBoundaryForNavigation();
    const targetRenderIndex = baseRenderIndex >= allCards.length ? allCards.length + 1 : baseRenderIndex + 1;
    goToRenderIndex(targetRenderIndex);
  }, [allCards.length, canSwitch, goToRenderIndex, normalizeLoopBoundaryForNavigation]);

  const handleSelectAccountFromPicker = useCallback(
    (cardId: string) => {
      const logicalIndex = findCardIndex(allCards, cardId);
      if (logicalIndex < 0) return;

      const targetRenderIndex = canSwitch
        ? getRealRenderIndex(logicalIndex, allCards.length)
        : 0;

      if (targetRenderIndex === currentRenderIndexRef.current) return;

      if (canSwitch) {
        goToRenderIndex(targetRenderIndex);
        return;
      }

      const nextSlide = renderSlides[targetRenderIndex];
      if (!nextSlide) return;
      syncCurrentRenderIndex(targetRenderIndex);
      commitLogicalIndex(nextSlide.logicalIndex);
    },
    [allCards, canSwitch, commitLogicalIndex, goToRenderIndex, renderSlides, syncCurrentRenderIndex],
  );

  // Left/Right arrow keys — switch accounts (desktop keyboard support)
  useEffect(() => {
    if (!canSwitch) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (keyboardBlocked) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleGoPrev();
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleGoNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canSwitch, handleGoNext, handleGoPrev, keyboardBlocked]);

  const currentRenderSlide = renderSlides[currentRenderIndex] ?? renderSlides[0];
  const activeIndex = currentRenderSlide?.logicalIndex ?? 0;

  return {
    renderSlides,
    canSwitch,
    currentRenderIndex,
    currentRenderSlide,
    activeIndex,
    scrollViewportRef,
    handleViewportScroll,
    handleGoPrev,
    handleGoNext,
    handleSelectAccountFromPicker,
  };
}
