/**
 * Parse a scanned TWQR string into structured data.
 *
 * TWQR format:
 * TWQRP://xn--gmqw5ax42ad01c/158/02/V1?D5=bankCode&D6=paddedAccount&D1=amountCents&D10=currency&D9=note
 */

export interface ParsedTWQR {
  bankCode: string;
  accountNumber: string;
  /** Amount in TWD (integer). 0 means no amount specified. */
  amount: number;
  note?: string;
  /** Optional embedded QR expiry timestamp (UTC ms) parsed from D97 or D12 (YYYYMMDDHHMMSS in UTC+8). */
  expiresAt?: number;
}

const TWQRP_PREFIX_RE = /^TWQRP:\/\//i;
const BANK_CODE_RE = /^\d{3}$/;
const PADDED_ACCOUNT_RE = /^\d{16}$/;
const NON_NEGATIVE_INTEGER_RE = /^\d+$/;
const EXPIRY_TIMESTAMP_RE = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/;

/** Parse TWQR D97/D12 expiry timestamp (`YYYYMMDDHHMMSS`, Taiwan UTC+8) into epoch ms. */
function parseExpiryTimestamp(raw: string | null): number | undefined {
  if (!raw) return undefined;
  const match = EXPIRY_TIMESTAMP_RE.exec(raw.trim());
  if (!match) return undefined;
  const [, y, m, d, hh, mm, ss] = match;
  const iso = `${y}-${m}-${d}T${hh}:${mm}:${ss}+08:00`;
  const ts = Date.parse(iso);
  return Number.isFinite(ts) ? ts : undefined;
}

/**
 * Parse a TWQR protocol string into structured payment data.
 * Returns `null` if the string is not a valid TWQR format.
 *
 * Handles both raw (`TWQRP://...`) and URL-encoded (`TWQRP%3A%2F%2F...`)
 * input — the latter can occur when a QR code encodes a percent-encoded URL.
 */
export function parseTWQR(qrString: string): ParsedTWQR | null {
  if (!qrString) return null;

  // Decode URL-encoded input (e.g. TWQRP%3A%2F%2F...) before checking the prefix.
  let decoded = qrString;
  if (qrString.includes('%')) {
    try {
      decoded = decodeURIComponent(qrString);
    } catch {
      // If decoding fails keep the original string and let the prefix check below handle it.
    }
  }

  if (!TWQRP_PREFIX_RE.test(decoded)) return null;

  try {
    // Replace custom TWQRP:// scheme with https:// so URL constructor can parse it
    const urlString = decoded.replace(TWQRP_PREFIX_RE, 'https://');
    const url = new URL(urlString);
    const params = url.searchParams;

    const bankCode = params.get('D5');
    const paddedAccount = params.get('D6');

    if (!bankCode || !paddedAccount) return null;
    if (!BANK_CODE_RE.test(bankCode) || !PADDED_ACCOUNT_RE.test(paddedAccount)) return null;

    // Strip leading zeros from the 16-char padded account
    const accountNumber = paddedAccount.replace(/^0+/, '') || '0';

    // D1 is amount in cents (amount × 100 per TWQR spec)
    const d1 = params.get('D1');
    const rawAmount = d1 && NON_NEGATIVE_INTEGER_RE.test(d1) ? Number(d1) : 0;
    const amount = Number.isSafeInteger(rawAmount) ? Math.round(rawAmount / 100) : 0;

    const note = params.get('D9') || undefined;
    const expiresAt = parseExpiryTimestamp(params.get('D97') ?? params.get('D12'));

    return { bankCode, accountNumber, amount, note, ...(expiresAt !== undefined ? { expiresAt } : {}) };
  } catch {
    return null;
  }
}

/** Check if a string looks like a TWQR code (raw or URL-encoded). */
export function isTWQR(value: string): boolean {
  if (typeof value !== 'string') return false;
  if (TWQRP_PREFIX_RE.test(value)) return true;
  // Also accept URL-encoded variant (TWQRP%3A%2F%2F...)
  if (value.includes('%')) {
    try {
      return TWQRP_PREFIX_RE.test(decodeURIComponent(value));
    } catch {
      return false;
    }
  }
  return false;
}
