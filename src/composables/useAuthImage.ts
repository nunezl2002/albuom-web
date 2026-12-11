import { ref, watch, onScopeDispose, toValue, type MaybeRef } from "vue";
import { useAuthStore } from "@/stores/auth";
import { authHeaders } from "@/api/authHeaders";

// ── Blob cache ──────────────────────────────────────────────────────────────
const blobCache = new Map<string, string>();

// ── Token cache ─────────────────────────────────────────────────────────────
let cachedToken: string | null = null;
let tokenExpiresAt = 0;
let tokenPromise: Promise<string | null> | null = null;
const TOKEN_TTL = 5 * 60 * 1000; // 5 minutes

async function getAuthToken(): Promise<string | null> {
  const authStore = useAuthStore();

  // Wait for Firebase auth state to be resolved before deciding there is no user.
  // Without this, images requested during the first render can fire before
  // `authStore.user` is populated and silently drop the Authorization header.
  if (!authStore.ready) {
    await new Promise<void>((resolve) => {
      const unwatch = authStore.$subscribe(() => {
        if (authStore.ready) {
          unwatch();
          resolve();
        }
      });
    });
  }

  if (!authStore.user) return null;

  if (cachedToken && Date.now() < tokenExpiresAt) {
    return cachedToken;
  }

  if (tokenPromise) return tokenPromise;

  tokenPromise = authStore.user
    .getIdToken()
    .then((token) => {
      cachedToken = token;
      tokenExpiresAt = Date.now() + TOKEN_TTL;
      return token;
    })
    .finally(() => {
      tokenPromise = null;
    });

  return tokenPromise;
}

// ── Concurrency control (semaphore) ─────────────────────────────────────────
const MAX_CONCURRENT = 6;
let activeCount = 0;
const queue: Array<() => void> = [];

function acquireSlot(): Promise<void> {
  if (activeCount < MAX_CONCURRENT) {
    activeCount++;
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => queue.push(resolve));
}

function releaseSlot(): void {
  activeCount--;
  if (queue.length > 0) {
    activeCount++;
    queue.shift()!();
  }
}

// ── In-flight deduplication ─────────────────────────────────────────────────
const inflightRequests = new Map<string, Promise<string>>();

// ── Public API ──────────────────────────────────────────────────────────────
export function invalidateAuthImage(url: string | null | undefined): void {
  if (!url) return;
  const cached = blobCache.get(url);
  if (cached) {
    URL.revokeObjectURL(cached);
    blobCache.delete(url);
  }
  inflightRequests.delete(url);
}

export async function fetchAuthImageUrl(url: string): Promise<string> {
  const cached = blobCache.get(url);
  if (cached) return cached;

  const inflight = inflightRequests.get(url);
  if (inflight) return inflight;

  const request = (async () => {
    await acquireSlot();
    try {
      // Check cache again — may have been filled while waiting for slot
      const cached2 = blobCache.get(url);
      if (cached2) return cached2;

      const token = await getAuthToken();
      const response = await fetch(url, {
        headers: token ? authHeaders(token) : {},
        cache: "no-store",
      });

      if (!response.ok) throw new Error(`Failed to load image: ${response.status}`);

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      blobCache.set(url, blobUrl);
      return blobUrl;
    } finally {
      releaseSlot();
      inflightRequests.delete(url);
    }
  })();

  inflightRequests.set(url, request);
  return request;
}

export function useAuthImage(src: MaybeRef<string | null | undefined>) {
  const blobUrl = ref<string | null>(null);
  const loading = ref(false);
  const error = ref(false);

  let currentUrl: string | null = null;

  async function load(url: string | null | undefined) {
    if (!url) {
      blobUrl.value = null;
      currentUrl = null;
      return;
    }

    if (url === currentUrl && blobUrl.value) return;
    currentUrl = url;

    loading.value = true;
    error.value = false;

    try {
      blobUrl.value = await fetchAuthImageUrl(url);
    } catch {
      error.value = true;
      blobUrl.value = null;
    } finally {
      loading.value = false;
    }
  }

  watch(() => toValue(src), load, { immediate: true });

  onScopeDispose(() => {
    // Blob URLs are cached globally, no cleanup per instance
  });

  return { blobUrl, loading, error };
}
