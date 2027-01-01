import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { idbStorage } from './idbStorage';

export interface BankUrlConfig {
  /** 3-digit institution code (e.g. '808'). */
  bankCode: string;
  /** Primary transfer URL template with placeholders like {account}, {amount}, etc. */
  urlTemplate: string;
  /** When true, only use the transfer URL for same-institution QR codes. */
  sameInstitutionOnly?: boolean;
  /** Optional fallback URL that only opens the app for cross-institution scans. */
  launchUrl?: string;
}

interface UrlSchemeState {
  configs: BankUrlConfig[];
  addConfig: (config: BankUrlConfig) => void;
  removeConfig: (bankCode: string) => void;
}

export const useUrlSchemeStore = create<UrlSchemeState>()(
  persist(
    (set) => ({
      configs: [],
      addConfig: (config) =>
        set((state) => ({
          // Upsert: replace existing config for same bank, or append
          configs: [
            ...state.configs.filter((c) => c.bankCode !== config.bankCode),
            config,
          ],
        })),
      removeConfig: (bankCode) =>
        set((state) => ({
          configs: state.configs.filter((c) => c.bankCode !== bankCode),
        })),
    }),
    {
      name: 'opentwqr-url-schemes',
      version: 3,
      storage: createJSONStorage(() => idbStorage),
      migrate: (persisted) => {
        // v2 → v3: new optional fields (sameInstitutionOnly, launchUrl) default to undefined
        return persisted as UrlSchemeState;
      },
    },
  ),
);
