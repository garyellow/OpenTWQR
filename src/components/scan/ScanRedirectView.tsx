import { useState, useCallback, useEffect, useRef } from 'react';
import { ExternalLink, QrCode, Copy, Check, ScanLine, Banknote, StickyNote, Rocket, Eye, EyeOff, UserPlus, FileText } from 'lucide-react';
import { useLocaleStore } from '../../stores/useLocaleStore';
import { maskAccount, formatAccountDisplay, formatCurrency, stripCompanySuffix } from '../../utils/twqr';
import { formatBankCaption } from '../../utils/accountPresentation';
import { BankIcon } from '../accounts/BankIcon';
import { InfoTip } from '../ui/InfoTip';
import { haptic } from '../../utils/haptics';
import { isIntentUrl } from '../../utils/urlScheme';
import type { Bank } from '../../types';
import type { ParsedTWQR } from '../../utils/parseTwqr';

export interface PaymentAppEntry {
  bankCode: string;
  bankName: string;
  appUrl: string;
  bankIconUrl?: string;
  isSameInstitution: boolean;
  /** True when the link only opens the app / scanner without pre-filling transfer fields. */
  launchOnly?: boolean;
  /** Copy the recipient account number into the clipboard on tap before handing off. */
  autoCopyAccount?: boolean;
}

interface ScanRedirectViewProps {
  parsed: ParsedTWQR;
  /** The bank that matches the scanned QR code's institution. */
  bank: Bank | null;
  bankIconUrl?: string;
  /** All configured transfer apps with built URLs (may be empty). */
  paymentApps: PaymentAppEntry[];
  /** True when this exact bankCode + accountNumber is already saved in user's accounts. */
  isAlreadySavedAccount?: boolean;
  /** True when the user has at least one other saved account at the same institution. */
  hasSameBankAccount?: boolean;
  /** Navigate to Add Account pre-filled with the scanned bank & account. */
  onSaveAccount?: () => void;
  onShowQR: () => void;
  onRescan: () => void;
}

/**
 * Unified scan result page for parsed TWQR personal transfer codes.
 *
 * Shows a clean transfer summary card, concise account/fee indicator (tap ?
 * for full fee tiers), optional configured transfer apps (auto-copying the
 * account number for non-prefill apps), and direct Copy / Show QR / Save Account
 * / Rescan actions.
 */
export const ScanRedirectView = ({
  parsed,
  bank,
  bankIconUrl,
  paymentApps,
  isAlreadySavedAccount = false,
  hasSameBankAccount = false,
  onSaveAccount,
  onShowQR,
  onRescan,
}: ScanRedirectViewProps) => {
  const t = useLocaleStore((s) => s.t);
  const [copied, setCopied] = useState(false);
  const [copiedInfo, setCopiedInfo] = useState(false);
  const [launchToast, setLaunchToast] = useState<string | null>(null);
  const [accountRevealed, setAccountRevealed] = useState(true);
  const copyTimerRef = useRef<number | null>(null);
  const infoTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (infoTimerRef.current !== null) window.clearTimeout(infoTimerRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleCopyAccount = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(parsed.accountNumber);
      haptic();
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not available
    }
  }, [parsed.accountNumber]);

  const handleCopyTransferInfo = useCallback(async () => {
    const cleanBankName = bank ? stripCompanySuffix(bank.name) : undefined;
    const bankHeader = formatBankCaption(cleanBankName, parsed.bankCode) || parsed.bankCode;
    const lines = [
      bankHeader,
      `${t.share.textAccountLabel}${parsed.accountNumber}`,
      ...(parsed.amount > 0 ? [`${t.share.textAmountLabel}${formatCurrency(parsed.amount)}`] : []),
      ...(parsed.note ? [`${t.share.textNoteLabel}${parsed.note}`] : []),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      haptic();
      setCopiedInfo(true);
      if (infoTimerRef.current !== null) window.clearTimeout(infoTimerRef.current);
      infoTimerRef.current = window.setTimeout(() => setCopiedInfo(false), 2000);
    } catch {
      // Clipboard not available
    }
  }, [bank, parsed.accountNumber, parsed.amount, parsed.bankCode, parsed.note, t.share.textAccountLabel, t.share.textAmountLabel, t.share.textNoteLabel]);

  /**
   * Fire-and-forget clipboard copy inside an <a> click so we never block
   * or break the native user-gesture handoff on iOS Safari / Android Chrome.
   */
  const handleAppLaunch = useCallback((app: PaymentAppEntry) => {
    haptic();
    if (!app.autoCopyAccount) return;
    navigator.clipboard?.writeText(parsed.accountNumber).then(() => {
      setLaunchToast(t.scan.copiedAndOpening);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setLaunchToast(null), 2500);
    }).catch(() => { /* ignore */ });
  }, [parsed.accountNumber, t.scan.copiedAndOpening]);

  const hasPaymentApps = paymentApps.length > 0;
  const sameApps = paymentApps.filter((a) => a.isSameInstitution);
  const otherApps = paymentApps.filter((a) => !a.isSameInstitution);
  const displayBankName = bank ? stripCompanySuffix(bank.name) : `${t.scan.unknownBank} (${parsed.bankCode})`;
  const canSaveAccount = Boolean(onSaveAccount && !isAlreadySavedAccount);

  return (
    <div className="flex-1 flex flex-col animate-in fade-in duration-200 overflow-hidden relative">
      {/* Auto-copy launch toast */}
      {launchToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[calc(env(safe-area-inset-top)+4.5rem)] left-1/2 -translate-x-1/2 z-50 pointer-events-none animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <div className="flex items-center gap-1.5 bg-zinc-900/90 dark:bg-zinc-100/90 text-white dark:text-zinc-900 text-xs font-medium px-3.5 py-2 rounded-full shadow-lg whitespace-nowrap">
            <Check size={14} aria-hidden="true" />
            {launchToast}
          </div>
        </div>
      )}

      {/* Bank info card — centered when no transfer apps are configured */}
      <div className={hasPaymentApps ? 'shrink-0 px-5 pt-5' : 'flex-1 flex flex-col justify-center px-5 py-5'}>
        <div className="mx-auto w-full max-w-sm app-surface shadow-sm p-5 space-y-4">
          {/* Bank header */}
          <div className="flex items-center gap-3.5">
            <BankIcon
              iconUrl={bankIconUrl}
              bankCode={parsed.bankCode}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <p className="font-semibold text-zinc-900 dark:text-zinc-100 text-base truncate">
                  {displayBankName}
                </p>
                <span className="text-xs font-mono font-semibold text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded-md shrink-0">
                  {parsed.bankCode}
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <p className="text-sm text-zinc-600 dark:text-zinc-300 font-mono tracking-wide truncate">
                  {accountRevealed ? formatAccountDisplay(parsed.accountNumber) : maskAccount(parsed.accountNumber)}
                </p>
                <button
                  type="button"
                  onClick={() => setAccountRevealed((prev) => !prev)}
                  aria-label={accountRevealed ? t.qr.hideAccount : t.qr.revealAccount}
                  aria-pressed={accountRevealed}
                  className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-500 shrink-0"
                >
                  {accountRevealed ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
                </button>
              </div>
            </div>
          </div>

          {/* Amount & note */}
          <div className="space-y-2.5 pt-3 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center gap-2.5 text-sm">
              <Banknote
                size={16}
                className="text-zinc-400 dark:text-zinc-500 shrink-0"
                aria-hidden="true"
              />
              <span className="text-zinc-600 dark:text-zinc-300 font-medium">
                {t.scan.amount}
              </span>
              {parsed.amount > 0 ? (
                <span className="ml-auto text-base font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                  {formatCurrency(parsed.amount)}
                </span>
              ) : (
                <span className="ml-auto text-xs text-zinc-400 dark:text-zinc-500">
                  {t.scan.amountUnspecified}
                </span>
              )}
            </div>
            {parsed.note && (
              <div className="flex items-start gap-2.5 text-sm">
                <StickyNote
                  size={16}
                  className="text-zinc-400 dark:text-zinc-500 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span className="text-zinc-600 dark:text-zinc-300 font-medium shrink-0">
                  {t.scan.note}
                </span>
                <span className="ml-auto text-zinc-700 dark:text-zinc-200 text-right break-all">
                  {parsed.note}
                </span>
              </div>
            )}
            {parsed.amount > 50_000 && (
              <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 rounded-xl leading-relaxed">
                {t.scan.highAmountHint}
              </p>
            )}
          </div>

          {/* Contextual account / same-bank indicator + clickable fee info trigger */}
          <div className="flex items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
            {isAlreadySavedAccount ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 rounded-full">
                <Check size={12} aria-hidden="true" />
                {t.scan.savedAccountBadge}
              </span>
            ) : hasSameBankAccount ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                {t.scan.sameBankFreeBadge}
              </span>
            ) : (
              <span className="text-xs text-zinc-400 dark:text-zinc-500 truncate">
                {t.qr.safetyReminder}
              </span>
            )}
            <InfoTip variant="info" title={t.scan.feeInfoTitle} size={15} className="p-1.5 -mr-1 shrink-0">
              <div className="space-y-3 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                <div className="flex items-start gap-2.5">
                  <span className="inline-block w-2 h-2 rounded-full mt-2 shrink-0 bg-emerald-500" />
                  <p>{t.scan.feeInfoSameBank}</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="inline-block w-2 h-2 rounded-full mt-2 shrink-0" style={{ backgroundColor: 'var(--ca)' }} />
                  <p>{t.scan.feeInfoCrossBank}</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="inline-block w-2 h-2 rounded-full bg-zinc-300 dark:bg-zinc-600 mt-2 shrink-0" />
                  <p>{t.scan.feeInfoPromo}</p>
                </div>
              </div>
            </InfoTip>
          </div>
        </div>
      </div>

      {/* Transfer app selection — only rendered when user has configured apps */}
      {hasPaymentApps && (
        <div className="flex-1 flex flex-col min-h-0 pt-4 px-5">
          <div className="mx-auto w-full max-w-sm flex flex-col min-h-0 gap-2">
            <div className="shrink-0 flex items-center justify-between px-1">
              <h2 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 tracking-wider">
                {t.scan.selectPaymentApp}
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain min-h-0">
              <div className="flex flex-col gap-2 pb-3">
                {sameApps.map((app) => (
                  <a
                    key={app.bankCode}
                    href={app.appUrl}
                    {...(isIntentUrl(app.appUrl) ? { target: '_blank', rel: 'noreferrer' } : {})}
                    onClick={() => handleAppLaunch(app)}
                    className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl btn-accent active:scale-98 action-transition shadow-xs font-semibold text-base focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
                  >
                    <BankIcon iconUrl={app.bankIconUrl} bankCode={app.bankCode} size="sm" />
                    <span className="flex-1 min-w-0 truncate">{app.bankName}</span>
                    {app.launchOnly && (
                      <span className="text-[10px] opacity-80 font-normal shrink-0">{t.scan.autoCopyHint}</span>
                    )}
                    <ExternalLink size={16} className="shrink-0 opacity-75" aria-hidden="true" />
                  </a>
                ))}

                {otherApps.map((app) => (
                  <a
                    key={app.bankCode}
                    href={app.appUrl}
                    {...(isIntentUrl(app.appUrl) ? { target: '_blank', rel: 'noreferrer' } : {})}
                    onClick={() => handleAppLaunch(app)}
                    className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl font-semibold text-sm active:scale-98 action-transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 ${
                      app.launchOnly
                        ? 'text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-900/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-800'
                        : 'text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-zinc-200/50 dark:border-zinc-700/50'
                    }`}
                  >
                    <BankIcon iconUrl={app.bankIconUrl} bankCode={app.bankCode} size="sm" />
                    <span className="flex-1 min-w-0 truncate">{app.bankName}</span>
                    {app.launchOnly && (
                      <span className="text-[10px] font-normal shrink-0 text-zinc-400 dark:text-zinc-500">
                        {t.scan.autoCopyHint}
                      </span>
                    )}
                    {app.launchOnly
                      ? <Rocket size={14} className="shrink-0 opacity-70" aria-hidden="true" />
                      : <ExternalLink size={14} className="shrink-0 opacity-70" aria-hidden="true" />
                    }
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom actions — always visible */}
      <div className="shrink-0 px-5 pt-3 pb-5">
        <div className="mx-auto w-full max-w-sm flex flex-col gap-2.5">
          {hasPaymentApps ? (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className="flex items-center justify-center gap-1.5 py-3.5 px-2.5 rounded-xl font-semibold text-sm text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 active:scale-98 action-transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 min-w-0"
                >
                  {copied ? <Check size={16} className="shrink-0" aria-hidden="true" /> : <Copy size={16} className="shrink-0" aria-hidden="true" />}
                  <span className="truncate">{copied ? t.scan.copiedAccount : t.scan.copyAccount}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    haptic();
                    onShowQR();
                  }}
                  className="flex items-center justify-center gap-1.5 py-3.5 px-2.5 rounded-xl font-semibold text-sm text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 active:scale-98 action-transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 min-w-0"
                >
                  <QrCode size={16} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.scan.showQR}</span>
                </button>
              </div>
              {canSaveAccount && (
                <button
                  type="button"
                  onClick={onSaveAccount}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-medium text-sm text-zinc-600 dark:text-zinc-300 bg-white dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 active:scale-98 action-transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
                >
                  <UserPlus size={16} aria-hidden="true" />
                  {t.scan.saveAsAccount}
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCopyAccount}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-xl font-semibold text-base btn-accent active:scale-98 action-transition shadow-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
              >
                {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
                {copied ? t.scan.copiedAccount : t.scan.copyAccount}
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    haptic();
                    onShowQR();
                  }}
                  className="flex items-center justify-center gap-1.5 py-3.5 px-2.5 rounded-xl font-semibold text-sm text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 active:scale-98 action-transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 min-w-0"
                >
                  <QrCode size={16} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.scan.showQR}</span>
                </button>
                {canSaveAccount ? (
                  <button
                    type="button"
                    onClick={onSaveAccount}
                    className="flex items-center justify-center gap-1.5 py-3.5 px-2.5 rounded-xl font-semibold text-sm text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 active:scale-98 action-transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 min-w-0"
                  >
                    <UserPlus size={16} className="shrink-0" aria-hidden="true" />
                    <span className="truncate">{t.scan.saveAsAccount}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCopyTransferInfo}
                    className="flex items-center justify-center gap-1.5 py-3.5 px-2.5 rounded-xl font-semibold text-sm text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 active:scale-98 action-transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 min-w-0"
                  >
                    {copiedInfo ? <Check size={16} className="shrink-0" aria-hidden="true" /> : <FileText size={16} className="shrink-0" aria-hidden="true" />}
                    <span className="truncate">{copiedInfo ? t.scan.copiedTransferInfo : t.scan.copyTransferInfo}</span>
                  </button>
                )}
              </div>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              haptic();
              onRescan();
            }}
            className="w-full flex items-center justify-center gap-2 text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors py-2 text-sm font-medium rounded-lg focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
          >
            <ScanLine size={16} aria-hidden="true" />
            {t.scan.rescan}
          </button>
        </div>
      </div>
    </div>
  );
};
