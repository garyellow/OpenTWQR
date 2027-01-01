import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { idbStorage } from './idbStorage';
import { del, get, set } from 'idb-keyval';

/** IndexedDB key for the last-active heartbeat timestamp. */
const LAST_ACTIVE_KEY = 'opentwqr-last-active-ts';

interface AuthState {
  /** Whether app lock is enabled by the user (persisted). */
  isEnabled: boolean;
  /** Base64-encoded WebAuthn credential ID (persisted). */
  credentialId: string | null;
  /** Auto-lock timeout in milliseconds when app goes to background (persisted). */
  lockTimeout: number;
  /** Whether to show a blur overlay when the app goes to the background (persisted). */
  privacyBlurEnabled: boolean;
  /** Whether the store has been rehydrated from IndexedDB. */
  isHydrated: boolean;
  /** Whether the current session is unlocked (transient, not persisted). */
  isUnlocked: boolean;

  enable: (credentialId: string) => void;
  disable: () => void;
  unlock: () => void;
  lock: () => void;
  setLockTimeout: (ms: number) => void;
  setPrivacyBlurEnabled: (enabled: boolean) => void;
}

/** Available lock timeout presets (milliseconds). */
export const LOCK_TIMEOUT_OPTIONS = [
  { value: 0 },
  { value: 30_000 },
  { value: 180_000 },
  { value: 600_000 },
  { value: 3_600_000 },
] as const;

/** Write the current timestamp to IndexedDB. Fire-and-forget. */
export const writeLastActiveTimestamp = (): void => {
  set(LAST_ACTIVE_KEY, Date.now()).catch(() => {});
};

/** Remove the persisted last-active timestamp from IndexedDB. */
export const clearLastActiveTimestamp = async (): Promise<void> => {
  try {
    await del(LAST_ACTIVE_KEY);
  } catch {
    /* noop */
  }
};

/**
 * Read the last-active timestamp from IndexedDB.
 * Returns `null` when no value has been stored yet.
 */
export const readLastActiveTimestamp = async (): Promise<number | null> => {
  try {
    const ts = await get<number>(LAST_ACTIVE_KEY);
    return ts ?? null;
  } catch {
    return null;
  }
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isEnabled: false,
      credentialId: null,
      lockTimeout: 30_000,
      privacyBlurEnabled: false,
      isHydrated: false,
      isUnlocked: false,

      enable: (credentialId) => set({ isEnabled: true, credentialId, isUnlocked: true }),
      disable: () => set({ isEnabled: false, credentialId: null, isUnlocked: true }),
      unlock: () => set({ isUnlocked: true }),
      lock: () => set({ isUnlocked: false }),
      setLockTimeout: (ms) => set({ lockTimeout: ms }),
      setPrivacyBlurEnabled: (enabled) => set({ privacyBlurEnabled: enabled }),
    }),
    {
      name: 'opentwqr-auth',
      version: 3,
      storage: createJSONStorage(() => idbStorage),
      partialize: (state) => ({
        isEnabled: state.isEnabled,
        credentialId: state.credentialId,
        lockTimeout: state.lockTimeout,
        privacyBlurEnabled: state.privacyBlurEnabled,
      }),
      migrate: (persisted) => {
        const state = persisted as Partial<AuthState>;
        // If migrating from older versions, ensure lockTimeout is one of the
        // current valid presets. If not, reset to the new default (30s).
        const validValues = LOCK_TIMEOUT_OPTIONS.map((o) => o.value as number);
        if (state.lockTimeout !== undefined && !validValues.includes(state.lockTimeout)) {
          state.lockTimeout = 30_000;
        }
        return state;
      },
      onRehydrateStorage: () => () => {
        useAuthStore.setState({ isHydrated: true });
      },
    },
  ),
);
