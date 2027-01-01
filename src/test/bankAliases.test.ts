import { describe, expect, it } from 'vitest';
import { BANKS } from '../data/banks.generated';
import { matchesBankSearch } from '../data/bankAliases';
import { isSafeAppUrl, parseManifestXml, templatePrefillsTransferData } from '../utils/urlScheme';

describe('bank alias search & dataset integrity', () => {
  it('finds major Taiwan institutions by colloquial names and digital-bank sub-brands', () => {
    const findCodes = (query: string) =>
      BANKS.filter((bank) => matchesBankSearch(bank, query)).map((bank) => bank.code);

    expect(findCodes('郵局')).toContain('700');
    expect(findCodes('中信')).toContain('822');
    expect(findCodes('LINE Bank')).toContain('824');
    expect(findCodes('Richart')).toContain('812');
    expect(findCodes('DAWHO')).toContain('807');
    expect(findCodes('CUBE')).toContain('013');
    expect(findCodes('悠遊付')).toContain('390');
    expect(findCodes('iPASS')).toContain('391');
    expect(findCodes('icash Pay')).toContain('392');
    expect(findCodes('街口')).toContain('396');
    expect(findCodes('將來')).toContain('823');
    expect(findCodes('822')).toContain('822');
  });

  it('keeps official HTTPS URLs across all generated institutions', () => {
    expect(BANKS.length).toBeGreaterThanOrEqual(90);
    for (const bank of BANKS) {
      expect(bank.url, `expected bank ${bank.code} to have an official URL`).toMatch(/^https:\/\//);
    }
  });

  it('validates safe app URLs and detects pre-fill placeholders', () => {
    expect(templatePrefillsTransferData('twmpshortcut://?type=scan')).toBe(false);
    expect(templatePrefillsTransferData('mybank://transfer?acc={account}')).toBe(true);
    expect(isSafeAppUrl('mybank://scan')).toBe(true);
    expect(isSafeAppUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeAppUrl('data:text/html,hi')).toBe(false);
    expect(isSafeAppUrl('vbscript:msgbox(1)')).toBe(false);
  });

  it('ignores self-closing activity tags when parsing AndroidManifest.xml', () => {
    const xml = `
      <manifest package="com.example.bank">
        <application>
          <activity android:name=".SplashActivity" />
          <activity android:name=".ScanActivity">
            <intent-filter>
              <action android:name="android.intent.action.VIEW" />
              <category android:name="android.intent.category.BROWSABLE" />
              <data android:scheme="examplebank" android:host="scan" />
            </intent-filter>
          </activity>
        </application>
      </manifest>
    `;
    const links = parseManifestXml(xml);
    expect(links).toHaveLength(1);
    expect(links[0].activityName).toBe('.ScanActivity');
    expect(links[0].url).toBe('examplebank://scan');
  });
});
