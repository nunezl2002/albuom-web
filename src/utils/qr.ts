import QRCode from "qrcode";

/** Public redemption URL encoded inside every QR image. */
export function qrUrlForToken(token: string): string {
  return `${window.location.origin}/qr/${token}`;
}

// Data URLs are deterministic per (text, width), so cache them to avoid regenerating
// thumbnails when paginating back and forth over the same QRs.
const dataUrlCache = new Map<string, string>();

export async function generateQrDataUrl(text: string, width = 192): Promise<string> {
  const cacheKey = `${text}:${width}`;
  const cached = dataUrlCache.get(cacheKey);
  if (cached) return cached;
  const dataUrl = await QRCode.toDataURL(text, { width, margin: 1 });
  dataUrlCache.set(cacheKey, dataUrl);
  return dataUrl;
}

/** Generate a high-resolution PNG for the token's QR and trigger a browser download. */
export async function downloadQrPng(token: string, filename = `qr-${token}.png`): Promise<void> {
  const dataUrl = await generateQrDataUrl(qrUrlForToken(token), 1024);
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
