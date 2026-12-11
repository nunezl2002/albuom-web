<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from "vue";
import { useRoute } from "vue-router";
import { storeToRefs } from "pinia";
import gsap from "gsap";
import {
  useAlbumStore,
  albumControl,
  canFillAlbum,
  type CloudPackage,
  type OpenedPackage,
} from "@/stores/album";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import LandingPage from "@/pages/public/LandingPage.vue";
import VerticalMenu from "@/components/layout/VerticalMenu.vue";
import AuthImg from "@/components/ui/AuthImg.vue";
import StickerCard from "@/components/album/StickerCard.vue";

const route = useRoute();
const albumId = computed(() => route.params.id as string);

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));

const albumStore = useAlbumStore();
const { cloudPackages, cloudAwards, cloudAwardsCount, loadingCloud, openingPackage, errorCloud } =
  storeToRefs(albumStore);

const defaultPackageImage =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='%23999'%3E%3Cpath d='M8.186 1.113a.5.5 0 0 0-.372 0L1.846 3.5 8 5.961 14.154 3.5zM15 4.239l-6.5 2.6v7.922l6.5-2.6V4.24zM7.5 14.762V6.838L1 4.239v7.923z'/%3E%3C/svg%3E";

// Opening animation state
const showOverlay = ref(false);
const selectedPkg = ref<CloudPackage | null>(null);
const revealedSticker = ref<OpenedPackage | null>(null);
const openError = ref<string | null>(null);

// Template refs for GSAP
const overlayRef = ref<HTMLElement | null>(null);
const packageCardRef = ref<HTMLElement | null>(null);
const stickerRevealRef = ref<HTMLElement | null>(null);
const particlesRef = ref<HTMLElement | null>(null);

const hasAwards = computed(() => cloudAwards.value.length > 0);

// Album state machine: packages can only be opened while the album can still be filled.
const albumState = computed(() =>
  albumStore.selectedAlbum?.alb_cli_code === albumId.value ? albumStore.selectedAlbum : null,
);
const canFill = computed(() => canFillAlbum(albumControl(albumState.value)));

// GSAP timeline reference for cleanup
let openTimeline: gsap.core.Timeline | null = null;

function handlePackageClick(pkg: CloudPackage) {
  if (!hasAwards.value || openingPackage.value) return;
  selectedPkg.value = pkg;
  revealedSticker.value = null;
  openError.value = null;
  showOverlay.value = true;

  nextTick(() => {
    playOpenAnimation(pkg);
  });
}

async function playOpenAnimation(pkg: CloudPackage) {
  openTimeline = gsap.timeline();

  // Fade in overlay
  openTimeline.fromTo(
    overlayRef.value,
    { opacity: 0 },
    { opacity: 1, duration: 0.3, ease: "power2.out" },
  );

  // Package card enters with scale + bounce
  openTimeline.fromTo(
    packageCardRef.value,
    { scale: 0.3, opacity: 0, rotateY: 0 },
    { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(1.7)" },
    "-=0.1",
  );

  // Shake/wiggle the package before opening
  openTimeline.to(packageCardRef.value, {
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

  // Call API during the animation pause
  const result = await albumStore.openCloudPackage(albumId.value, pkg);

  if (!result) {
    openError.value = albumStore.errorCloud || "Failed to open package";
    // Shake to indicate error then fade out
    openTimeline.to(packageCardRef.value, {
      keyframes: [
        { x: -10, duration: 0.05 },
        { x: 10, duration: 0.05 },
        { x: -10, duration: 0.05 },
        { x: 10, duration: 0.05 },
        { x: 0, duration: 0.05 },
      ],
    });
    return;
  }

  revealedSticker.value = result;

  // "Open" the package — flip and scale down
  openTimeline.to(packageCardRef.value, {
    rotateY: 90,
    scale: 0.8,
    opacity: 0,
    duration: 0.4,
    ease: "power2.in",
  });

  // Wait for next tick so the sticker element is rendered
  await nextTick();

  // Burst particles
  if (particlesRef.value) {
    const particles = particlesRef.value.querySelectorAll(".particle");
    openTimeline.fromTo(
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

  // Reveal sticker with flip from the other side
  openTimeline.fromTo(
    stickerRevealRef.value,
    { rotateY: -90, scale: 0.5, opacity: 0 },
    { rotateY: 0, scale: 1, opacity: 1, duration: 0.6, ease: "back.out(1.4)" },
    "-=0.6",
  );
}

function closeOverlay() {
  const hadReveal = !!revealedSticker.value;
  if (openTimeline) {
    openTimeline.kill();
    openTimeline = null;
  }
  gsap.to(overlayRef.value, {
    opacity: 0,
    duration: 0.25,
    ease: "power2.in",
    onComplete: () => {
      showOverlay.value = false;
      selectedPkg.value = null;
      revealedSticker.value = null;
      openError.value = null;
      if (hadReveal) {
        albumStore.fetchCloudPackages(albumId.value);
        albumStore.fetchCloudAwards(albumId.value);
      }
    },
  });
}

function loadCloud(id: string) {
  if (albumState.value && !canFill.value) return;
  albumStore.fetchCloudPackages(id);
  albumStore.fetchCloudAwards(id);
}

onMounted(() => {
  loadCloud(albumId.value);
});

watch(albumId, (newId) => {
  if (newId) loadCloud(newId);
});

// Album detail may resolve after mount (router preloads it without awaiting): load once known.
watch(canFill, (allowed) => {
  if (allowed && cloudPackages.value.length === 0) loadCloud(albumId.value);
});

onBeforeUnmount(() => {
  if (openTimeline) {
    openTimeline.kill();
    openTimeline = null;
  }
});
</script>

<template>
  <LandingPage>
    <div class="flex flex-col lg:flex-row items-stretch justify-between min-h-[60vh]">
      <div class="lg:order-2 self-stretch w-full lg:w-auto">
        <VerticalMenu />
      </div>

      <div class="flex-1 w-full lg:order-1 p-4 sm:p-6 md:p-8">
        <div class="flex items-center justify-center gap-3 mb-6">
          <h1 :class="[themeColors.heading, 'text-2xl sm:text-3xl font-bold']">
            Cloud ({{ cloudAwardsCount }})
          </h1>
          <button
            v-if="!albumState || canFill"
            :disabled="loadingCloud"
            class="p-2 rounded-full transition-colors"
            :class="
              theme === 'dark'
                ? 'bg-white/10 text-white hover:bg-white/20 disabled:opacity-40'
                : 'bg-[#167a76] text-white hover:bg-[#125e5b] disabled:opacity-40'
            "
            @click="albumStore.shuffleCloudPackages(albumId)"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="currentColor"
              class="w-5 h-5"
              :class="{ 'animate-spin': loadingCloud }"
              viewBox="0 0 16 16"
            >
              <path
                fill-rule="evenodd"
                d="M8 3a5 5 0 1 0 4.546 2.914.5.5 0 0 1 .908-.417A6 6 0 1 1 8 2z"
              />
              <path
                d="M8 4.466V.534a.25.25 0 0 1 .41-.192l2.36 1.966c.12.1.12.284 0 .384L8.41 4.658A.25.25 0 0 1 8 4.466"
              />
            </svg>
          </button>
        </div>

        <!-- Album state doesn't allow opening packages -->
        <div v-if="albumState && !canFill" class="text-center py-16">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            class="w-16 h-16 mx-auto mb-4 opacity-30"
            :class="themeColors.body"
            viewBox="0 0 16 16"
          >
            <path d="M11.473 9a4.5 4.5 0 0 0-8.72-.99A3 3 0 0 0 3 14h8.5a2.5 2.5 0 1 0-.027-5" />
            <path
              d="M14.544 9.772a3.5 3.5 0 0 0-2.225-1.676 5.5 5.5 0 0 0-6.337-4.002 4.002 4.002 0 0 1 7.392.91 2.5 2.5 0 0 1 1.17 4.769z"
            />
          </svg>
          <p :class="[themeColors.body, 'text-lg']">This album is read-only right now.</p>
        </div>

        <!-- Loading -->
        <div v-else-if="loadingCloud" class="flex flex-col items-center justify-center py-16 gap-4">
          <div
            class="w-12 h-12 rounded-full border-4 border-t-transparent animate-spin"
            :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
          ></div>
          <p :class="themeColors.body">Loading packages...</p>
        </div>

        <!-- Error -->
        <div v-else-if="errorCloud" class="text-center py-16">
          <p class="text-red-500 text-lg">{{ errorCloud }}</p>
          <button
            class="mt-4 px-6 py-2 rounded-full font-medium transition-colors"
            :class="
              theme === 'dark'
                ? 'bg-white/10 text-white hover:bg-white/20'
                : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
            "
            @click="albumStore.fetchCloudPackages(albumId)"
          >
            Retry
          </button>
        </div>

        <!-- Empty -->
        <div v-else-if="cloudPackages.length === 0" class="text-center py-16">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            class="w-16 h-16 mx-auto mb-4 opacity-30"
            :class="themeColors.body"
            viewBox="0 0 16 16"
          >
            <path d="M11.473 9a4.5 4.5 0 0 0-8.72-.99A3 3 0 0 0 3 14h8.5a2.5 2.5 0 1 0-.027-5" />
            <path
              d="M14.544 9.772a3.5 3.5 0 0 0-2.225-1.676 5.5 5.5 0 0 0-6.337-4.002 4.002 4.002 0 0 1 7.392.91 2.5 2.5 0 0 1 1.17 4.769z"
            />
          </svg>
          <p :class="[themeColors.body, 'text-lg']">No packages available.</p>
        </div>

        <!-- Package list -->
        <div
          v-else
          class="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6 w-full sm:w-[80%] lg:w-[60%] mx-auto max-h-[calc(100vh-14rem)] overflow-y-auto p-1"
        >
          <StickerCard
            v-for="pkg in cloudPackages"
            :key="pkg.alb_uni_pkidp"
            :src="pkg.package_image_url"
            :fallback="defaultPackageImage"
            alt="Package"
            :disabled="!hasAwards"
            @click="handlePackageClick(pkg)"
          />
        </div>

        <!-- No awards hint -->
        <p
          v-if="!loadingCloud && !errorCloud && cloudPackages.length > 0 && !hasAwards"
          :class="[themeColors.body, 'text-center mt-4 text-sm opacity-70']"
        >
          No awards available to open packages.
        </p>
      </div>
    </div>

    <!-- Package Opening Overlay -->
    <Teleport to="body">
      <div
        v-if="showOverlay"
        ref="overlayRef"
        class="fixed inset-0 z-50 flex items-center justify-center"
        style="perspective: 800px"
        @click.self="!openingPackage && closeOverlay()"
      >
        <!-- Backdrop -->
        <div class="absolute inset-0 bg-black/70 backdrop-blur-sm"></div>

        <!-- Particles burst -->
        <div ref="particlesRef" class="absolute inset-0 pointer-events-none overflow-hidden">
          <div
            v-for="i in 12"
            :key="i"
            class="particle absolute left-1/2 top-1/2 w-3 h-3 rounded-full"
            :style="{
              background: i % 3 === 0 ? '#0d5956' : i % 3 === 1 ? '#167a76' : '#fbbf24',
              transform: `translate(-50%, -50%) translate(${Math.cos((i * Math.PI * 2) / 12) * 120}px, ${Math.sin((i * Math.PI * 2) / 12) * 120}px)`,
            }"
          ></div>
        </div>

        <!-- Package card (before reveal) -->
        <div
          v-if="selectedPkg && !revealedSticker"
          ref="packageCardRef"
          class="relative z-10 w-52 h-64 sm:w-60 sm:h-72 rounded-2xl overflow-hidden shadow-2xl"
          :class="themeColors.albumCard"
          style="transform-style: preserve-3d"
        >
          <AuthImg
            :src="selectedPkg.package_image_url"
            :fallback="defaultPackageImage"
            alt="Package"
            class="w-full h-full object-cover"
          />
          <!-- Opening spinner -->
          <div
            v-if="openingPackage"
            class="absolute inset-0 flex items-center justify-center bg-black/40"
          >
            <div
              class="w-10 h-10 rounded-full border-4 border-white border-t-transparent animate-spin"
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
            class="w-52 h-64 sm:w-60 sm:h-72 rounded-2xl overflow-hidden shadow-2xl ring-4 ring-amber-400/60"
          >
            <AuthImg
              :src="revealedSticker.full_image_url"
              :fallback="defaultPackageImage"
              alt="Sticker"
              class="w-full h-full object-cover"
            />
          </div>
          <button
            class="px-8 py-2.5 rounded-full font-semibold text-white transition-colors shadow-lg"
            :class="
              theme === 'dark' ? 'bg-white/20 hover:bg-white/30' : 'bg-[#167a76] hover:bg-[#125e5b]'
            "
            @click="closeOverlay"
          >
            Close
          </button>
        </div>

        <!-- Error state in overlay -->
        <div
          v-if="openError && !revealedSticker"
          class="relative z-10 flex flex-col items-center gap-4 mt-4"
        >
          <p class="text-red-400 text-sm font-medium">{{ openError }}</p>
          <button
            class="px-8 py-2.5 rounded-full font-semibold text-white transition-colors shadow-lg"
            :class="
              theme === 'dark' ? 'bg-white/20 hover:bg-white/30' : 'bg-[#167a76] hover:bg-[#125e5b]'
            "
            @click="closeOverlay"
          >
            Close
          </button>
        </div>
      </div>
    </Teleport>
  </LandingPage>
</template>
