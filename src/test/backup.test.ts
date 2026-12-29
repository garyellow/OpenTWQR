import { describe, expect, it } from 'vitest';
import { exportBackup, importBackup, isPasswordProtected } from '../utils/backup';

const sampleAccount = {
  id: 'acc-1',
  bankCode: '822',
  accountNumber: '123456789012',
  label: 'Main',
};

describe('backup encryption & validation', () => {
  it('returns empty error when no categories are provided', async () => {
    const res = await exportBackup({}, '');
    expect(res).toEqual({ ok: false, error: 'empty' });
  });

  it('round-trips unprotected backups across all categories', async () => {
    const exported = await exportBackup(
      {
        accounts: [sampleAccount],
        style: {
          accentHue: 216,
          accentEnabled: true,
          qr: {
            logoType: 'opentwqr',
            showAccount: true,
            showBankName: true,
            customName: 'Gary',
            dotStyle: 'rounded',
            eyeStyle: 'rounded',
          },
        },
        preferences: {
          mode: 'dark',
          locale: 'en-US',
        },
        paymentLinks: [
          {
            bankCode: '822',
            urlTemplate: 'myapp://pay?acc={account}&amt={amount}',
            sameInstitutionOnly: true,
            launchUrl: 'myapp://open',
          },
        ],
      },
      '',
    );

    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    expect(isPasswordProtected(exported.data)).toBe(false);

    const imported = await importBackup(exported.data);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;

    expect(imported.accounts).toEqual([sampleAccount]);
    expect(imported.style?.accentHue).toBe(216);
    expect(imported.style?.qr?.customName).toBe('Gary');
    expect(imported.preferences).toEqual({ mode: 'dark', locale: 'en-US' });
    expect(imported.paymentLinks).toEqual([
      {
        bankCode: '822',
        urlTemplate: 'myapp://pay?acc={account}&amt={amount}',
        sameInstitutionOnly: true,
        launchUrl: 'myapp://open',
      },
    ]);
  });

  it('round-trips password-protected backups and rejects wrong passwords', async () => {
    const passphrase = crypto.randomUUID();
    const wrongPassphrase = crypto.randomUUID();

    const exported = await exportBackup({ accounts: [sampleAccount] }, passphrase);
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    expect(isPasswordProtected(exported.data)).toBe(true);
    expect(await importBackup(exported.data)).toEqual({ ok: false, error: 'need-password' });
    expect(await importBackup(exported.data, wrongPassphrase)).toEqual({ ok: false, error: 'wrong-password' });

    const imported = await importBackup(exported.data, passphrase);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.accounts).toEqual([sampleAccount]);
    }
  });

  it('sanitises dangerous schemes in both urlTemplate and launchUrl and out-of-range accentHue', async () => {
    const exported = await exportBackup(
      {
        style: { accentHue: 999, accentEnabled: true },
        paymentLinks: [
          {
            bankCode: '004',
            urlTemplate: 'javascript:alert(1)',
          },
          {
            bankCode: '822',
            urlTemplate: 'myapp://transfer?acc={account}',
            launchUrl: 'javascript:alert(2)',
          },
        ],
      },
      '',
    );

    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    const imported = await importBackup(exported.data);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;

    expect(imported.style?.accentHue).toBeUndefined();
    expect(imported.style?.accentEnabled).toBe(true);
    expect(imported.paymentLinks).toEqual([
      {
        bankCode: '822',
        urlTemplate: 'myapp://transfer?acc={account}',
      },
    ]);
  });

  it('rejects malformed backup strings', async () => {
    const malformed = 'not-a-backup';
    expect(isPasswordProtected(malformed)).toBeNull();
    expect(await importBackup(malformed)).toEqual({ ok: false, error: 'invalid' });
    expect(await importBackup('OTWQR1-!!!')).toEqual({ ok: false, error: 'invalid' });
  });
});
