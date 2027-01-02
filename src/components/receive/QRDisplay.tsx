import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useLocaleStore } from '../../stores/useLocaleStore';
import { useQRSettingsStore } from '../../stores/useQRSettingsStore';
import { useDelayedClose } from '../../hooks/useDelayedClose';
import { useAnimatedToggle } from '../../hooks/useAnimatedToggle';
import { X, Share2, Check, Eye, EyeOff, Copy, ExternalLink, ScanLine, ChevronLeft, ChevronRight, Maximize2, Download } from 'lucide-react';
import { WebCryptoUnavailableError } from '../../utils/crypto';
import { formatCurrency, formatAmount, formatAccountDisplay, maskAccount } from '../../utils/twqr';
import { buildShareUrl } from '../../utils/share';
import { canvasToBlob, downloadBlob } from '../../utils/qrImage';
import { haptic } from '../../utils/haptics';
import { isIntentUrl } from '../../utils/urlScheme';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useScrollLock } from '../../hooks/useScrollLock';
import { QRFullscreen } from './QRFullscreen';
import { ShareMenu } from '../share/ShareMenu';
import { LinkSettingsDialog } from '../share/LinkSettingsDialog';
import { AccountSelectorCard } from '../accounts/AccountSelectorCard';
import { AccountPickerSheet } from '../accounts/AccountPickerSheet';
import type { ShareData, ExpiryOption } from '../../types';
import { StyledQRCode, type StyledQRCodeHandle } from './StyledQRCode';
import { formatBankCaption } from '../../utils/accountPresentation';
import { useBankIconCache } from './useBankIconCache';
import { useQRCarousel, type QRDisplayCard, type QRRenderSlide } from './useQRCarousel';

export type { QRDisplayCard };

const SINGLE_SLOT_ID = 'slot-single' as const;

interface QRDisplayProps {
  value: string;
  amount?: number;
  bankName?: string;
  accountNumber?: string;
  bankCode?: string;
  note?: string;
  shareData: ShareData;
  onClose: () => void;
  /** When true (SharedPage), hide re-link options to prevent expiry bypass */
  isSharedView?: boolean;
  /** Bank favicon / icon URL for centre logo when logo type is 'bank'. */
  bankIconUrl?: string;
  /** Configured transfer-app URL shown only in scan-result context. */
  transferAppUrl?: string;
  /** When provided, a "重新掃描" button is shown and the modal acts as a scan result view. */
  onRescan?: () => void;
  /** Override the modal header title (defaults to t.qr.title). */
  title?: string;
  /** Optional full card list for a native scroll-snap carousel. */
  cards?: QRDisplayCard[];
  /** Active card id used to seed / sync the visible carousel state. */
  activeCardId?: string;
  /** Called after a committed account switch so the parent can stay in sync. */
  onActiveCardChange?: (cardId: string) => void;
  /** Optional entry point into the dedicated account-management page. */
  onManageAccounts?: () => void;
}

export const QRDisplay = ({
  value,
  amount,
  bankName,
  accountNumber,
  bankCode,
  note,
  shareData,
  onClose,
  isSharedView = false,
  bankIconUrl,
  transferAppUrl,
  onRescan,
  title,
  cards,
  activeCardId,
  onActiveCardChange,
  onManageAccounts,
}: QRDisplayProps) => {
  const t = useLocaleStore((s) => s.t);
  const storedLogoType = useQRSettingsStore((s) => s.logoType);
  const storedShowAccount = useQRSettingsStore((s) => s.showAccount);
  const storedShowBankName = useQRSettingsStore((s) => s.showBankName);
  const storedCustomName = useQRSettingsStore((s) => s.customName);
  const storedDotStyle = useQRSettingsStore((s) => s.dotStyle);
  const storedEyeStyle = useQRSettingsStore((s) => s.eyeStyle);

  // Shared view always uses defaults — viewer's personal settings must not leak.
  const logoType = isSharedView ? 'opentwqr' as const : storedLogoType;
  const showAccountSetting = isSharedView ? false : storedShowAccount;
  const showBankNameSetting = isSharedView ? false : storedShowBankName;
  const customName = isSharedView ? '' : storedCustomName;
  const dotStyle = isSharedView ? 'square' as const : storedDotStyle;
  const eyeStyle = isSharedView ? 'square' as const : storedEyeStyle;

  const allCards = useMemo<QRDisplayCard[]>(() => {
    if (cards && cards.length > 0) return cards;
    return [{
      id: SINGLE_SLOT_ID,
      value,
      bankName,
      bankCode,
      accountNumber,
      bankIconUrl,
      shareData,
    }];
  }, [cards, value, bankName, bankCode, accountNumber, bankIconUrl, shareData]);

  const { defaultCenterImage, centerImagesByCardId } = useBankIconCache(allCards, logoType);

  const [qrSize, setQrSize] = useState(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
    return Math.max(180, Math.min(280, Math.floor(vw * 0.58)));
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showAccountPicker, setShowAccountPicker] = useState(false);
  const shareMenu = useAnimatedToggle({ historyBack: true });
  const linkSettingsToggle = useAnimatedToggle({ historyBack: true });
  const [linkExpiry, setLinkExpiry] = useState<ExpiryOption>(0);
  const [linkPassword, setLinkPassword] = useState('');
  const [isEncrypting, setIsEncrypting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackClosing, setFeedbackClosing] = useState(false);
  const [accountRevealed, setAccountRevealed] = useState(showAccountSetting);

  const feedbackShowTimerRef = useRef<number | null>(null);
  const feedbackHideTimerRef = useRef<number | null>(null);
  const qrHandleRef = useRef<Record<string, StyledQRCodeHandle | null>>({});
  const modalRef = useRef<HTMLDivElement>(null);

  const hasOverlayAbove = isFullscreen || shareMenu.isOpen || linkSettingsToggle.isOpen || showAccountPicker || isEncrypting;

  const {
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
  } = useQRCarousel({
    allCards,
    activeCardId,
    onActiveCardChange,
    keyboardBlocked: hasOverlayAbove,
  });

  const currentCard = currentRenderSlide?.card ?? allCards[0];
  const currentValue = currentCard?.value ?? value;
  const currentBankName = currentCard?.bankName;
  const currentBankCode = currentCard?.bankCode;
  const currentAccountNumber = currentCard?.accountNumber;
  const currentShareData = currentCard?.shareData ?? shareData;
  const currentCenterImage = currentCard ? centerImagesByCardId[currentCard.id] : defaultCenterImage;
  const currentPosition = activeIndex + 1;
  const currentAccountTitle = currentCard?.label || currentBankName || t.receive.myAccount;
  const currentAccountLiveLabel = t.qr.currentAccountLive(currentAccountTitle, currentPosition, allCards.length);

  const accountPickerOptions = useMemo(() => {
    const orderedCards = [...allCards].sort((left, right) => {
      if (left.id === currentCard?.id) return -1;
      if (right.id === currentCard?.id) return 1;
      return (left.bankCode ?? '').localeCompare(right.bankCode ?? '');
    });

    const titleCounts = new Map<string, number>();

    const baseOptions = orderedCards.map((card) => {
      const optionTitle = card.label || card.bankName || t.receive.myAccount;
      titleCounts.set(optionTitle, (titleCounts.get(optionTitle) ?? 0) + 1);

      return {
        id: card.id,
        title: optionTitle,
        accountNumber: card.accountNumber,
        caption: formatBankCaption(card.bankName, card.bankCode),
        bankCode: card.bankCode ?? '—',
        iconUrl: card.bankIconUrl,
      };
    });

    return baseOptions.map((option) => ({
      id: option.id,
      title: option.title,
      subtitle: option.accountNumber && (titleCounts.get(option.title) ?? 0) > 1
        ? maskAccount(option.accountNumber)
        : undefined,
      caption: option.caption,
      bankCode: option.bankCode,
      iconUrl: option.iconUrl,
    }));
  }, [allCards, currentCard?.id, t.receive.myAccount]);

  const qrRefCallbacks = useMemo<Record<string, (handle: StyledQRCodeHandle | null) => void>>(() => {
    const callbacks: Record<string, (handle: StyledQRCodeHandle | null) => void> = {};
    for (const slide of renderSlides) {
      callbacks[slide.renderKey] = (handle) => {
        qrHandleRef.current[slide.renderKey] = handle;
      };
    }
    return callbacks;
  }, [renderSlides]);

  const getExportCanvas = useCallback((): HTMLCanvasElement | null => {
    return currentRenderSlide ? (qrHandleRef.current[currentRenderSlide.renderKey]?.getCanvas() ?? null) : null;
  }, [currentRenderSlide]);

  const trimmedCustomName = customName.trim();

  const exportLabels = useMemo(() => ({
    customName: trimmedCustomName || undefined,
    bankLine: showBankNameSetting && currentBankName && currentBankCode
      ? `(${currentBankCode}) ${currentBankName}`
      : undefined,
    accountLine: currentAccountNumber && accountRevealed
      ? currentAccountNumber
      : undefined,
  }), [accountRevealed, currentAccountNumber, currentBankCode, currentBankName, showBankNameSetting, trimmedCustomName]);

  const { isClosing, requestClose, onAnimationEnd } = useDelayedClose(onClose, { historyBack: true });

  const supportsNativeShare = typeof navigator.share === 'function';
  const supportsClipboardWrite = typeof ClipboardItem !== 'undefined' && typeof navigator.clipboard?.write === 'function';

  useFocusTrap(modalRef, !shareMenu.isOpen && !linkSettingsToggle.isOpen && !isFullscreen && !showAccountPicker);
  useScrollLock(true);

  const showFeedback = useCallback((msg: string) => {
    haptic();
    if (feedbackShowTimerRef.current) window.clearTimeout(feedbackShowTimerRef.current);
    if (feedbackHideTimerRef.current) window.clearTimeout(feedbackHideTimerRef.current);
    setFeedbackClosing(false);
    setFeedback(msg);
    feedbackShowTimerRef.current = window.setTimeout(() => {
      setFeedbackClosing(true);
      feedbackHideTimerRef.current = window.setTimeout(() => {
        setFeedback(null);
        setFeedbackClosing(false);
      }, 200);
    }, 2300);
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackShowTimerRef.current) window.clearTimeout(feedbackShowTimerRef.current);
      if (feedbackHideTimerRef.current) window.clearTimeout(feedbackHideTimerRef.current);
    };
  }, []);

  // Screen Wake Lock — keep display awake while showing payment QR (normal & fullscreen)
  useEffect(() => {
    let active = true;
    let wakeLock: WakeLockSentinel | null = null;

    const request = async () => {
      if (!active || !('wakeLock' in navigator)) return;
      try {
        const sentinel = await navigator.wakeLock.request('screen');
        if (!active) {
          sentinel.release().catch(() => {});
          return;
        }
        wakeLock = sentinel;
      } catch {
        /* unsupported, low battery, or permission denied — silent no-op */
      }
    };

    request();

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') request();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      wakeLock?.release().catch(() => {});
    };
  }, []);

  // Escape handler — closes the topmost active layer
  const shareMenuIsOpen = shareMenu.isOpen;
  const shareMenuClose = shareMenu.close;
  const linkSettingsIsOpen = linkSettingsToggle.isOpen;
  const linkSettingsClose = linkSettingsToggle.close;
  const accountPickerIsOpen = showAccountPicker;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isFullscreen || isEncrypting || accountPickerIsOpen) return;
      if (linkSettingsIsOpen) { linkSettingsClose(); return; }
      if (shareMenuIsOpen) { shareMenuClose(); return; }
      requestClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [requestClose, isFullscreen, shareMenuIsOpen, shareMenuClose, linkSettingsIsOpen, linkSettingsClose, isEncrypting, accountPickerIsOpen]);

  // Responsive QR size for the modal view
  useEffect(() => {
    const update = () => {
      const vw = window.innerWidth;
      setQrSize(Math.max(180, Math.min(280, Math.floor(vw * 0.58))));
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  /* --- Account actions --- */

  const handleCopyAccount = useCallback(async () => {
    if (!currentAccountNumber) return;
    try {
      await navigator.clipboard.writeText(currentAccountNumber);
      showFeedback(t.qr.copiedAccount);
    } catch {
      showFeedback(t.qr.copyFailed);
    }
  }, [currentAccountNumber, showFeedback, t]);

  const handleToggleReveal = useCallback(() => {
    setAccountRevealed((prev) => !prev);
  }, []);

  /* --- Share helpers --- */

  const copyToClipboard = useCallback(async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      showFeedback(t.share.copiedLink);
    } catch {
      showFeedback(t.qr.copyFailed);
    }
  }, [showFeedback, t]);

  const shareViaSystem = useCallback(async (url: string) => {
    const payload = {
      title: t.qr.shareTitle,
      text: t.qr.shareText(amount && amount > 0 ? formatCurrency(amount) : '', currentBankName || ''),
      url,
    };
    if (navigator.share) {
      try {
        await navigator.share(payload);
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    await copyToClipboard(url);
  }, [amount, copyToClipboard, currentBankName, t]);

  /* --- Share menu actions --- */

  const handleCopyTransferText = useCallback(async () => {
    if (!currentAccountNumber) return;
    const bankHeader = formatBankCaption(currentBankName, currentBankCode) || currentBankCode || '';
    const lines = [
      ...(bankHeader ? [bankHeader] : []),
      `${t.share.textAccountLabel}${currentAccountNumber}`,
      ...(amount != null && amount > 0 ? [`${t.share.textAmountLabel}${formatCurrency(amount)}`] : []),
      ...(note ? [`${t.share.textNoteLabel}${note}`] : []),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      showFeedback(t.share.copiedText);
    } catch {
      showFeedback(t.qr.copyFailed);
    }
    shareMenu.close();
  }, [amount, currentAccountNumber, currentBankCode, currentBankName, note, shareMenu, showFeedback, t]);

  const handleQuickLink = useCallback(async (action: 'copy' | 'share') => {
    if (!currentShareData) return;
    shareMenu.close();
    setIsEncrypting(true);
    try {
      const url = await buildShareUrl(currentShareData, { expiry: 0, password: '' });
      if (action === 'copy') {
        await copyToClipboard(url);
      } else {
        await shareViaSystem(url);
      }
    } catch (err) {
      showFeedback(
        err instanceof WebCryptoUnavailableError
          ? t.linkSettings.unsupportedBrowser
          : t.linkSettings.createFailed,
      );
    }
    setIsEncrypting(false);
  }, [copyToClipboard, currentShareData, shareMenu, shareViaSystem, showFeedback, t]);

  const handleCopyLink = useCallback(() => {
    void handleQuickLink('copy');
  }, [handleQuickLink]);

  const handleShareLink = useCallback(() => {
    void handleQuickLink('share');
  }, [handleQuickLink]);

  const handleProtectedLink = useCallback(() => {
    shareMenu.close(() => {
      setLinkExpiry(3600);
      setLinkPassword('');
      linkSettingsToggle.open();
    });
  }, [shareMenu, linkSettingsToggle]);

  const handleShareImage = useCallback(async () => {
    try {
      const qrCanvas = getExportCanvas();
      if (!qrCanvas) return;

      const pngBlob = await canvasToBlob(qrCanvas, qrSize, 32, exportLabels);
      const file = new File([pngBlob], 'opentwqr.png', { type: 'image/png' });

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: t.qr.shareImageTitle });
        shareMenu.close();
        return;
      }

      downloadBlob(pngBlob, 'opentwqr.png');
      showFeedback(t.share.downloadedImage);
      shareMenu.close();
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      showFeedback(t.share.shareFailed);
      shareMenu.close();
    }
  }, [getExportCanvas, qrSize, exportLabels, shareMenu, showFeedback, t]);

  const handleDownloadImage = useCallback(async () => {
    try {
      const qrCanvas = getExportCanvas();
      if (!qrCanvas) return;

      const pngBlob = await canvasToBlob(qrCanvas, qrSize, 32, exportLabels);
      downloadBlob(pngBlob, 'opentwqr.png');
      showFeedback(t.share.downloadedImage);
    } catch {
      showFeedback(t.share.downloadFailed);
    }
    if (shareMenu.isOpen) shareMenu.close();
  }, [getExportCanvas, qrSize, exportLabels, shareMenu, showFeedback, t]);

  const handleCopyImage = useCallback(async () => {
    try {
      const qrCanvas = getExportCanvas();
      if (!qrCanvas) return;

      const pngBlob = await canvasToBlob(qrCanvas, qrSize, 32, exportLabels);
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': pngBlob }),
      ]);
      showFeedback(t.share.copiedImage);
    } catch {
      showFeedback(t.qr.copyFailed);
    }
    shareMenu.close();
  }, [getExportCanvas, qrSize, exportLabels, shareMenu, showFeedback, t]);

  /* --- Link settings actions --- */

  const handleLinkConfirm = useCallback(async () => {
    if (!currentShareData) return;
    setIsEncrypting(true);
    try {
      const url = await buildShareUrl(currentShareData, { expiry: linkExpiry, password: linkPassword });
      await copyToClipboard(url);
    } catch (err) {
      showFeedback(
        err instanceof WebCryptoUnavailableError
          ? t.linkSettings.unsupportedBrowser
          : t.linkSettings.createFailed,
      );
    }
    setIsEncrypting(false);
    linkSettingsToggle.close();
  }, [currentShareData, linkExpiry, linkPassword, copyToClipboard, showFeedback, linkSettingsToggle, t]);

  const accountActionButtonClass =
    'flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-2.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 active:scale-98 action-transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 disabled:opacity-60 disabled:cursor-default disabled:hover:bg-zinc-50 disabled:dark:hover:bg-zinc-900/70';
  const carouselArrowButtonClass =
    'pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200/80 bg-white/94 text-zinc-500 shadow-sm backdrop-blur-sm hover:text-zinc-900 hover:bg-white dark:border-zinc-700/70 dark:bg-zinc-900/92 dark:text-zinc-300 dark:hover:text-zinc-100 dark:hover:bg-zinc-900 active:scale-95 action-transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100';
  const carouselArrowTop = useMemo(() => {
    const panelVerticalPadding = 8;
    const qrCardPadding = 16;
    const customNameOffset = trimmedCustomName ? 32 : 0;

    return panelVerticalPadding + qrCardPadding + customNameOffset + qrSize / 2;
  }, [qrSize, trimmedCustomName]);

  /* --- Carousel panel renderer --- */

  const renderPanel = ({ slide, renderIndex }: { slide: QRRenderSlide; renderIndex: number }) => {
    const { card, renderKey } = slide;
    const isCurrent = renderIndex === currentRenderIndex;
    const panelCenterImage = centerImagesByCardId[card.id];

    return (
      <div className="h-full overflow-y-auto min-h-0">
        <div className={`flex flex-col items-center gap-3 py-2 ${canSwitch ? 'px-7' : 'px-6'}`}>
          <div className="relative w-full flex flex-col items-center rounded-2xl border border-zinc-200/70 bg-white p-4 shadow-xs transition-shadow hover:shadow-md dark:border-zinc-800/70">
            {trimmedCustomName && (
              <p className="text-sm font-semibold text-zinc-800 text-center mb-3">{trimmedCustomName}</p>
            )}
            <div className="mx-auto w-fit leading-0">
              <button
                type="button"
                onClick={() => {
                  if (isCurrent) setIsFullscreen(true);
                }}
                aria-label={t.qr.enlargeQR}
                disabled={!isCurrent}
                tabIndex={isCurrent ? 0 : -1}
                className={`block p-0 border-0 bg-transparent leading-0 transition-transform ${
                  isCurrent ? 'cursor-zoom-in active:scale-98' : 'cursor-default'
                }`}
              >
                <StyledQRCode
                  ref={qrRefCallbacks[renderKey]}
                  value={card.value}
                  size={qrSize}
                  dotStyle={dotStyle}
                  eyeStyle={eyeStyle}
                  centerImage={panelCenterImage}
                />
              </button>
            </div>
            <Maximize2
              size={13}
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2.5 right-2.5 text-zinc-300"
            />
          </div>

          <div className="space-y-2.5 w-full">
            {amount != null && amount > 0 ? (
              <div className="flex items-baseline justify-center gap-0.5">
                <span className="text-[clamp(1.125rem,5vw,1.5rem)] font-semibold shrink-0" style={{ color: 'var(--ca)' }}>NT$</span>
                <span className="text-[clamp(1.75rem,8vw,2.25rem)] font-bold tracking-tight text-zinc-900 dark:text-zinc-100 truncate" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {formatAmount(amount)}
                </span>
              </div>
            ) : (
              <div className="text-lg font-medium text-zinc-500 dark:text-zinc-400 text-center">
                {t.amount.payerEnter}
              </div>
            )}
            {note && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 text-center">{t.qr.notePrefix}{note}</p>
            )}
            <p className="text-xs text-zinc-500 dark:text-zinc-400 text-center">{t.qr.safetyReminder}</p>
          </div>
        </div>
      </div>
    );
  };

  const showStaticFooter = Boolean(
    currentAccountNumber || currentBankName || transferAppUrl || !isSharedView || onRescan || feedback,
  );
  const canOpenAccountPicker = !isSharedView && (canSwitch || Boolean(onManageAccounts));

  const renderStaticFooter = () => {
    if (!showStaticFooter) return null;

    return (
      <div className="shrink-0 p-5 pt-3 relative space-y-3">
        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className={`absolute -top-8 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-800 dark:bg-zinc-200 text-white dark:text-zinc-900 text-xs font-medium shadow-lg motion-reduce:animate-none ${
              feedbackClosing
                ? 'animate-out fade-out zoom-out-95 duration-200'
                : 'animate-in fade-in zoom-in-95 duration-200'
            }`}
          >
            <Check size={14} aria-hidden="true" />
            {feedback}
          </div>
        )}

        <AccountSelectorCard
          title={currentCard?.label || currentBankName || t.receive.myAccount}
          subtitle={currentAccountNumber ? (accountRevealed ? formatAccountDisplay(currentAccountNumber) : maskAccount(currentAccountNumber)) : undefined}
          caption={formatBankCaption(currentBankName, currentBankCode)}
          bankCode={currentBankCode ?? '—'}
          iconUrl={currentCard?.bankIconUrl}
          onClick={canOpenAccountPicker ? () => setShowAccountPicker(true) : undefined}
          buttonLabel={canOpenAccountPicker ? t.accountPicker.openLabel : undefined}
          showDisclosure={canOpenAccountPicker}
          compact
        />

        {currentAccountNumber && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleToggleReveal}
              aria-label={accountRevealed ? t.qr.hideAccount : t.qr.revealAccount}
              aria-pressed={accountRevealed}
              title={accountRevealed ? t.qr.hideAccount : t.qr.revealAccount}
              className={accountActionButtonClass}
            >
              {accountRevealed
                ? <EyeOff size={18} aria-hidden="true" />
                : <Eye size={18} aria-hidden="true" />}
              <span className="truncate">{accountRevealed ? t.qr.hideAccount : t.qr.revealAccount}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyAccount}
              aria-label={t.qr.copyAccount}
              title={t.qr.copyAccount}
              className={accountActionButtonClass}
            >
              <Copy size={18} aria-hidden="true" />
              <span className="truncate">{t.qr.copyAccount}</span>
            </button>
          </div>
        )}

        {transferAppUrl && (
          <a
            href={transferAppUrl}
            {...(isIntentUrl(transferAppUrl) ? { target: '_blank', rel: 'noreferrer' } : {})}
            onClick={() => haptic()}
            className="w-full flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl btn-accent active:scale-98 action-transition shadow-xs font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
          >
            <ExternalLink size={18} aria-hidden="true" />
            {t.scan.openBankApp}
          </a>
        )}

        {isSharedView ? (
          <button
            type="button"
            onClick={handleDownloadImage}
            className="w-full flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl btn-accent active:scale-98 action-transition shadow-xs font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
          >
            <Download size={18} aria-hidden="true" />
            <span>{t.share.downloadImage}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => shareMenu.open()}
            className={`w-full flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl active:scale-98 action-transition font-semibold focus-visible:outline-hidden focus-visible:ring-2 ${
              transferAppUrl
                ? 'text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100'
                : 'btn-accent shadow-xs focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950'
            }`}
          >
            <Share2 size={18} aria-hidden="true" />
            <span>{t.qr.share}</span>
          </button>
        )}

        {onRescan && (
          <button
            type="button"
            onClick={() => {
              haptic();
              requestClose(() => onRescan());
            }}
            className="w-full flex items-center justify-center gap-2 text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors py-2 text-sm font-medium rounded-lg focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
          >
            <ScanLine size={16} aria-hidden="true" />
            {t.scan.rescan}
          </button>
        )}
      </div>
    );
  };

  /* --- Main modal --- */
  return (
    <>
      <div ref={modalRef} className="fixed inset-0 z-80">
        {/* Backdrop — animated independently; clicks close the modal */}
        <div
          className={`absolute inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm motion-reduce:animate-none ${
            isClosing ? 'animate-out fade-out duration-150' : 'animate-in fade-in duration-200'
          }`}
          onClick={requestClose}
          aria-hidden="true"
        />

        {/* Card centering — pointer-events-none lets clicks fall through to backdrop */}
        <div className="absolute inset-0 flex items-center justify-center p-4 sm:p-6 pointer-events-none">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="qr-modal-title"
            className={`pointer-events-auto app-modal-shell w-full max-w-sm bg-white dark:bg-zinc-900 shadow-2xl flex flex-col overflow-hidden max-h-app-modal motion-reduce:animate-none ${isClosing ? 'animate-out fade-out zoom-out-95 duration-150' : 'animate-in fade-in zoom-in-95 duration-200'}`}
            onAnimationEnd={onAnimationEnd}
          >
            <div className={`flex-1 flex flex-col min-h-0 ${canSwitch ? 'select-none' : ''}`}>
              {/* Header */}
              <div className="shrink-0 px-5 pt-4 pb-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <h2 id="qr-modal-title" className="truncate text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                        {title ?? t.qr.title}
                      </h2>
                      {canSwitch && (
                        <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-1 text-xs font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400" style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {currentPosition}/{allCards.length}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={requestClose}
                    aria-label={t.common.close}
                    className="-mr-2 flex min-h-11 min-w-11 items-center justify-center rounded-full p-2.5 text-zinc-400 transition-colors hover:text-zinc-700 hover:bg-zinc-100 dark:hover:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <X size={20} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <span className="sr-only" aria-live="polite">
                {currentAccountLiveLabel}
              </span>

              {/* Card viewport */}
              <div className="relative flex-1 min-h-0 overflow-hidden">
                {canSwitch && (
                  <>
                    <div
                      className="pointer-events-none absolute left-1.5 z-10 -translate-y-1/2 sm:left-2"
                      style={{ top: carouselArrowTop }}
                    >
                      <button
                        type="button"
                        onClick={handleGoPrev}
                        aria-label={t.qr.switchPrev}
                        className={carouselArrowButtonClass}
                      >
                        <ChevronLeft size={16} aria-hidden="true" />
                      </button>
                    </div>

                    <div
                      className="pointer-events-none absolute right-1.5 z-10 -translate-y-1/2 sm:right-2"
                      style={{ top: carouselArrowTop }}
                    >
                      <button
                        type="button"
                        onClick={handleGoNext}
                        aria-label={t.qr.switchNext}
                        className={carouselArrowButtonClass}
                      >
                        <ChevronRight size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}
                {canSwitch ? (
                  <div
                    ref={scrollViewportRef}
                    className="h-full flex overflow-x-auto overflow-y-hidden scrollbar-none"
                    style={{
                      scrollSnapType: 'x mandatory',
                      overscrollBehaviorX: 'contain',
                      WebkitOverflowScrolling: 'touch',
                    }}
                    onScroll={handleViewportScroll}
                  >
                    {renderSlides.map((slide, renderIndex) => {
                      const isCurrent = renderIndex === currentRenderIndex;

                      return (
                        <div
                          key={slide.renderKey}
                          className="w-full h-full shrink-0"
                          style={{ scrollSnapAlign: 'start', scrollSnapStop: 'always' }}
                          inert={!isCurrent}
                          aria-hidden={!isCurrent}
                        >
                          {renderPanel({ slide, renderIndex })}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  currentRenderSlide ? renderPanel({ slide: currentRenderSlide, renderIndex: currentRenderIndex }) : null
                )}
              </div>
            </div>
            {renderStaticFooter()}
          </div>
        </div>
      </div>

      {/* Sub-overlays — rendered outside the main modal to prevent
          animationend events from bubbling into the QR card handler */}

      {!isSharedView && shareMenu.isOpen && (
        <ShareMenu
          isClosing={shareMenu.isClosing}
          onClose={() => shareMenu.close()}
          onAnimationEnd={shareMenu.onAnimationEnd}
          onCopyTransferText={currentAccountNumber ? handleCopyTransferText : undefined}
          onCopyLink={handleCopyLink}
          onShareLink={handleShareLink}
          onProtectedLink={handleProtectedLink}
          onCopyImage={supportsClipboardWrite ? handleCopyImage : undefined}
          onShareImage={handleShareImage}
          onDownloadImage={handleDownloadImage}
          supportsNativeShare={supportsNativeShare}
        />
      )}

      {!isSharedView && linkSettingsToggle.isOpen && (
        <LinkSettingsDialog
          isClosing={linkSettingsToggle.isClosing}
          onClose={() => !isEncrypting && linkSettingsToggle.close()}
          onAnimationEnd={linkSettingsToggle.onAnimationEnd}
          expiry={linkExpiry}
          setExpiry={setLinkExpiry}
          password={linkPassword}
          setPassword={setLinkPassword}
          isEncrypting={isEncrypting}
          onConfirm={handleLinkConfirm}
        />
      )}

      {showAccountPicker && (
        <AccountPickerSheet
          title={t.accountPicker.title}
          description={t.accountPicker.description}
          options={accountPickerOptions}
          selectedId={currentCard?.id ?? allCards[0]?.id ?? ''}
          onSelect={handleSelectAccountFromPicker}
          onClose={() => setShowAccountPicker(false)}
          onManageAccounts={onManageAccounts ? () => {
            setShowAccountPicker(false);
            requestClose(() => onManageAccounts());
          } : undefined}
          manageLabel={t.accountPicker.manageAccounts}
          selectedLabel={t.accountPicker.selected}
          closeLabel={t.common.close}
        />
      )}

      {isFullscreen && (
        <QRFullscreen
          value={currentValue}
          amount={amount}
          bankName={currentBankName}
          note={note}
          onExit={() => setIsFullscreen(false)}
          qrCenterImage={currentCenterImage}
          customName={trimmedCustomName || undefined}
          showBankName={showBankNameSetting}
          accountNumber={currentAccountNumber}
          bankCode={currentBankCode}
          showAccount={Boolean(currentAccountNumber)}
          accountRevealed={accountRevealed}
          dotStyle={dotStyle}
          eyeStyle={eyeStyle}
        />
      )}
    </>
  );
};
