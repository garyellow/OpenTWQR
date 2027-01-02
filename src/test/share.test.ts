import { describe, expect, it, vi, afterEach } from 'vitest';
import { buildShareUrl, isOwnShareUrl, parseShareUrl } from '../utils/share';

function splitShareUrl(url: string) {
  const parsed = new URL(url);
  const pathData = parsed.pathname.replace(/^\/s\//, '');
  const fragment = parsed.hash.replace(/^#/, '');
  return { pathData, fragment };
}

describe('share link encryption & parsing', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('round-trips an unprotected share link', async () => {
    const url = await buildShareUrl(
      { bankCode: '700', accountNumber: '00100123456789', amount: 500, note: 'Lunch' },
      { expiry: 0, password: '' },
    );

    const { pathData, fragment } = splitShareUrl(url);
    const result = await parseShareUrl(pathData, fragment);

    expect(result).toEqual({
      status: 'ok',
      data: {
        bankCode: '700',
        accountNumber: '00100123456789',
        amount: 500,
        note: 'Lunch',
      },
    });
  });

  it('round-trips a password-protected share link and rejects wrong passwords', async () => {
    const passphrase = crypto.randomUUID();
    const wrongPassphrase = crypto.randomUUID();

    const url = await buildShareUrl(
      { bankCode: '013', accountNumber: '1234567890' },
      { expiry: 0, password: passphrase },
    );

    const { pathData, fragment } = splitShareUrl(url);

    expect(await parseShareUrl(pathData, fragment)).toEqual({ status: 'need-password' });
    expect(await parseShareUrl(pathData, fragment, wrongPassphrase)).toEqual({ status: 'wrong-password' });

    const ok = await parseShareUrl(pathData, fragment, passphrase);
    expect(ok).toEqual({
      status: 'ok',
      data: {
        bankCode: '013',
        accountNumber: '1234567890',
        amount: undefined,
        note: undefined,
      },
    });
  });

  it('marks expired share links as expired', async () => {
    const startMs = 1_700_000_000_000;
    vi.spyOn(Date, 'now').mockReturnValue(startMs);

    const url = await buildShareUrl(
      { bankCode: '822', accountNumber: '9876543210' },
      { expiry: 600, password: '' },
    );

    vi.spyOn(Date, 'now').mockReturnValue(startMs + 601_000);

    const { pathData, fragment } = splitShareUrl(url);
    expect(await parseShareUrl(pathData, fragment)).toEqual({ status: 'expired' });
  });

  it('returns invalid for tampered or empty inputs', async () => {
    expect(await parseShareUrl('', '')).toEqual({ status: 'invalid' });
    expect(await parseShareUrl('bad', 'data')).toEqual({ status: 'invalid' });
  });

  it('recognizes own encrypted share URLs and rejects unrelated URLs', async () => {
    const url = await buildShareUrl(
      { bankCode: '700', accountNumber: '00100123456789' },
      { expiry: 0, password: '' },
    );
    expect(isOwnShareUrl(url)).toBe(true);
    expect(isOwnShareUrl('https://evil.example/s/abc#def')).toBe(false);
    expect(isOwnShareUrl(`${window.location.origin}/accounts`)).toBe(false);
  });
});
