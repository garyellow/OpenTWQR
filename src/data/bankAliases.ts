import type { Bank } from '../types';
import { stripCompanySuffix } from '../utils/twqr';

interface BankAliasMeta {
  /** Brand/colloquial subtitle shown when the legal name differs from common usage (e.g. 連線商業銀行 → LINE Bank). */
  brandHint?: string;
  /** Additional search keywords (colloquial Chinese names, sub-brands, English names). */
  aliases: readonly string[];
}

/**
 * Taiwan colloquial aliases & digital-bank sub-brands for institution search.
 * Keeps official FSC/FISC legal names intact while letting users search by
 * everyday terms like「郵局」「中信」「LINE Bank」「悠遊付」「Richart」.
 */
const BANK_ALIASES: Record<string, BankAliasMeta> = {
  '004': { aliases: ['台銀', '台灣銀行', '臺銀', 'BOT'] },
  '005': { aliases: ['土銀', '土地銀行', 'LandBank'] },
  '006': { aliases: ['合庫', '合作金庫', 'TCB'] },
  '007': { aliases: ['一銀', '第一銀行', 'iLEO', 'FirstBank'] },
  '008': { aliases: ['華銀', '華南銀行', 'SnY', 'HNCB'] },
  '009': { aliases: ['彰銀', '彰化銀行', 'e財寶', 'CHB'] },
  '011': { aliases: ['上海銀行', '上海商銀', 'CloudBank', 'SCSB'] },
  '012': { aliases: ['富邦', '北富銀', '台北富邦', '奈米存', 'Fubon'] },
  '013': { aliases: ['國泰', '國泰世華', 'CUBE', 'KOKO', 'Cathay'] },
  '016': { aliases: ['高雄銀', '高雄銀行', 'BOK'] },
  '017': { aliases: ['兆豐', '兆豐銀行', 'MegaLite', 'Mega'] },
  '018': { aliases: ['農金', '農業金庫', '農會'] },
  '048': { aliases: ['王道', '王道銀行', 'O-Bank', 'OBank'] },
  '050': { aliases: ['台企銀', '臺企銀', '台灣企銀', 'Hokii', 'TBB'] },
  '052': { aliases: ['渣打', '渣打銀行', 'SC', 'Standard Chartered'] },
  '053': { aliases: ['台中銀', '台中銀行', 'Lolly'] },
  '081': { aliases: ['匯豐', '滙豐', 'HSBC'] },
  '108': { aliases: ['陽信', '陽信銀行'] },
  '118': { aliases: ['板信', '板信銀行'] },
  '387': { brandHint: 'LINE Pay Money', aliases: ['連加', 'LINE Pay', 'LINEPay'] },
  '388': { brandHint: '全盈+PAY', aliases: ['全盈', '全盈+PAY', '全盈支付', 'PlusPay'] },
  '389': { brandHint: '全支付', aliases: ['全支付', 'PXPay Plus', 'PXPay'] },
  '390': { brandHint: '悠遊付', aliases: ['悠遊付', '悠遊卡', 'EasyWallet'] },
  '391': { brandHint: 'iPASS MONEY', aliases: ['iPASS', 'iPASS MONEY', '一卡通', '一卡通MONEY'] },
  '392': { brandHint: 'icash Pay', aliases: ['icash', 'icash Pay', '愛金卡'] },
  '395': { brandHint: '橘子支', aliases: ['橘子支', '橘子支付', 'GamaPay'] },
  '396': { brandHint: '街口支付', aliases: ['街口', '街口支付', 'JKOPay', 'JKOS'] },
  '397': { brandHint: '歐付寶', aliases: ['歐付寶', 'OPay'] },
  '398': { brandHint: 'ezPay 簡單付', aliases: ['簡單付', 'ezPay'] },
  '700': { brandHint: '郵局', aliases: ['郵局', '中華郵政', '行動郵局', 'Post'] },
  '803': { aliases: ['聯邦', '聯邦銀行', 'New New Bank', 'UBOT'] },
  '805': { aliases: ['遠銀', '遠東銀行', 'Bankee', 'FEIB'] },
  '806': { aliases: ['元大', '元大銀行', 'Yuanta'] },
  '807': { aliases: ['永豐', '永豐銀行', '大戶', 'DAWHO', 'SinoPac'] },
  '808': { aliases: ['玉山', '玉山銀行', '玉山Wallet', 'ESUN', 'E.SUN'] },
  '809': { aliases: ['凱基', '凱基銀行', 'KGI'] },
  '810': { aliases: ['星展', '星展銀行', 'DBS'] },
  '812': { aliases: ['台新', '台新銀行', 'Richart', 'Taishin'] },
  '816': { aliases: ['安泰', '安泰銀行'] },
  '822': { aliases: ['中信', '中國信託', 'Home Bank', 'CTBC'] },
  '823': { brandHint: 'NEXT BANK', aliases: ['將來', '將來銀行', 'NextBank', 'NEXT BANK'] },
  '824': { brandHint: 'LINE Bank', aliases: ['LINE Bank', 'LINEBank', '連線', '連線銀行'] },
  '826': { brandHint: 'Rakuten', aliases: ['樂天', '樂天銀行', 'Rakuten'] },
};

const normalizeSearchText = (value: string): string =>
  value.trim().toLowerCase().replace(/\s+/g, '');

/**
 * Match a bank entry against a user search query across code, official name,
 * and colloquial Taiwan aliases (e.g. "LINE Bank", "郵局", "中信", "Richart").
 */
export const matchesBankSearch = (bank: Pick<Bank, 'code' | 'name'>, rawQuery: string): boolean => {
  const trimmed = rawQuery.trim().toLowerCase();
  if (!trimmed) return true;

  const compact = normalizeSearchText(rawQuery);
  const strippedName = stripCompanySuffix(bank.name).toLowerCase();

  if (bank.code.includes(compact)) return true;
  if (strippedName.includes(trimmed) || bank.name.toLowerCase().includes(trimmed)) return true;

  const meta = BANK_ALIASES[bank.code];
  if (!meta) return false;

  return meta.aliases.some((alias) => {
    const lowerAlias = alias.toLowerCase();
    return lowerAlias.includes(trimmed) || normalizeSearchText(alias).includes(compact);
  });
};

export const getBankBrandHint = (code: string): string | undefined =>
  BANK_ALIASES[code]?.brandHint;
