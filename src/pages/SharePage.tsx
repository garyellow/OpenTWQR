import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Navigate } from 'react-router';
import { parseTWQR, isTWQR } from '../utils/parseTwqr';
import { isOwnShareUrl } from '../utils/share';
import { decodeQrFromImageBlob } from '../utils/qrDecode';
import { useBanksStore } from '../stores/useBanksStore';
import { useLocaleStore } from '../stores/useLocaleStore';
import { BankIcon } from '../components/accounts/BankIcon';
import { resolveIconSrc } from '../utils/favicon';
import { formatAccountDisplay, formatCurrency, stripCompanySuffix } from '../utils/twqr';
import { haptic } from '../utils/haptics';
import { UserPlus, CreditCard, Banknote, StickyNote, ImageOff } from 'lucide-react';

const SHARE_CACHE_NAME = 'opentwqr-share-target';

type SharedContent =
  | { type: 'otwqr'; text: string }
  | { type: 'twqr'; text: string }
  | { type: 'shareurl'; text: string }
  | { type: 'raw'; text: string }
  | { type: 'unknown' };

function classifySharedCandidates(candidates: string[], allowRawFallback: boolean): SharedContent {
  let shareUrlCandidate = '';

  for (const candidate of candidates) {
    const trimmed = candidate.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('OTWQR')) {
      return { type: 'otwqr', text: trimmed };
    }
    if (isTWQR(trimmed)) {
      return { type: 'twqr', text: trimmed };
    }
    if (!shareUrlCandidate && isOwnShareUrl(trimmed)) {
      shareUrlCandidate = trimmed;
    }
  }

  if (shareUrlCandidate) {
    return { type: 'shareurl', text: shareUrlCandidate };
  }

  if (allowRawFallback) {
    const first = candidates.map((c) => c.trim()).find(Boolean);
    if (first) return { type: 'raw', text: first };
  }

  return { type: 'unknown' };
}

/**
 * Web Share Target & File Handling landing page — `/share`.
 * Handles:
 *  - Web Share Target Level 2 (`?imageKey=...` via Service Worker, or `?text=...&url=...`)
 *  - PWA File Handling API (`window.launchQueue` when opening a QR image with OpenTWQR)
 *
 * Routes content by type:
 *  - QR image                 → decode offline, then classify below
 *  - OTWQR backup string      → Import task page
 *  - Standard personal TWQR   → disambiguation (save account vs. transfer)
 *  - Encrypted / other TWQR   → ScanPage honest explanation view
 *  - OpenTWQR share URL       → redirect to /s/:data#fragment (SharedPage)
 *  - Other decoded QR payload → ScanPage smart handler (merchant QR / link)
 *  - Otherwise                → redirect home
 */
export const SharePage = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const t = useLocaleStore((s) => s.t);
  const banks = useBanksStore((s) => s.banks);

  const imageKey = params.get('imageKey');
  const hasTextParams = Boolean(params.get('text') || params.get('url') || params.get('title'));
  const hasLaunchQueue = typeof window !== 'undefined' && Boolean(window.launchQueue);

  const [imageState, setImageState] = useState<'idle' | 'loading' | 'decoded' | 'no-qr' | 'no-launch'>(() => {
    if (imageKey) return 'loading';
    if (!hasTextParams && hasLaunchQueue) return 'loading';
    return 'idle';
  });
  const [decodedFromImage, setDecodedFromImage] = useState('');

  useEffect(() => {
    let cancelled = false;

    if (imageKey) {
      (async () => {
        try {
          const cache = await caches.open(SHARE_CACHE_NAME);
          const match = await cache.match(imageKey);
          await cache.delete(imageKey);

          if (!match) {
            if (!cancelled) setImageState('no-qr');
            return;
          }

          const blob = await match.blob();
          const decoded = await decodeQrFromImageBlob(blob);
          if (cancelled) return;

          if (decoded) {
            setDecodedFromImage(decoded);
            setImageState('decoded');
          } else {
            setImageState('no-qr');
          }
        } catch {
          if (!cancelled) setImageState('no-qr');
        }
      })();

      return () => {
        cancelled = true;
      };
    }

    // Handle files launched via PWA File Handling API (`window.launchQueue`)
    if (!hasTextParams && window.launchQueue) {
      let receivedLaunch = false;
      const fallbackTimer = window.setTimeout(() => {
        if (!cancelled && !receivedLaunch) {
          setImageState('no-launch');
        }
      }, 300);

      window.launchQueue.setConsumer(async (launchParams) => {
        receivedLaunch = true;
        window.clearTimeout(fallbackTimer);

        const handle = launchParams.files?.[0];
        if (!handle) {
          if (!cancelled) setImageState('no-launch');
          return;
        }

        try {
          const file = await handle.getFile();
          const decoded = await decodeQrFromImageBlob(file);
          if (cancelled) return;

          if (decoded) {
            setDecodedFromImage(decoded);
            setImageState('decoded');
          } else {
            setImageState('no-qr');
          }
        } catch {
          if (!cancelled) setImageState('no-qr');
        }
      });

      return () => {
        cancelled = true;
        window.clearTimeout(fallbackTimer);
      };
    }
  }, [imageKey, hasTextParams]);

  const isImageFlow = Boolean(imageKey) || (!hasTextParams && imageState !== 'idle');

  if (imageState === 'no-launch') return <Navigate to="/" replace />;

  /* Decoding shared or launched image */
  if (isImageFlow && imageState === 'loading') {
    return (
      <div
        className="min-h-app-screen flex flex-col items-center justify-center p-8 gap-4 bg-zinc-50 dark:bg-zinc-950"
        role="status"
      >
        <div className="w-8 h-8 border-2 border-zinc-300 dark:border-zinc-600 border-t-zinc-900 dark:border-t-zinc-100 rounded-full animate-spin" />
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t.shareTarget.decodingImage}</p>
      </div>
    );
  }

  /* Shared or launched image had no readable QR Code */
  if (isImageFlow && imageState === 'no-qr') {
    return (
      <div className="min-h-app-screen flex flex-col items-center justify-center p-8 gap-6 bg-zinc-50 dark:bg-zinc-950 text-center">
        <div className="w-20 h-20 rounded-2xl flex items-center justify-center bg-white dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800 shadow-xs">
          <ImageOff size={36} className="text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
        </div>
        <div className="space-y-2 max-w-xs">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            {t.shareTarget.noQrInImageTitle}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
            {t.shareTarget.noQrInImageDesc}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/', { replace: true, viewTransition: true })}
          className="w-full max-w-xs py-3.5 btn-accent font-semibold rounded-xl active:scale-98 action-transition shadow-xs"
        >
          {t.common.goHome}
        </button>
      </div>
    );
  }

  const candidates = isImageFlow
    ? [decodedFromImage]
    : ([params.get('text'), params.get('url'), params.get('title')].filter(Boolean) as string[]);

  const content = classifySharedCandidates(candidates, isImageFlow);

  if (content.type === 'unknown') return <Navigate to="/" replace />;

  if (content.type === 'shareurl') {
    const { pathname, hash } = new URL(content.text);
    return <Navigate to={`${pathname}${hash}`} replace />;
  }

  if (content.type === 'otwqr') {
    return <Navigate to="/import" replace state={{ initialText: content.text }} />;
  }

  if (content.type === 'raw') {
    return <Navigate to="/scan" replace state={{ preloadedResult: content.text }} />;
  }

  const parsed = parseTWQR(content.text);
  // Encrypted or non-personal TWQR: route to ScanPage for honest explanation instead of silent redirect
  if (!parsed) {
    return <Navigate to="/scan" replace state={{ preloadedResult: content.text }} />;
  }

  const bank = banks.find((b) => b.code === parsed.bankCode);
  const bankIconUrl = bank?.url ? resolveIconSrc(bank.url) : undefined;
  // A TWQR carrying an amount or note is almost always a payment request rather than a static own-account QR.
  const preferPayAction = parsed.amount > 0 || Boolean(parsed.note);

  const handleAddAccount = () => {
    haptic();
    navigate('/accounts/new', {
      replace: true,
      viewTransition: true,
      state: {
        prefill: { bankCode: parsed.bankCode, accountNumber: parsed.accountNumber },
        fallbackTo: '/',
      },
    });
  };

  const handlePay = () => {
    haptic();
    navigate('/scan', {
      replace: true,
      state: { preloadedResult: content.text },
    });
  };

  const primaryBtnClass =
    'w-full flex items-center gap-4 px-5 py-4 rounded-xl btn-accent active:scale-98 action-transition shadow-xs font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950';
  const secondaryBtnClass =
    'w-full flex items-center gap-4 px-5 py-4 rounded-xl font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 active:scale-98 action-transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100';

  const payButton = (
    <button
      key="pay"
      type="button"
      onClick={handlePay}
      className={preferPayAction ? primaryBtnClass : secondaryBtnClass}
    >
      <CreditCard size={20} className="shrink-0" aria-hidden="true" />
      <div className="text-left">
        <div className="text-base">{t.shareTarget.pay}</div>
        <div className={`text-xs font-normal ${preferPayAction ? 'opacity-75' : 'text-zinc-500 dark:text-zinc-400'}`}>
          {t.shareTarget.payDesc}
        </div>
      </div>
    </button>
  );

  const addAccountButton = (
    <button
      key="add"
      type="button"
      onClick={handleAddAccount}
      className={preferPayAction ? secondaryBtnClass : primaryBtnClass}
    >
      <UserPlus size={20} className="shrink-0" aria-hidden="true" />
      <div className="text-left">
        <div className="text-base">{t.shareTarget.addAccount}</div>
        <div className={`text-xs font-normal ${preferPayAction ? 'text-zinc-500 dark:text-zinc-400' : 'opacity-75'}`}>
          {t.shareTarget.addAccountDesc}
        </div>
      </div>
    </button>
  );

  return (
    <div className="min-h-app-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 px-safe pb-safe p-5">
      <div className="w-full max-w-sm space-y-4">
        {/* Bank info preview */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-lg p-6">
          <div className="flex items-center gap-3.5 mb-4">
            <BankIcon iconUrl={bankIconUrl} bankCode={parsed.bankCode} size="md" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <p className="font-semibold text-zinc-900 dark:text-zinc-100 text-base truncate">
                  {bank ? stripCompanySuffix(bank.name) : `${t.scan.unknownBank} (${parsed.bankCode})`}
                </p>
                <span className="text-xs font-mono font-semibold text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded-md shrink-0">
                  {parsed.bankCode}
                </span>
              </div>
              <p className="text-sm text-zinc-600 dark:text-zinc-300 font-mono tracking-wide mt-1">
                {formatAccountDisplay(parsed.accountNumber)}
              </p>
            </div>
          </div>

          {/* Amount & note if present */}
          {(parsed.amount > 0 || parsed.note) && (
            <div className="space-y-2 pt-1 border-t border-zinc-100 dark:border-zinc-800 mt-4">
              {parsed.amount > 0 && (
                <div className="flex items-center gap-2.5 text-sm pt-3">
                  <Banknote size={15} className="text-zinc-400 dark:text-zinc-500 shrink-0" aria-hidden="true" />
                  <span className="text-zinc-600 dark:text-zinc-300 font-medium">{t.scan.amount}</span>
                  <span className="ml-auto font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                    {formatCurrency(parsed.amount)}
                  </span>
                </div>
              )}
              {parsed.note && (
                <div className="flex items-start gap-2.5 text-sm">
                  <StickyNote size={15} className="text-zinc-400 dark:text-zinc-500 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="text-zinc-600 dark:text-zinc-300 font-medium shrink-0">{t.scan.note}</span>
                  <span className="ml-auto text-zinc-700 dark:text-zinc-200 text-right break-all">{parsed.note}</span>
                </div>
              )}
            </div>
          )}

          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-4">{t.shareTarget.prompt}</p>
        </div>

        {preferPayAction ? (
          <>
            {payButton}
            {addAccountButton}
          </>
        ) : (
          <>
            {addAccountButton}
            {payButton}
          </>
        )}
      </div>
    </div>
  );
};
