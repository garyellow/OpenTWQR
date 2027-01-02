import { useMemo } from 'react';
import { ChevronRight, Download, Upload } from 'lucide-react';
import { Link } from 'react-router';
import { InfoTip } from '../ui/InfoTip';
import { useLocaleStore } from '../../stores/useLocaleStore';

const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as unknown as { standalone?: boolean }).standalone === true;

/**
 * Import/Export section for the Settings page.
 * Uses the unified category-based backup system — the user
 * chooses what to include (accounts, settings, or both) in the dialog itself.
 */
export const BackupSection = () => {
  const t = useLocaleStore((s) => s.t);

  /** Show the iOS-specific warning only on iOS Safari, not in standalone mode. */
  const showIOSWarning = useMemo(() => isIOS() && !isStandalone(), []);

  return (
    <div>
      {/* Section header — info icon opens storage notice modal */}
      <div className="flex items-center gap-2 px-1 mb-3">
        <h2 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
          {t.backup.sectionTitle}
        </h2>
        <InfoTip variant="info" title={t.backup.storageWarningTitle} size={13}>
          <div className="space-y-2.5 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            <p>{t.backup.storageWarning}</p>
            {showIOSWarning && (
              <p className="text-amber-600 dark:text-amber-400">{t.backup.storageWarningIOS}</p>
            )}
          </div>
        </InfoTip>
      </div>

      <div className="app-surface overflow-hidden shadow-xs divide-y divide-zinc-100 dark:divide-zinc-800/50">
        <Link
          to="/settings/backup/export"
          state={{ fallbackTo: '/settings' }}
          viewTransition
          className="w-full flex items-center gap-3 p-4 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
        >
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center shrink-0">
            <Upload size={18} className="text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          </div>
          <div className="text-left flex-1 min-w-0">
            <p className="font-medium text-zinc-900 dark:text-zinc-100 text-sm">{t.backup.exportTitle}</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              {t.backup.exportDesc}
            </p>
          </div>
          <ChevronRight size={16} className="text-zinc-400 dark:text-zinc-500 shrink-0" aria-hidden="true" />
        </Link>

        <Link
          to="/settings/backup/import"
          state={{ fallbackTo: '/settings' }}
          viewTransition
          className="w-full flex items-center gap-3 p-4 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
        >
          <div className="w-9 h-9 rounded-xl bg-cyan-50 dark:bg-cyan-500/10 flex items-center justify-center shrink-0">
            <Download size={18} className="text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
          </div>
          <div className="text-left flex-1 min-w-0">
            <p className="font-medium text-zinc-900 dark:text-zinc-100 text-sm">{t.backup.importTitle}</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              {t.backup.importDesc}
            </p>
          </div>
          <ChevronRight size={16} className="text-zinc-400 dark:text-zinc-500 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
};
