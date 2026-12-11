/**
 * Validate a post-login redirect target coming from an untrusted source (query string).
 * Only same-app absolute paths are allowed ("/qr/abc", "/album/x/stickers?y=1").
 * Anything else — external URLs, protocol-relative "//evil.com", or non-strings —
 * returns null so callers fall back to "/". Prevents open redirects.
 */
export function safeInternalPath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  if (raw.includes("://")) return null;
  return raw;
}
