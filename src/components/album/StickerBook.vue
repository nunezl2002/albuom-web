<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, inject, watch, type Ref } from "vue";
import gsap from "gsap";
import { getStickerImageUrl, type AlbumPage, type Sticker } from "@/stores/album";
import type { ThemeMode } from "@/theme/colors";
import { fetchAuthImageUrl } from "@/composables/useAuthImage";
import AuthImg from "@/components/ui/AuthImg.vue";

const FLIP_DURATION = 0.8;
const FLIP_EASE = "power3.inOut";
const LG_BREAKPOINT = 1024;

const props = defineProps<{
  pages: AlbumPage[];
  coverImage: string;
  backCoverImage: string;
  albumName: string;
  backgroundImage: string;
}>();

const emit = defineEmits<{
  stickerClick: [sticker: Sticker];
}>();

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));

const bookEl = ref<HTMLElement | null>(null);
const bookWrapper = ref<HTMLElement | null>(null);
const currentPage = ref(0);
const isAnimating = ref(false);

// --- Responsive ---

const isMobile = ref(false);
const mobileShowLeft = ref(false);

function checkMobile() {
  const was = isMobile.value;
  isMobile.value = window.innerWidth < LG_BREAKPOINT;
  if (was !== isMobile.value) {
    mobileShowLeft.value = false;
    animateBookPosition(true);
  }
}

// --- Leaves ---

type LeafFace = AlbumPage | "cover" | "backcover" | "empty";

const leaves = computed(() => {
  const p = props.pages;
  const result: { front: LeafFace; back: LeafFace }[] = [
    { front: "cover", back: p[0] ?? "empty" },
  ];

  for (let i = 1; i < p.length; i += 2) {
    result.push({ front: p[i] ?? "empty", back: p[i + 1] ?? "empty" });
  }

  if (p.length > 0 && p.length % 2 === 0) {
    result[result.length - 1]!.back = "backcover";
  } else {
    result.push({ front: "empty", back: "backcover" });
  }

  return result;
});

const totalLeaves = computed(() => leaves.value.length);

const pageIndicator = computed(() => {
  const cp = currentPage.value;
  if (cp <= 0) return "Cover";
  if (cp >= totalLeaves.value) return "Back Cover";

  if (isMobile.value) {
    const pageNum = mobileShowLeft.value
      ? (cp - 1) * 2 + 1
      : Math.min((cp - 1) * 2 + 2, props.pages.length);
    return `Page ${pageNum} of ${props.pages.length}`;
  }

  const left = (cp - 1) * 2 + 1;
  const right = Math.min(left + 1, props.pages.length);
  return `Page ${left}–${right} of ${props.pages.length}`;
});

const prevDisabled = computed(() => isAnimating.value || currentPage.value <= 0);
const nextDisabled = computed(() => isAnimating.value || currentPage.value >= totalLeaves.value);

function isPage(val: LeafFace): val is AlbumPage {
  return typeof val === "object" && val !== null;
}

// --- Background image resolution ---

const bgBlobUrls = ref<Record<string, string>>({});

function getPageBackgroundSrc(page: AlbumPage): string {
  return page.background_image_url || props.backgroundImage;
}

function getPageBackgroundStyle(page: AlbumPage): Record<string, string> {
  const url = bgBlobUrls.value[getPageBackgroundSrc(page)];
  if (!url) return {};
  return { backgroundImage: `url(${url})`, backgroundSize: "cover", backgroundPosition: "center" };
}

async function resolveBackgroundUrls() {
  const urls = new Set<string>();
  for (const page of props.pages) {
    urls.add(getPageBackgroundSrc(page));
  }
  for (const url of urls) {
    if (!bgBlobUrls.value[url]) {
      fetchAuthImageUrl(url).then((blob) => {
        bgBlobUrls.value = { ...bgBlobUrls.value, [url]: blob };
      }).catch(() => {});
    }
  }
}

watch(() => props.pages, resolveBackgroundUrls, { immediate: true });

// --- DOM helpers ---

function getLeafEl(index: number): HTMLElement | null {
  return bookEl.value?.querySelector(`[data-leaf="${index}"]`) ?? null;
}

// --- Z-index & visibility ---

function updateZIndices() {
  const n = totalLeaves.value;
  const cp = currentPage.value;

  for (let i = 0; i < n; i++) {
    const leaf = getLeafEl(i);
    if (!leaf) continue;

    leaf.style.zIndex = String(i < cp ? i + 1 : (n - i) + n);
    const isActiveSpread = (cp > 0 && i === cp - 1) || i === cp;
    leaf.style.visibility = isActiveSpread ? "visible" : "hidden";
  }
}

function showLeavesForFlip(leafIdx: number) {
  const min = Math.max(0, leafIdx - 1);
  const max = Math.min(totalLeaves.value - 1, leafIdx + 1);
  for (let i = min; i <= max; i++) {
    const leaf = getLeafEl(i);
    if (leaf) leaf.style.visibility = "visible";
  }
}

// --- Flip shadow ---

function updateFlipShadow(leaf: HTMLElement, progress: number) {
  const shadow = leaf.querySelector(".leaf-shadow") as HTMLElement | null;
  if (shadow) {
    shadow.style.opacity = String(Math.sin(progress * Math.PI) * 0.4);
  }
}

// --- Flip animations ---

function doFlipForward(onDone: () => void) {
  const leafIdx = currentPage.value;
  const leaf = getLeafEl(leafIdx);
  if (!leaf) {
    currentPage.value++;
    onDone();
    return;
  }

  showLeavesForFlip(leafIdx);
  leaf.style.zIndex = String(totalLeaves.value * 2 + 1);

  gsap.to(leaf, {
    rotateY: -180,
    duration: FLIP_DURATION,
    ease: FLIP_EASE,
    onUpdate() {
      updateFlipShadow(leaf, this.progress());
    },
    onComplete() {
      currentPage.value++;
      updateZIndices();
      onDone();
    },
  });
}

function doFlipBackward(onDone: () => void) {
  const leafIdx = currentPage.value - 1;
  const leaf = getLeafEl(leafIdx);
  if (!leaf) {
    currentPage.value--;
    onDone();
    return;
  }

  showLeavesForFlip(leafIdx);
  leaf.style.zIndex = String(totalLeaves.value * 2 + 1);

  gsap.to(leaf, {
    rotateY: 0,
    duration: FLIP_DURATION,
    ease: FLIP_EASE,
    onUpdate() {
      updateFlipShadow(leaf, this.progress());
    },
    onComplete() {
      currentPage.value--;
      updateZIndices();
      onDone();
    },
  });
}

function flipForward() {
  if (isAnimating.value || currentPage.value >= totalLeaves.value) return;

  // Mobile: if viewing left page, pan to right page (no flip)
  if (isMobile.value && mobileShowLeft.value) {
    isAnimating.value = true;
    mobileShowLeft.value = false;
    animateBookPosition(false, () => {
      isAnimating.value = false;
    });
    return;
  }

  // Flip leaf forward
  isAnimating.value = true;
  doFlipForward(() => {
    if (isMobile.value && currentPage.value < totalLeaves.value) {
      mobileShowLeft.value = true;
    }
    animateBookPosition();
    isAnimating.value = false;
  });
}

function flipBackward() {
  if (isAnimating.value || currentPage.value <= 0) return;

  // Mobile: if viewing right page, pan to left page (no flip)
  if (isMobile.value && !mobileShowLeft.value && currentPage.value < totalLeaves.value) {
    isAnimating.value = true;
    mobileShowLeft.value = true;
    animateBookPosition(false, () => {
      isAnimating.value = false;
    });
    return;
  }

  // Flip leaf backward
  isAnimating.value = true;
  mobileShowLeft.value = false;
  doFlipBackward(() => {
    animateBookPosition();
    isAnimating.value = false;
  });
}

// --- Book centering ---
// Desktop: closed → 0%, open spread → 50%, fully flipped → 100%
// Mobile:  cover/right page → 0%, left page/back cover → 100%

function animateBookPosition(instant = false, onComplete?: () => void) {
  if (!bookWrapper.value) return;

  let translateX: number;
  if (currentPage.value <= 0) {
    translateX = 0;
  } else if (currentPage.value >= totalLeaves.value) {
    translateX = 100;
  } else if (isMobile.value) {
    translateX = mobileShowLeft.value ? 100 : 0;
  } else {
    translateX = 50;
  }

  if (instant) {
    gsap.set(bookWrapper.value, { x: `${translateX}%` });
    onComplete?.();
  } else {
    gsap.to(bookWrapper.value, {
      x: `${translateX}%`,
      duration: FLIP_DURATION,
      ease: FLIP_EASE,
      onComplete,
    });
  }
}

// --- Keyboard navigation ---

function handleKeydown(e: KeyboardEvent) {
  if (e.key === "ArrowRight" || e.key === "ArrowDown") {
    e.preventDefault();
    flipForward();
  } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
    e.preventDefault();
    flipBackward();
  }
}

// --- Lifecycle ---

onMounted(() => {
  checkMobile();
  window.addEventListener("keydown", handleKeydown);
  window.addEventListener("resize", checkMobile);
  updateZIndices();
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleKeydown);
  window.removeEventListener("resize", checkMobile);
  if (bookEl.value) gsap.killTweensOf(bookEl.value.querySelectorAll(".leaf"));
  if (bookWrapper.value) gsap.killTweensOf(bookWrapper.value);
});

// Expose navigation controls so the parent can render Prev/Next outside the book.
defineExpose({
  flipForward,
  flipBackward,
  pageIndicator,
  prevDisabled,
  nextDisabled,
});
</script>

<template>
  <div class="flex flex-col items-center gap-4 w-full h-full select-none">
    <!-- Book Scene -->
    <div class="book-scene w-full flex-1 flex justify-center overflow-x-clip lg:overflow-x-visible">
      <div ref="bookWrapper" class="w-full max-w-full lg:max-w-[40%]">
        <div
          ref="bookEl"
          class="book relative w-full h-full"
          :style="{
            transformStyle: 'preserve-3d',
            perspective: '1800px',
            aspectRatio: '6/7',
          }"
        >
          <!-- Each Leaf -->
          <div
            v-for="(leaf, idx) in leaves"
            :key="idx"
            :data-leaf="idx"
            class="leaf absolute inset-0"
            :style="{ transformStyle: 'preserve-3d', transformOrigin: 'left center' }"
          >
            <!-- Front Face -->
            <div
              class="leaf-face leaf-front absolute inset-0 overflow-hidden"
              :class="leaf.front !== 'empty' ? 'rounded-r-lg' : ''"
              :style="{
                backfaceVisibility: 'hidden',
                pointerEvents: idx >= currentPage ? 'auto' : 'none',
              }"
            >
              <!-- COVER -->
              <template v-if="leaf.front === 'cover'">
                <div
                  class="w-full h-full relative rounded-r-lg overflow-hidden cursor-pointer bg-white"
                  @click="flipForward"
                >
                  <AuthImg
                    :src="coverImage"
                    :alt="albumName"
                    class="w-full h-full object-cover"
                  />
                  <div
                    class="absolute left-0 top-0 bottom-0 w-3 sm:w-5 z-10"
                    :class="theme === 'dark' ? 'bg-stone-800' : 'bg-[#0a4644]'"
                  >
                    <div class="absolute inset-0 bg-gradient-to-r from-black/40 to-transparent"></div>
                  </div>
                  <div class="absolute right-0 top-1 bottom-1 w-1 sm:w-1.5 flex flex-col gap-px z-10">
                    <div
                      v-for="i in 10"
                      :key="i"
                      class="flex-1"
                      :class="theme === 'dark' ? 'bg-stone-400/60' : 'bg-stone-200'"
                    ></div>
                  </div>
                  <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent">
                    <div class="absolute bottom-0 left-0 right-0 p-4 sm:p-6">
                      <h2 class="text-white text-lg sm:text-2xl font-bold drop-shadow-lg leading-tight">
                        {{ albumName }}
                      </h2>
                      <p class="text-white/60 text-xs sm:text-sm mt-1.5">
                        Tap or press &rarr; to open
                      </p>
                    </div>
                  </div>
                </div>
              </template>

              <!-- STICKER PAGE (front) -->
              <template v-else-if="isPage(leaf.front)">
                <div
                  class="w-full h-full relative overflow-y-auto scrollbar-hide bg-white flex flex-col"
                  :style="getPageBackgroundStyle(leaf.front)"
                >
                  <div
                    class="absolute inset-0 pointer-events-none opacity-30"
                    :class="theme === 'dark' ? '' : 'bg-[radial-gradient(circle_at_30%_20%,rgba(0,0,0,0.03),transparent_50%)]'"
                  ></div>
                  <div
                    class="absolute left-0 top-0 bottom-0 w-8 sm:w-12 pointer-events-none z-10"
                    :class="
                      theme === 'dark'
                        ? 'bg-gradient-to-r from-black/30 to-transparent'
                        : 'bg-gradient-to-r from-stone-400/20 to-transparent'
                    "
                  ></div>
                  <div
                    class="absolute top-2 right-3 text-[10px] sm:text-xs font-mono z-10"
                    :class="theme === 'dark' ? 'text-stone-600' : 'text-stone-400'"
                  >
                    {{ leaf.front.alb_fot_page }}
                  </div>
                  <div class="relative z-10 m-auto w-full p-3 pl-5 sm:p-4 sm:pl-8 py-7 sm:py-8">
                    <div class="flex flex-wrap justify-center gap-1.5 sm:gap-2">
                      <div
                        v-for="sticker in leaf.front.stickers"
                        :key="sticker.alb_fot_code"
                        class="group cursor-pointer w-[28%] sm:w-[21%]"
                        @click.stop="emit('stickerClick', sticker)"
                      >
                        <div
                          class="relative aspect-4/5 rounded-md sm:rounded-lg overflow-hidden border transition-all"
                          :class="
                            theme === 'dark'
                              ? 'border-stone-700 hover:border-teal-500/60 bg-stone-800/60'
                              : 'border-stone-300/80 hover:border-[#167a76]/60 bg-white/70 shadow-sm hover:shadow-md'
                          "
                        >
                          <AuthImg
                            :src="getStickerImageUrl(sticker)"
                            :alt="sticker.alb_fot_tit"
                            class="w-full h-full object-cover"
                          />
                          <span
                            class="absolute bottom-0.5 right-0.5 text-[8px] sm:text-[9px] font-mono px-1 rounded"
                            :class="
                              theme === 'dark'
                                ? 'bg-black/60 text-stone-300'
                                : 'bg-white/80 text-stone-500'
                            "
                          >
                            {{ sticker.alb_fot_code }}
                          </span>
                        </div>
                        <p
                          class="text-center text-[8px] sm:text-[10px] mt-0.5 leading-tight font-medium truncate"
                          :class="theme === 'dark' ? 'text-stone-500' : 'text-stone-400'"
                        >
                          {{ sticker.alb_fot_tit }}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </template>

              <!-- EMPTY -->
              <template v-else>
                <div class="w-full h-full bg-white"></div>
              </template>
            </div>

            <!-- Back Face -->
            <div
              class="leaf-face leaf-back absolute inset-0 overflow-hidden"
              :style="{
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
                pointerEvents: idx < currentPage ? 'auto' : 'none',
              }"
            >
              <!-- BACK COVER -->
              <template v-if="leaf.back === 'backcover'">
                <div
                  class="w-full h-full relative rounded-l-lg overflow-hidden cursor-pointer bg-white"
                  @click="flipBackward"
                >
                  <AuthImg
                    :src="backCoverImage"
                    :alt="albumName"
                    class="w-full h-full object-cover"
                  />
                  <div
                    class="absolute right-0 top-0 bottom-0 w-3 sm:w-5 z-10"
                    :class="theme === 'dark' ? 'bg-stone-800' : 'bg-[#0a4644]'"
                  >
                    <div class="absolute inset-0 bg-gradient-to-l from-black/40 to-transparent"></div>
                  </div>
                  <div
                    class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-6"
                  >
                    <p class="text-white/60 text-sm">&larr; Go back</p>
                  </div>
                </div>
              </template>

              <!-- STICKER PAGE (back) -->
              <template v-else-if="isPage(leaf.back)">
                <div
                  class="w-full h-full relative overflow-y-auto scrollbar-hide bg-white flex flex-col"
                  :style="getPageBackgroundStyle(leaf.back)"
                >
                  <div
                    class="absolute inset-0 pointer-events-none opacity-30"
                    :class="theme === 'dark' ? '' : 'bg-[radial-gradient(circle_at_70%_20%,rgba(0,0,0,0.03),transparent_50%)]'"
                  ></div>
                  <div
                    class="absolute right-0 top-0 bottom-0 w-8 sm:w-12 pointer-events-none z-10"
                    :class="
                      theme === 'dark'
                        ? 'bg-gradient-to-l from-black/30 to-transparent'
                        : 'bg-gradient-to-l from-stone-400/20 to-transparent'
                    "
                  ></div>
                  <div
                    class="absolute top-2 left-3 text-[10px] sm:text-xs font-mono z-10"
                    :class="theme === 'dark' ? 'text-stone-600' : 'text-stone-400'"
                  >
                    {{ leaf.back.alb_fot_page }}
                  </div>
                  <div class="relative z-10 m-auto w-full p-3 pr-5 sm:p-4 sm:pr-8 py-7 sm:py-8">
                    <div class="flex flex-wrap justify-center gap-1.5 sm:gap-2">
                      <div
                        v-for="sticker in leaf.back.stickers"
                        :key="sticker.alb_fot_code"
                        class="group cursor-pointer w-[28%] sm:w-[21%]"
                        @click.stop="emit('stickerClick', sticker)"
                      >
                        <div
                          class="relative aspect-4/5 rounded-md sm:rounded-lg overflow-hidden border transition-all"
                          :class="
                            theme === 'dark'
                              ? 'border-stone-700 hover:border-teal-500/60 bg-stone-800/60'
                              : 'border-stone-300/80 hover:border-[#167a76]/60 bg-white/70 shadow-sm hover:shadow-md'
                          "
                        >
                          <AuthImg
                            :src="getStickerImageUrl(sticker)"
                            :alt="sticker.alb_fot_tit"
                            class="w-full h-full object-cover"
                          />
                          <span
                            class="absolute bottom-0.5 right-0.5 text-[8px] sm:text-[9px] font-mono px-1 rounded"
                            :class="
                              theme === 'dark'
                                ? 'bg-black/60 text-stone-300'
                                : 'bg-white/80 text-stone-500'
                            "
                          >
                            {{ sticker.alb_fot_code }}
                          </span>
                        </div>
                        <p
                          class="text-center text-[8px] sm:text-[10px] mt-0.5 leading-tight font-medium truncate"
                          :class="theme === 'dark' ? 'text-stone-500' : 'text-stone-400'"
                        >
                          {{ sticker.alb_fot_tit }}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </template>

              <!-- EMPTY -->
              <template v-else>
                <div class="w-full h-full bg-white"></div>
              </template>
            </div>

            <!-- Flip shadow overlay -->
            <div
              class="leaf-shadow absolute inset-0 pointer-events-none opacity-0 bg-black/30 rounded-r-lg"
            ></div>
          </div>

          <!-- Book base shadow -->
          <div
            class="absolute -bottom-2 sm:-bottom-3 left-2 right-2 h-4 sm:h-6 rounded-full blur-lg sm:blur-xl -z-10"
            :class="theme === 'dark' ? 'bg-black/50' : 'bg-stone-400/40'"
          ></div>
        </div>
      </div>
    </div>
  </div>
</template>
