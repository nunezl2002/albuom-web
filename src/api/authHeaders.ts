import { auth } from "@/firebase";
import { getCachedCountryCode } from "@/utils/country";

/**
 * Get the current Firebase ID token, or null if there is no authenticated user.
 * Shared helper used by all stores instead of duplicating the logic per store.
 *
 * Waits for Firebase to resolve the persisted auth state first. Without this, calls made
 * right after a page load/refresh (e.g. fetching album detail) can run before
 * `auth.currentUser` is populated and wrongly fall back to the public endpoint instead of
 * the authenticated/collection one.
 */
export async function getAuthToken(): Promise<string | null> {
  await auth.authStateReady();
  if (!auth.currentUser) return null;
  return auth.currentUser.getIdToken();
}

/**
 * Build the headers for an authenticated request: Authorization + X-Country
 * (only when a valid country code is available) + X-Client-Platform plus any extra
 * headers (e.g. Accept / Content-Type). X-Country and X-Client-Platform are ONLY ever
 * sent alongside Authorization, so they never leak to public endpoints.
 *
 * X-Client-Platform tells the backend this request came from the web client, so it can
 * default the user's applicationname to Album2 (web) the first time it resolves the
 * channel. It never overrides an already-assigned Album0/Album3 (admin/superadmin) role.
 */
export function authHeaders(token: string, extra?: Record<string, string>): Record<string, string> {
  const country = getCachedCountryCode();
  return {
    Authorization: `Bearer ${token}`,
    "X-Client-Platform": "web",
    ...(country ? { "X-Country": country } : {}),
    ...extra,
  };
}
