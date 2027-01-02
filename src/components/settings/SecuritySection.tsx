import { useState, useCallback, useEffect, useRef } from 'react';
import { ShieldCheck, ShieldOff, EyeOff } from 'lucide-react';
import { useAuthStore, LOCK_TIMEOUT_OPTIONS } from '../../stores/useAuthStore';
import { useLocaleStore } from '../../stores/useLocaleStore';
import { isWebAuthnSupported, registerCredential } from '../../utils/authLock';
import { haptic } from '../../utils/haptics';
import { ToggleSwitch } from '../ui/ToggleSwitch';

/**
 * "Privacy & Security" settings section — biometric app lock + background auto-blur.
 */
export const SecuritySection = () => {
  const t = useLocaleStore((s) => s.t);

  const authEnabled = useAuthStore((s) => s.isEnabled);
  const lockTimeout = useAuthStore((s) => s.lockTimeout);
  const enableAuth = useAuthStore((s) => s.enable);
  const disableAuth = useAuthStore((s) => s.disable);
  const setLockTimeout = useAuthStore((s) => s.setLockTimeout);
  const privacyBlurEnabled = useAuthStore((s) => s.privacyBlurEnabled);
  const setPrivacyBlurEnabled = useAuthStore((s) => s.setPrivacyBlurEnabled);

  const [webAuthnAvailable, setWebAuthnAvailable] = useState<boolean | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [lockToastVisible, setLockToastVisible] = useState(false);
  const lockToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (lockToastTimerRef.current !== null) clearTimeout(lockToastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    isWebAuthnSupported().then(setWebAuthnAvailable);
  }, []);

  const handleToggleLock = useCallback(async () => {
    if (authBusy) return;
    if (authEnabled) {
      disableAuth();
      return;
    }
    setAuthBusy(true);
    const credentialId = await registerCredential();
    if (credentialId) enableAuth(credentialId);
    setAuthBusy(false);
  }, [authEnabled, authBusy, enableAuth, disableAuth]);

  const showLockUnsupportedToast = useCallback(() => {
    if (lockToastTimerRef.current !== null) clearTimeout(lockToastTimerRef.current);
    setLockToastVisible(true);
    lockToastTimerRef.current = setTimeout(() => setLockToastVisible(false), 2500);
  }, []);

  const showAppLock = webAuthnAvailable !== null;
  const appLockSupported = webAuthnAvailable === true;

  return (
    <div>
      <h2 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider px-1 mb-3">
        {t.personalization.securityTitle}
      </h2>
      <div className="app-surface overflow-hidden shadow-xs divide-y divide-zinc-100 dark:divide-zinc-800/50">
        {showAppLock && (
          <div>
            {appLockSupported ? (
              <button
                type="button"
                role="switch"
                aria-checked={authEnabled}
                onClick={handleToggleLock}
                disabled={authBusy}
                className="w-full flex items-center justify-between p-4 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50 disabled:opacity-50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-green-50 dark:bg-green-500/10 flex items-center justify-center">
                    <ShieldCheck size={18} className="text-green-600 dark:text-green-400" aria-hidden="true" />
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-zinc-900 dark:text-zinc-100 text-sm">
                      {t.personalization.appLockTitle}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {t.personalization.appLockDesc}
                    </p>
                  </div>
                </div>
                <ToggleSwitch checked={authEnabled} />
              </button>
            ) : (
              <button
                type="button"
                aria-disabled="true"
                onClick={showLockUnsupportedToast}
                className="w-full flex items-center justify-between p-4 opacity-40 cursor-not-allowed focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                    <ShieldOff size={18} className="text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-zinc-900 dark:text-zinc-100 text-sm">
                      {t.personalization.appLockTitle}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {t.personalization.appLockUnavailableDesc}
                    </p>
                  </div>
                </div>
                <ToggleSwitch checked={false} disabled />
              </button>
            )}

            {appLockSupported && authEnabled && (
              <div className="px-4 pb-4">
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">
                  {t.personalization.lockTimeoutTitle}
                </p>
                <div
                  className="flex flex-wrap gap-2"
                  role="radiogroup"
                  aria-label={t.personalization.lockTimeoutLabel}
                >
                  {LOCK_TIMEOUT_OPTIONS.map(({ value }) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={lockTimeout === value}
                      onClick={() => setLockTimeout(value)}
                      className={`py-2 px-3 rounded-xl text-sm font-medium action-transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950 ${
                        lockTimeout === value
                          ? 'chip-accent shadow-xs'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                      }`}
                    >
                      {t.personalization.lockTimeoutOptions[value] ?? String(value)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          role="switch"
          aria-checked={privacyBlurEnabled}
          onClick={() => {
            haptic();
            setPrivacyBlurEnabled(!privacyBlurEnabled);
          }}
          className="w-full flex items-center justify-between p-4 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center">
              <EyeOff size={18} className="text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            </div>
            <div className="text-left">
              <p className="font-medium text-zinc-900 dark:text-zinc-100 text-sm">
                {t.personalization.privacyBlurTitle}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {t.personalization.privacyBlurDesc}
              </p>
            </div>
          </div>
          <ToggleSwitch checked={privacyBlurEnabled} />
        </button>
      </div>

      {lockToastVisible && (
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="fixed top-[calc(env(safe-area-inset-top)+1rem)] left-1/2 -translate-x-1/2 z-50 pointer-events-none animate-in slide-in-from-top-4 fade-in duration-300"
        >
          <div className="bg-zinc-900/90 dark:bg-zinc-100/90 text-white dark:text-zinc-900 text-sm font-medium px-4 py-2.5 rounded-full shadow-lg whitespace-nowrap">
            {t.personalization.appLockUnsupported}
          </div>
        </div>
      )}
    </div>
  );
};
