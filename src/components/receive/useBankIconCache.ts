import { useEffect, useMemo, useRef, useState } from 'react';
import type { QRLogoType } from '../../stores/useQRSettingsStore';
import { QR_CENTER_IMAGE_VERTICAL } from '../../utils/qrLabel';
import type { StyledQRCodeCenterImage } from './StyledQRCode';

interface LoadedBankIcon {
  url: string;
  width: number;
  height: number;
  dataUri: string;
}

type BankIconCache = Record<string, LoadedBankIcon | null>;

interface CardWithIcon {
  id: string;
  bankIconUrl?: string;
}

function fitBankIconSize(naturalWidth: number, naturalHeight: number) {
  const MAX_W = 56;
  const MAX_H = 36;
  const ratio = naturalWidth / naturalHeight;

  let width = MAX_W;
  let height = width / ratio;

  if (height > MAX_H) {
    height = MAX_H;
    width = height * ratio;
  }

  return {
    width: Math.round(width),
    height: Math.round(height),
  };
}

function blobToDataUri(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
        return;
      }
      reject(new Error('Failed to convert blob to data URI'));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read blob'));
    reader.readAsDataURL(blob);
  });
}

function loadImageDimensions(src: string) {
  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
    };
    image.onerror = () => reject(new Error('Failed to load image'));
    image.src = src;
  });
}

async function loadBankIcon(url: string): Promise<LoadedBankIcon | null> {
  const response = await fetch(url, { referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error(`Failed to fetch bank icon: ${response.status}`);

  const blob = await response.blob();
  const dataUri = await blobToDataUri(blob);
  const { width: naturalWidth, height: naturalHeight } = await loadImageDimensions(dataUri);
  const { width, height } = fitBankIconSize(naturalWidth, naturalHeight);

  return { url, width, height, dataUri };
}

/**
 * Fetches and caches bank icons as export-safe Data URIs, and computes the
 * centre image props for every card in a QR carousel.
 */
export function useBankIconCache(cards: readonly CardWithIcon[], logoType: QRLogoType) {
  const [bankIconCache, setBankIconCache] = useState<BankIconCache>({});
  const loadingBankIconUrlsRef = useRef<Set<string>>(new Set());

  const bankIconUrls = useMemo(() => {
    if (logoType !== 'bank') return [];
    return Array.from(
      new Set(
        cards
          .map((card) => card.bankIconUrl)
          .filter((url): url is string => Boolean(url)),
      ),
    );
  }, [cards, logoType]);

  useEffect(() => {
    if (logoType !== 'bank' || bankIconUrls.length === 0) return;

    let cancelled = false;

    for (const url of bankIconUrls) {
      if (bankIconCache[url] !== undefined || loadingBankIconUrlsRef.current.has(url)) continue;

      loadingBankIconUrlsRef.current.add(url);
      loadBankIcon(url)
        .then((iconInfo) => {
          if (cancelled) return;
          setBankIconCache((prev) => (prev[url] !== undefined ? prev : { ...prev, [url]: iconInfo }));
        })
        .catch(() => {
          if (cancelled) return;
          setBankIconCache((prev) => (prev[url] !== undefined ? prev : { ...prev, [url]: null }));
        })
        .finally(() => {
          loadingBankIconUrlsRef.current.delete(url);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [bankIconCache, bankIconUrls, logoType]);

  const defaultCenterImage = useMemo<StyledQRCodeCenterImage>(() => {
    const logo = QR_CENTER_IMAGE_VERTICAL;
    return { src: logo.src, width: logo.width, height: logo.height };
  }, []);

  const centerImagesByCardId = useMemo<Record<string, StyledQRCodeCenterImage | undefined>>(() => {
    const next: Record<string, StyledQRCodeCenterImage | undefined> = {};

    for (const card of cards) {
      if (logoType !== 'bank') {
        next[card.id] = defaultCenterImage;
        continue;
      }

      if (!card.bankIconUrl) {
        next[card.id] = undefined;
        continue;
      }

      const iconInfo = bankIconCache[card.bankIconUrl];
      next[card.id] = iconInfo?.dataUri
        ? { src: iconInfo.dataUri, width: iconInfo.width, height: iconInfo.height }
        : undefined;
    }

    return next;
  }, [cards, bankIconCache, defaultCenterImage, logoType]);

  return { defaultCenterImage, centerImagesByCardId };
}
