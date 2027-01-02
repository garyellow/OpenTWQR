import { useState, useCallback, useMemo, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { QRScanner } from '../components/scan/QRScanner';
import { QRDisplay } from '../components/receive/QRDisplay';
import { ScanRedirectView } from '../components/scan/ScanRedirectView';
import type { PaymentAppEntry } from '../components/scan/ScanRedirectView';
import { parseTWQR, isTWQR } from '../utils/parseTwqr';
import { generateTWQR, normalizeAccountNumber, stripCompanySuffix } from '../utils/twqr';
import { isOwnShareUrl } from '../utils/share';
import { useAppStore } from '../stores/useAppStore';
import { useBanksStore } from '../stores/useBanksStore';
import { useLocaleStore } from '../stores/useLocaleStore';
import { useUrlSchemeStore } from '../stores/useUrlSchemeStore';
import { haptic } from '../utils/haptics';
import { resolveIconSrc } from '../utils/favicon';
import { buildBankUrl, templatePrefillsTransferData } from '../utils/urlScheme';
import { Copy, Check, ScanLine, ExternalLink, Store, Download, ShieldAlert, Lock } from 'lucide-react';
import { useHistoryDismissState } from '../hooks/useHistoryDismissState';

/**
 * ScanPage state machine:
 *
 * 0. scanning=false (preloadedResult from Share Target) → jump to state 2–4
 * 1. scanning=true  → camera active
 * 2. scanning=false, parsed, showQR=false → ScanRedirectView (unified payment summary + optional transfer apps)
 * 3. scanning=false, parsed, showQR=true  → QRDisplay overlay (X → back to payment summary)
 * 4. scanning=false, !parsed              → raw result card
 *
 * Transient scan state lives in `useAppStore` so switching away and back
 * preserves the result until the user explicitly taps "重新掃描".
 */
export const ScanPage = () => {
  const t = useLocaleStore((s) => s.t);
  const banks = useBanksStore((s) => s.banks);
  const accounts = useAppStore((s) => s.accounts);
  const scanResult = useAppStore((s) => s.scanResult);
  const scanning = useAppStore((s) => s.isScanning);
  const setScanResult = useAppStore((s) => s.setScanResult);
  const resetScanState = useAppStore((s) => s.resetScanState);
  const location = useLocation();
  const navigate = useNavigate();
  const preloadedFromShare = (location.state as { preloadedResult?: string } | null)?.preloadedResult;

  const [copied, setCopied] = useState(false);
  /** When true, QRDisplay is shown as overlay on top of ScanRedirectView. */
  const [showQR, setShowQR] = useState(false);

  /**
   * When navigating here from the Share Target disambiguation screen
   * (`location.state.preloadedResult` is set), skip the camera and jump
   * directly to the result view. Clear navigation state immediately so
   * a back-then-forward doesn't re-trigger the preload.
   */
  useEffect(() => {
    if (!preloadedFromShare) return;
    const hs = window.history.state;
    window.history.replaceState(hs ? { ...hs, usr: undefined } : {}, '');
    setScanResult(preloadedFromShare, false);
  }, [preloadedFromShare, setScanResult]);

  const effectiveScanResult = preloadedFromShare ?? scanResult;
  const effectiveScanning = preloadedFromShare ? false : scanning;

  const bankByCode = useMemo(
    () => new Map(banks.map((bankEntry) => [bankEntry.code, bankEntry])),
    [banks],
  );

  const parsed = useMemo(() => {
    if (!effectiveScanResult) return null;
    return parseTWQR(effectiveScanResult);
  }, [effectiveScanResult]);

  const trimmedResult = effectiveScanResult?.trim() ?? '';

  const isUnsupportedTwqr = useMemo(
    () => Boolean(!parsed && trimmedResult && isTWQR(trimmedResult)),
    [trimmedResult, parsed],
  );

  const isMerchantQr = useMemo(
    () => Boolean(!parsed && trimmedResult && /^000201/.test(trimmedResult)),
    [trimmedResult, parsed],
  );

  const isBackupQr = useMemo(
    () => Boolean(!parsed && trimmedResult && trimmedResult.startsWith('OTWQR')),
    [trimmedResult, parsed],
  );

  const externalUrlHost = useMemo(() => {
    if (parsed || isUnsupportedTwqr || isMerchantQr || isBackupQr || !/^https?:\/\//i.test(trimmedResult)) return null;
    try {
      return new URL(trimmedResult).hostname;
    } catch {
      return null;
    }
  }, [isBackupQr, isMerchantQr, isUnsupportedTwqr, parsed, trimmedResult]);

  const isAlreadySavedAccount = useMemo(() => {
    if (!parsed) return false;
    const normalized = normalizeAccountNumber(parsed.accountNumber);
    return accounts.some(
      (a) => a.bankCode === parsed.bankCode && normalizeAccountNumber(a.accountNumber) === normalized,
    );
  }, [accounts, parsed]);

  const hasSameBankAccount = useMemo(
    () => Boolean(parsed && !isAlreadySavedAccount && accounts.some((a) => a.bankCode === parsed.bankCode)),
    [accounts, isAlreadySavedAccount, parsed],
  );

  const handleScan = useCallback((value: string) => {
    haptic();
    const trimmed = value.trim();
    if (isOwnShareUrl(trimmed)) {
      const { pathname, hash } = new URL(trimmed);
      resetScanState();
      setShowQR(false);
      navigate(`${pathname}${hash}`, { viewTransition: true });
      return;
    }
    setScanResult(value, false);
    setShowQR(false);
  }, [navigate, resetScanState, setScanResult]);

  const resetToScanner = useCallback(() => {
    resetScanState();
    setShowQR(false);
  }, [resetScanState]);

  const requestDismissResult = useHistoryDismissState({
    active: !effectiveScanning,
    onDismiss: resetToScanner,
  });

  const handleRescan = useCallback(() => {
    requestDismissResult();
  }, [requestDismissResult]);

  /* ---------- QR Data for QRDisplay ---------- */
  const qrString = useMemo(() => {
    if (!parsed) return null;
    return generateTWQR({
      bankCode: parsed.bankCode,
      accountNumber: parsed.accountNumber,
      amount: parsed.amount,
      note: parsed.note,
    });
  }, [parsed]);

  const bank = useMemo(
    () => (parsed ? bankByCode.get(parsed.bankCode) ?? null : null),
    [bankByCode, parsed],
  );

  const bankIconUrl = useMemo(
    () => (bank?.url ? resolveIconSrc(bank.url) : undefined),
    [bank],
  );

  /* ---------- Build all transfer app entries from configured transfer URLs ---------- */
  const configs = useUrlSchemeStore((s) => s.configs);
  const paymentApps = useMemo<PaymentAppEntry[]>(() => {
    if (!parsed || configs.length === 0) return [];

    const entries: PaymentAppEntry[] = [];

    for (const config of configs) {
      const configBank = bankByCode.get(config.bankCode);
      const isSameInstitution = config.bankCode === parsed.bankCode;
      const displayName = configBank ? stripCompanySuffix(configBank.name) : config.bankCode;
      const resolvedIcon = resolveIconSrc(configBank?.url);

      // sameInstitutionOnly: cross-institution → use fallback launch URL if available, otherwise skip
      if (config.sameInstitutionOnly && !isSameInstitution) {
        if (config.launchUrl) {
          entries.push({
            bankCode: config.bankCode,
            bankName: displayName,
            appUrl: config.launchUrl,
            bankIconUrl: resolvedIcon,
            isSameInstitution: false,
            launchOnly: true,
            autoCopyAccount: true,
          });
        }
        continue;
      }

      const url = buildBankUrl(config.urlTemplate, {
        bankCode: parsed.bankCode,
        account: parsed.accountNumber,
        paddedAccount: parsed.accountNumber.padStart(16, '0'),
        amount: parsed.amount,
        note: parsed.note,
      });
      const prefillsData = templatePrefillsTransferData(config.urlTemplate);

      entries.push({
        bankCode: config.bankCode,
        bankName: displayName,
        appUrl: url,
        bankIconUrl: resolvedIcon,
        isSameInstitution,
        launchOnly: !prefillsData,
        autoCopyAccount: !prefillsData,
      });
    }

    // Sort neutrally: matching recipient bank first (same-bank transfer), then by code
    return entries.sort((a, b) => {
      if (a.isSameInstitution !== b.isSameInstitution) return a.isSameInstitution ? -1 : 1;
      return a.bankCode.localeCompare(b.bankCode);
    });
  }, [configs, parsed, bankByCode]);

  /* ---------- Copy raw result ---------- */
  const handleCopyRaw = useCallback(async () => {
    if (!effectiveScanResult) return;
    try {
      await navigator.clipboard.writeText(effectiveScanResult);
      setCopied(true);
      haptic();
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not available
    }
  }, [effectiveScanResult]);

  /* ---------- Shared QRDisplay props ---------- */
  const qrDisplayProps = parsed && qrString ? {
    value: qrString,
    amount: parsed.amount,
    bankName: bank ? stripCompanySuffix(bank.name) : undefined,
    accountNumber: parsed.accountNumber,
    bankCode: parsed.bankCode,
    note: parsed.note,
    shareData: {
      bankCode: parsed.bankCode,
      accountNumber: parsed.accountNumber,
      amount: parsed.amount > 0 ? parsed.amount : undefined,
      note: parsed.note,
    },
    bankIconUrl,
    title: t.scan.transferTitle,
    onRescan: handleRescan,
  } : null;

  const pageHeaderTitle = parsed
    ? t.scan.transferTitle
    : isUnsupportedTwqr
      ? t.scan.unsupportedTwqrTitle
      : isMerchantQr
        ? t.scan.merchantTitle
        : isBackupQr
          ? t.scan.backupTitle
          : t.scan.rawResult;

  /* ---------- Layout ---------- */
  return (
    <div className="h-app-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 pb-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom))]">
      {!effectiveScanning && (
        <a
          href="#scan-main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-60 focus:px-3 focus:py-2 focus:rounded-lg focus:bg-zinc-100 dark:focus:bg-zinc-900 focus:text-zinc-900 dark:focus:text-white"
        >
          {t.common.skipToMain}
        </a>
      )}
      {/* Header — hidden while scanning to maximise camera real-estate */}
      {!effectiveScanning && (
        <header className="sticky top-0 z-20 shrink-0 bg-zinc-50/80 dark:bg-zinc-950/80 backdrop-blur-xl border-b border-zinc-200/50 dark:border-zinc-800/50 pt-safe animate-in fade-in duration-200">
          <div className="flex items-center justify-between py-4 pl-[max(1.5rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))]">
            <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              {pageHeaderTitle}
            </h1>
          </div>
        </header>
      )}

      {/* Scanner */}
      {effectiveScanning && <QRScanner onScan={handleScan} active={effectiveScanning} />}

      {/*
       * All non-scanning states share one <main id="scan-main"> so the
       * skip-to-main link always has a valid anchor target regardless of
       * which sub-state (raw result / ScanRedirectView / QRDisplay) is active.
       * QRDisplay uses fixed inset-0 so it is unaffected by this flex container.
       */}
      {!effectiveScanning && (
        <main id="scan-main" className="flex-1 flex flex-col min-h-0">
          {/* Non-TWQR scan result */}
          {!parsed && (
            <div className="flex-1 flex flex-col items-center justify-center gap-5 py-5 pl-[max(1.5rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))]">
              <div className="w-full max-w-sm bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-lg p-6">
                {isUnsupportedTwqr ? (
                  <div className="flex items-start gap-3 pb-4 mb-4 border-b border-zinc-100 dark:border-zinc-800">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/10 flex items-center justify-center shrink-0">
                      <Lock size={20} className="text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {t.scan.unsupportedTwqrTitle}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                        {t.scan.unsupportedTwqrHint}
                      </p>
                    </div>
                  </div>
                ) : isMerchantQr ? (
                  <div className="flex items-start gap-3 pb-4 mb-4 border-b border-zinc-100 dark:border-zinc-800">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/10 flex items-center justify-center shrink-0">
                      <Store size={20} className="text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {t.scan.merchantTitle}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                        {t.scan.merchantHint}
                      </p>
                    </div>
                  </div>
                ) : isBackupQr ? (
                  <div className="flex items-start gap-3 pb-4 mb-4 border-b border-zinc-100 dark:border-zinc-800">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: 'var(--ca-10)' }}
                    >
                      <Download size={20} style={{ color: 'var(--ca)' }} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {t.scan.backupTitle}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                        {t.scan.backupHint}
                      </p>
                    </div>
                  </div>
                ) : externalUrlHost ? (
                  <div className="flex items-start gap-3 pb-4 mb-4 border-b border-zinc-100 dark:border-zinc-800">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/10 flex items-center justify-center shrink-0">
                      <ShieldAlert size={20} className="text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 break-all">
                        {t.scan.externalLinkDomain(externalUrlHost)}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                        {t.scan.externalLinkSafety}
                      </p>
                    </div>
                  </div>
                ) : null}
                <p className="text-xs text-zinc-500 dark:text-zinc-400 uppercase tracking-wide font-medium mb-3">
                  {t.scan.rawResult}
                </p>
                <p className="text-zinc-900 dark:text-zinc-100 break-all font-mono text-sm leading-relaxed select-all max-h-36 overflow-y-auto">
                  {effectiveScanResult}
                </p>

                <div className="flex gap-3 mt-5">
                  {isBackupQr ? (
                    <button
                      type="button"
                      onClick={() => {
                        haptic();
                        resetScanState();
                        navigate('/settings/backup/import', {
                          viewTransition: true,
                          state: { initialText: trimmedResult, fallbackTo: '/scan' },
                        });
                      }}
                      className="flex-1 flex items-center justify-center gap-2 py-3 btn-accent rounded-xl font-semibold text-sm active:scale-98 action-transition shadow-xs"
                    >
                      <Download size={16} aria-hidden="true" />
                      {t.scan.goImportBackup}
                    </button>
                  ) : externalUrlHost ? (
                    <a
                      href={trimmedResult}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => haptic()}
                      className="flex-1 flex items-center justify-center gap-2 py-3 btn-accent rounded-xl font-semibold text-sm active:scale-98 action-transition shadow-xs"
                    >
                      <ExternalLink size={16} aria-hidden="true" />
                      {t.scan.openLink}
                    </a>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleCopyRaw}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 active:scale-98 action-transition"
                  >
                    {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                    {copied ? t.scan.copied : t.scan.copyRaw}
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  haptic();
                  handleRescan();
                }}
                className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors py-3 text-sm font-medium"
              >
                <ScanLine size={18} aria-hidden="true" />
                {t.scan.rescan}
              </button>
            </div>
          )}

          {/* Unified TWQR payment summary view */}
          {parsed && !showQR && (
            <ScanRedirectView
              parsed={parsed}
              bank={bank ?? null}
              bankIconUrl={bankIconUrl}
              paymentApps={paymentApps}
              isAlreadySavedAccount={isAlreadySavedAccount}
              hasSameBankAccount={hasSameBankAccount}
              onShowQR={() => setShowQR(true)}
              onRescan={handleRescan}
            />
          )}

          {/* QR overlay — X returns to payment summary view */}
          {parsed && showQR && qrDisplayProps && (
            <QRDisplay
              {...qrDisplayProps}
              onClose={() => setShowQR(false)}
            />
          )}
        </main>
      )}
    </div>
  );
};
