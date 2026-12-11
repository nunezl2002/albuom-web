// Country detection based on the user's *physical* location, resolved from the request IP
// via a free geolocation service (no GPS, no permission prompt). The resolved ISO 3166-1
// alpha-2 code is cached in memory and localStorage so it is available synchronously for
// header injection and survives reloads. Also provides ISO code -> English name translation.

const STORAGE_KEY = "albuom:country";
const IP_LOOKUP_URL = "https://ipapi.co/country/"; // returns the plain 2-letter code

/**
 * Normalize a country code to ISO 3166-1 alpha-2 uppercase, or null if invalid.
 * Never returns an empty string.
 */
export function normalizeCountryCode(code: string | null | undefined): string | null {
  if (!code) return null;
  const c = code.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(c) ? c : null;
}

function readPersistedCountry(): string | null {
  try {
    return normalizeCountryCode(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function persistCountry(code: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // localStorage may be unavailable (private mode quota, etc.); ignore.
  }
}

let cachedCountryCode: string | null = readPersistedCountry();
let countryPromise: Promise<string | null> | null = null;

async function fetchCountryFromIp(): Promise<string | null> {
  try {
    const res = await fetch(IP_LOOKUP_URL, { cache: "no-store" });
    if (!res.ok) return null;
    const text = (await res.text()).trim();
    return normalizeCountryCode(text);
  } catch {
    // Network/CORS error or service down; ignore — country stays unset and the
    // backend can fill it on a later request that resolves successfully.
    return null;
  }
}

/**
 * Resolve the user's country from their IP, once. The result is memoized in memory and
 * localStorage. If detection fails, the promise resolves to the last persisted value (or
 * null) and the lookup is allowed to retry on the next call.
 */
export function ensureDeviceCountryCode(): Promise<string | null> {
  if (countryPromise) return countryPromise;

  countryPromise = (async () => {
    const code = await fetchCountryFromIp();
    if (code) {
      cachedCountryCode = code;
      persistCountry(code);
    } else {
      // Allow a retry on a subsequent call.
      countryPromise = null;
    }
    return code ?? cachedCountryCode;
  })();

  return countryPromise;
}

/**
 * Synchronous accessor for the already-resolved country code (from memory/localStorage).
 * Returns null until `ensureDeviceCountryCode()` has resolved at least once on this device.
 */
export function getCachedCountryCode(): string | null {
  return cachedCountryCode;
}

/**
 * Translate an ISO country code to its full English name (e.g. "CO" -> "Colombia").
 * Forces English output regardless of the browser locale. Falls back to the code itself.
 */
export function countryNameFromCode(code: string | null | undefined): string | null {
  if (!code) return null;
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}
