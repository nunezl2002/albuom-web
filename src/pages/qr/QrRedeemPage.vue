<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, type Ref, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import gsap from "gsap";
import { useAlbumStore } from "@/stores/album";
import { useQrStore, type QrPreview, type RedeemedSticker } from "@/stores/qr";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import AuthImg from "@/components/ui/AuthImg.vue";
import UiCard from "@/components/ui/UiCard.vue";
import UiInput from "@/components/ui/UiInput.vue";

const SunIcon = {
  template: `
    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2m0 14v2m9-9h-2M5 12H3m14.95 6.95-1.4-1.4M6.45 6.45 5.05 5.05m12.9 0-1.4 1.4M6.45 17.55l-1.4 1.4" />
    </svg>
  `,
};

const MoonIcon = {
  template: `
    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" stroke-linejoin="round" />
    </svg>
  `,
};

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));

const route = useRoute();
const router = useRouter();
const albumStore = useAlbumStore();
const qrStore = useQrStore();

const token = computed(() => route.params.token as string);

const defaultCoverImage =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='%23999'%3E%3Cpath d='M8.186 1.113a.5.5 0 0 0-.372 0L1.846 3.5 8 5.961 14.154 3.5zM15 4.239l-6.5 2.6v7.922l6.5-2.6V4.24zM7.5 14.762V6.838L1 4.239v7.923z'/%3E%3C/svg%3E";

type ViewState =
  | "loading"
  | "invalid"
  | "redeemed"
  | "cannot-redeem"
  | "confirm-add"
  | "need-password"
  | "ready"
  | "success"
  | "error";

const viewState = ref<ViewState>("loading");
const errorMessage = ref("");
const preview = ref<QrPreview | null>(null);
const password = ref("");
const passwordError = ref("");
const redeeming = ref(false);
const revealedSticker = ref<RedeemedSticker | null>(null);

const albumRoute = computed(() => (preview.value ? `/album/${preview.value.album.code}` : "/"));

async function loadPreview() {
  viewState.value = "loading";
  const { preview: data, notFound, error } = await qrStore.fetchQrPreview(token.value);
  if (notFound) {
    viewState.value = "invalid";
    return;
  }
  if (!data) {
    errorMessage.value = error || "Could not load this QR code.";
    viewState.value = "error";
    return;
  }
  preview.value = data;
  if (data.status === "redeemed") {
    viewState.value = "redeemed";
  } else if (!data.can_redeem) {
    viewState.value = "cannot-redeem";
  } else if (!data.in_collection) {
    viewState.value = "confirm-add";
  } else {
    viewState.value = "ready";
  }
}

onMounted(loadPreview);

// ─── Redeem flow ─────────────────────────────────────────────────────────────

// Terminal outcome of a redeem attempt, resolved mid-animation
type RedeemOutcome =
  | { kind: "success"; sticker: RedeemedSticker }
  | { kind: "state"; state: ViewState; message?: string };

async function performRedeem(): Promise<RedeemOutcome> {
  let result = await qrStore.redeemQr(token.value);

  if (!result.ok && result.code === "ALBUM_NOT_IN_COLLECTION") {
    const albumCode = String(result.albumCode ?? preview.value?.album.code ?? "");
    const trimmedPassword = password.value.trim();
    const added = await albumStore.addToCollection(
      albumCode,
      trimmedPassword ? trimmedPassword : undefined,
    );
    if (!added.ok) {
      // The album being full is not a password problem — don't prompt for one.
      if (added.code === "ALBUM_USER_LIMIT_REACHED") {
        return {
          kind: "state",
          state: "cannot-redeem",
          message: added.error || "This album has reached its maximum number of users.",
        };
      }
      return {
        kind: "state",
        state: "need-password",
        message: added.error || "We couldn't add this album to your collection.",
      };
    }
    result = await qrStore.redeemQr(token.value);
  }

  if (result.ok) {
    return { kind: "success", sticker: result.sticker };
  }

  switch (result.code) {
    case "QR_ALREADY_REDEEMED":
      return { kind: "state", state: "redeemed" };
    case "PRIZE_UNAVAILABLE":
      return {
        kind: "state",
        state: "error",
        message: "The prize for this QR is no longer available.",
      };
    case "FORBIDDEN":
      return {
        kind: "state",
        state: "cannot-redeem",
        message: "This album can't collect stickers right now.",
      };
    case "NOT_FOUND":
      return { kind: "state", state: "invalid" };
    default:
      return { kind: "state", state: "error", message: result.message };
  }
}

// ─── Reveal overlay (GSAP) ───────────────────────────────────────────────────

const showOverlay = ref(false);
const overlayRef = ref<HTMLElement | null>(null);
const coverCardRef = ref<HTMLElement | null>(null);
const stickerRevealRef = ref<HTMLElement | null>(null);
const particlesRef = ref<HTMLElement | null>(null);

let revealTimeline: gsap.core.Timeline | null = null;

async function handleRedeem() {
  if (redeeming.value) return;
  redeeming.value = true;
  passwordError.value = "";
  revealedSticker.value = null;
  showOverlay.value = true;
  await nextTick();
  await playRevealAnimation();
}

async function playRevealAnimation() {
  revealTimeline = gsap.timeline();

  // Fade in overlay
  revealTimeline.fromTo(
    overlayRef.value,
    { opacity: 0 },
    { opacity: 1, duration: 0.3, ease: "power2.out" },
  );

  // Album cover enters with scale + bounce
  revealTimeline.fromTo(
    coverCardRef.value,
    { scale: 0.3, opacity: 0, rotateY: 0 },
    { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(1.7)" },
    "-=0.1",
  );

  // Wiggle while the API call resolves
  revealTimeline.to(coverCardRef.value, {
    keyframes: [
      { rotateZ: -3, duration: 0.08 },
      { rotateZ: 3, duration: 0.08 },
      { rotateZ: -5, duration: 0.08 },
      { rotateZ: 5, duration: 0.08 },
      { rotateZ: -2, duration: 0.08 },
      { rotateZ: 0, duration: 0.08 },
    ],
    ease: "power1.inOut",
  });

  const outcome = await performRedeem();
  redeeming.value = false;

  if (outcome.kind === "state") {
    dismissOverlay(() => {
      if (outcome.state === "need-password") {
        passwordError.value = outcome.message ?? "";
        viewState.value = "need-password";
      } else {
        errorMessage.value = outcome.message ?? "";
        viewState.value = outcome.state;
      }
    });
    return;
  }

  revealedSticker.value = outcome.sticker;

  // Flip the cover away
  revealTimeline.to(coverCardRef.value, {
    rotateY: 90,
    scale: 0.8,
    opacity: 0,
    duration: 0.4,
    ease: "power2.in",
  });

  // Wait for the sticker element to render
  await nextTick();

  // Burst particles
  if (particlesRef.value) {
    const particles = particlesRef.value.querySelectorAll(".particle");
    revealTimeline.fromTo(
      particles,
      { scale: 0, opacity: 1 },
      {
        scale: 1,
        opacity: 0,
        duration: 0.8,
        stagger: { each: 0.05, from: "center" },
        ease: "power2.out",
      },
      "-=0.2",
    );
  }

  // Reveal the won sticker flipping in from the other side
  revealTimeline.fromTo(
    stickerRevealRef.value,
    { rotateY: -90, scale: 0.5, opacity: 0 },
    { rotateY: 0, scale: 1, opacity: 1, duration: 0.6, ease: "back.out(1.4)" },
    "-=0.6",
  );
}

function dismissOverlay(onDone?: () => void) {
  if (revealTimeline) {
    revealTimeline.kill();
    revealTimeline = null;
  }
  gsap.to(overlayRef.value, {
    opacity: 0,
    duration: 0.25,
    ease: "power2.in",
    onComplete: () => {
      showOverlay.value = false;
      onDone?.();
    },
  });
}

function closeOverlay() {
  if (redeeming.value) return;
  const hadReveal = !!revealedSticker.value;
  dismissOverlay(() => {
    if (hadReveal) viewState.value = "success";
  });
}

function goToAlbum() {
  router.push(albumRoute.value);
}

function submitPassword() {
  if (!password.value.trim()) {
    passwordError.value = "Password is required.";
    return;
  }
  handleRedeem();
}

const toggleTheme = () => {
  if (theme) {
    theme.value = theme.value === "dark" ? "light" : "dark";
  }
};

onBeforeUnmount(() => {
  if (revealTimeline) {
    revealTimeline.kill();
    revealTimeline = null;
  }
});
</script>

<template>
  <main class="relative min-h-screen" :class="themeColors.main">
    <div
      class="pointer-events-none absolute inset-0"
      :class="themeColors.backdrop"
      aria-hidden="true"
    ></div>

    <section class="relative mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-14">
      <div class="mb-6 flex items-center justify-between">
        <p
          class="w-fit rounded-full px-3 py-1 text-xs uppercase tracking-[0.35em]"
          :class="themeColors.badge"
        >
          Albuom
        </p>
        <button
          type="button"
          class="inline-flex h-8 w-8 items-center justify-center rounded-full shadow-sm transition hover:shadow"
          :class="
            theme === 'dark'
              ? 'border border-white/15 bg-white/5 text-white hover:bg-white/10'
              : 'border border-stone-300 bg-white text-stone-800 hover:bg-stone-100'
          "
          @click="toggleTheme"
        >
          <component :is="theme === 'dark' ? SunIcon : MoonIcon" />
        </button>
      </div>

      <UiCard :tone="theme" class="p-8">
        <!-- Loading -->
        <div
          v-if="viewState === 'loading'"
          class="flex flex-col items-center justify-center gap-4 py-10"
        >
          <div
            class="h-12 w-12 animate-spin rounded-full border-4 border-t-transparent"
            :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
          ></div>
          <p :class="themeColors.body">Checking QR code...</p>
        </div>

        <!-- Invalid token -->
        <div v-else-if="viewState === 'invalid'" class="py-6 text-center">
          <h1 class="text-2xl font-semibold" :class="themeColors.heading">Invalid QR code</h1>
          <p class="mt-2 text-sm" :class="themeColors.body">
            This QR code is not valid. Check the link and try again.
          </p>
        </div>

        <!-- Generic error -->
        <div v-else-if="viewState === 'error'" class="py-6 text-center">
          <h1 class="text-2xl font-semibold" :class="themeColors.heading">Something went wrong</h1>
          <p class="mt-2 text-sm text-red-500">{{ errorMessage }}</p>
          <button
            class="mt-6 rounded-full px-8 py-2.5 font-semibold text-white shadow-lg transition-colors"
            :class="
              theme === 'dark' ? 'bg-white/20 hover:bg-white/30' : 'bg-[#167a76] hover:bg-[#125e5b]'
            "
            @click="loadPreview"
          >
            Try again
          </button>
        </div>

        <!-- Album context states -->
        <template v-else-if="preview">
          <div class="flex flex-col items-center text-center">
            <div
              class="h-44 w-36 overflow-hidden rounded-2xl border shadow-lg"
              :class="
                theme === 'dark' ? 'border-white/10 bg-black/30' : 'border-stone-200 bg-stone-50'
              "
            >
              <AuthImg
                :src="preview.album.full_image_url || ''"
                :fallback="defaultCoverImage"
                alt="Album cover"
                class="h-full w-full object-cover"
              />
            </div>
            <p
              class="mt-4 text-xs font-medium uppercase tracking-[0.25em]"
              :class="themeColors.subtle"
            >
              Sticker QR
            </p>
            <h1 class="mt-1 text-2xl font-semibold" :class="themeColors.heading">
              {{ preview.album.name }}
            </h1>

            <!-- Already redeemed -->
            <template v-if="viewState === 'redeemed'">
              <p class="mt-4 text-sm" :class="themeColors.body">
                This QR has already been redeemed. Each QR can only be used once.
              </p>
              <button
                class="mt-6 rounded-full px-8 py-2.5 font-semibold text-white shadow-lg transition-colors"
                :class="
                  theme === 'dark'
                    ? 'bg-white/20 hover:bg-white/30'
                    : 'bg-[#167a76] hover:bg-[#125e5b]'
                "
                @click="goToAlbum"
              >
                Go to album
              </button>
            </template>

            <!-- Cannot redeem -->
            <template v-else-if="viewState === 'cannot-redeem'">
              <p class="mt-4 text-sm" :class="themeColors.body">
                {{ errorMessage || "This QR can't be redeemed right now." }}
              </p>
              <button
                class="mt-6 rounded-full px-8 py-2.5 font-semibold text-white shadow-lg transition-colors"
                :class="
                  theme === 'dark'
                    ? 'bg-white/20 hover:bg-white/30'
                    : 'bg-[#167a76] hover:bg-[#125e5b]'
                "
                @click="goToAlbum"
              >
                Go to album
              </button>
            </template>

            <!-- Success (after closing the reveal overlay) -->
            <template v-else-if="viewState === 'success'">
              <p class="mt-4 text-sm" :class="themeColors.body">
                Your sticker was added to your collection. Congratulations!
              </p>
              <button
                class="mt-6 rounded-full px-8 py-2.5 font-semibold text-white shadow-lg transition-colors"
                :class="
                  theme === 'dark'
                    ? 'bg-white/20 hover:bg-white/30'
                    : 'bg-[#167a76] hover:bg-[#125e5b]'
                "
                @click="goToAlbum"
              >
                Go to album
              </button>
            </template>

            <!-- Private album password -->
            <template v-else-if="viewState === 'need-password'">
              <p class="mt-4 text-sm" :class="themeColors.body">
                This album needs a password to join your collection.
              </p>
              <form class="mt-4 w-full space-y-3" @submit.prevent="submitPassword">
                <p
                  v-if="passwordError"
                  class="rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-500"
                >
                  {{ passwordError }}
                </p>
                <UiInput
                  v-model="password"
                  type="password"
                  label="Album password"
                  placeholder="••••••••"
                  required
                  :tone="theme"
                />
                <button
                  type="submit"
                  class="w-full rounded-full px-8 py-2.5 font-semibold text-white shadow-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                  :class="
                    theme === 'dark'
                      ? 'bg-white/20 hover:bg-white/30'
                      : 'bg-[#167a76] hover:bg-[#125e5b]'
                  "
                  :disabled="redeeming"
                >
                  Unlock & discover my sticker
                </button>
              </form>
            </template>

            <!-- Confirm adding the album to the collection -->
            <template v-else-if="viewState === 'confirm-add'">
              <p class="mt-4 text-sm" :class="themeColors.body">
                You found a sticker prize! This album will be added to your collection so you can
                claim it.
              </p>
              <button
                class="mt-6 rounded-full px-8 py-2.5 font-semibold text-white shadow-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                :class="
                  theme === 'dark'
                    ? 'bg-white/20 hover:bg-white/30'
                    : 'bg-[#167a76] hover:bg-[#125e5b]'
                "
                :disabled="redeeming"
                @click="handleRedeem"
              >
                Add album & discover my sticker
              </button>
            </template>

            <!-- Ready to redeem -->
            <template v-else>
              <p class="mt-4 text-sm" :class="themeColors.body">
                You found a sticker prize! Redeem it now — this QR only works once.
              </p>
              <button
                class="mt-6 rounded-full px-8 py-2.5 font-semibold text-white shadow-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                :class="
                  theme === 'dark'
                    ? 'bg-white/20 hover:bg-white/30'
                    : 'bg-[#167a76] hover:bg-[#125e5b]'
                "
                :disabled="redeeming"
                @click="handleRedeem"
              >
                Discover my sticker
              </button>
            </template>
          </div>
        </template>
      </UiCard>
    </section>

    <!-- Sticker reveal overlay -->
    <Teleport to="body">
      <div
        v-if="showOverlay"
        ref="overlayRef"
        class="fixed inset-0 z-50 flex items-center justify-center"
        style="perspective: 800px"
        @click.self="closeOverlay"
      >
        <div class="absolute inset-0 bg-black/70 backdrop-blur-sm"></div>

        <!-- Particles burst -->
        <div ref="particlesRef" class="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            v-for="i in 12"
            :key="i"
            class="particle absolute left-1/2 top-1/2 h-3 w-3 rounded-full"
            :style="{
              background: i % 3 === 0 ? '#0d5956' : i % 3 === 1 ? '#167a76' : '#fbbf24',
              transform: `translate(-50%, -50%) translate(${Math.cos((i * Math.PI * 2) / 12) * 120}px, ${Math.sin((i * Math.PI * 2) / 12) * 120}px)`,
            }"
          ></div>
        </div>

        <!-- Album cover card (before reveal) -->
        <div
          v-if="!revealedSticker"
          ref="coverCardRef"
          class="relative z-10 h-64 w-52 overflow-hidden rounded-2xl shadow-2xl sm:h-72 sm:w-60"
          :class="themeColors.albumCard"
          style="transform-style: preserve-3d"
        >
          <AuthImg
            :src="preview?.album.full_image_url || ''"
            :fallback="defaultCoverImage"
            alt="Album cover"
            class="h-full w-full object-cover"
          />
          <div
            v-if="redeeming"
            class="absolute inset-0 flex items-center justify-center bg-black/40"
          >
            <div
              class="h-10 w-10 animate-spin rounded-full border-4 border-white border-t-transparent"
            ></div>
          </div>
        </div>

        <!-- Revealed sticker -->
        <div
          v-if="revealedSticker"
          ref="stickerRevealRef"
          class="relative z-10 flex flex-col items-center gap-4"
          style="transform-style: preserve-3d"
        >
          <div
            class="h-64 w-52 overflow-hidden rounded-2xl shadow-2xl ring-4 ring-amber-400/60 sm:h-72 sm:w-60"
          >
            <AuthImg
              :src="revealedSticker.full_image_url"
              :fallback="defaultCoverImage"
              alt="Sticker"
              class="h-full w-full object-cover"
            />
          </div>
          <p
            v-if="revealedSticker.alb_fot_tit"
            class="max-w-60 truncate text-center font-semibold text-white"
          >
            {{ revealedSticker.alb_fot_tit }}
          </p>
          <div class="flex items-center gap-3">
            <button
              class="rounded-full px-6 py-2.5 font-semibold text-white shadow-lg transition-colors bg-white/20 hover:bg-white/30"
              @click="closeOverlay"
            >
              Close
            </button>
            <button
              class="rounded-full px-6 py-2.5 font-semibold text-white shadow-lg transition-colors bg-[#167a76] hover:bg-[#125e5b]"
              @click="goToAlbum"
            >
              Go to album
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </main>
</template>
