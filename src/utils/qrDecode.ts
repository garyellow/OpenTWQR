type JsQRDecoder = typeof import('jsqr').default;

let cachedJsQR: Promise<JsQRDecoder> | null = null;

export const loadJsQR = (): Promise<JsQRDecoder> => {
  if (!cachedJsQR) {
    cachedJsQR = import('jsqr').then((mod) => mod.default);
  }
  return cachedJsQR;
};

/**
 * Decode a QR code from an ImageBitmap or HTMLVideoElement using an offscreen
 * canvas + lazy-loaded jsQR (fallback when native BarcodeDetector is unavailable).
 */
export async function decodeWithJsQR(
  source: ImageBitmap | HTMLVideoElement,
  sourceWidth: number,
  sourceHeight: number,
  maxDim: number,
  reusableCanvas?: HTMLCanvasElement,
  addQuietZone = false,
): Promise<string | null> {
  if (sourceWidth <= 0 || sourceHeight <= 0) return null;

  const scale = Math.min(1, maxDim / Math.max(sourceWidth, sourceHeight));
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));
  const pad = addQuietZone ? Math.max(16, Math.round(Math.min(width, height) * 0.08)) : 0;
  const totalWidth = width + pad * 2;
  const totalHeight = height + pad * 2;

  const canvas = reusableCanvas ?? document.createElement('canvas');
  if (canvas.width !== totalWidth) canvas.width = totalWidth;
  if (canvas.height !== totalHeight) canvas.height = totalHeight;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  if (addQuietZone) {
    // Fill opaque white + quiet zone so transparent PNGs or tightly cropped QR screenshots still decode reliably.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, totalWidth, totalHeight);
  }
  ctx.drawImage(source, pad, pad, width, height);
  const imageData = ctx.getImageData(0, 0, totalWidth, totalHeight);
  const jsQR = await loadJsQR();
  const decoded = jsQR(imageData.data, totalWidth, totalHeight, { inversionAttempts: 'attemptBoth' });
  return decoded?.data || null;
}

const IMAGE_DECODE_MAX_DIM = 1600;

/**
 * Decode a QR code from an uploaded or shared image Blob/File.
 * Tries the native BarcodeDetector API first, then falls back to jsQR
 * with an opaque white background and quiet-zone padding.
 */
export async function decodeQrFromImageBlob(blob: Blob): Promise<string | null> {
  const bitmap = await createImageBitmap(blob);

  try {
    if (typeof BarcodeDetector !== 'undefined') {
      try {
        const detector = new BarcodeDetector({ formats: ['qr_code'] });
        const results = await detector.detect(bitmap);
        if (results.length > 0 && results[0].rawValue) {
          return results[0].rawValue;
        }
      } catch {
        // Fall through to jsQR if BarcodeDetector fails on this bitmap
      }
    }

    return await decodeWithJsQR(bitmap, bitmap.width, bitmap.height, IMAGE_DECODE_MAX_DIM, undefined, true);
  } finally {
    bitmap.close();
  }
}
