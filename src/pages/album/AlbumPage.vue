<script setup lang="ts">
import { computed, inject, onMounted, ref, watch, type Ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { storeToRefs } from "pinia";
import {
  useAlbumStore,
  getAlbumPages,
  getStickerDescription,
  getStickerImageUrl,
  type Sticker,
} from "@/stores/album";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import { fetchAuthImageUrl } from "@/composables/useAuthImage";
import AuthImg from "@/components/ui/AuthImg.vue";
import LandingPage from "@/pages/public/LandingPage.vue";
import VerticalMenu from "@/components/layout/VerticalMenu.vue";
import StickerBook from "@/components/album/StickerBook.vue";
import { useAuthStore } from "@/stores/auth";

const route = useRoute();
const router = useRouter();
const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));

const authStore = useAuthStore();
const albumStore = useAlbumStore();
const { albumDetail, loadingDetail, errorDetail, selectedAlbum } = storeToRefs(albumStore);

const selectedSticker = ref<Sticker | null>(null);
const bookRef = ref<InstanceType<typeof StickerBook> | null>(null);

const pages = computed(() => (albumDetail.value ? getAlbumPages(albumDetail.value) : []));

const albumName = computed(
  () => albumDetail.value?.alb_cli_name ?? selectedAlbum.value?.alb_cli_name ?? "",
);

function preloadImage(src: string): Promise<void> {
  return fetchAuthImageUrl(src).then(() => {}).catch(() => {});
}

function preloadCriticalImages() {
  if (!albumDetail.value) return;

  const urls: string[] = [
    albumDetail.value.front_page_image_url,
    albumDetail.value.back_cover_image_url,
  ];

  const albumPages = getAlbumPages(albumDetail.value);
  for (const page of albumPages.slice(0, 2)) {
    for (const sticker of page.stickers ?? []) {
      urls.push(getStickerImageUrl(sticker));
    }
  }

  urls.filter(Boolean).forEach(preloadImage);
}

function openSticker(sticker: Sticker) {
  selectedSticker.value = sticker;
}

function closeSticker() {
  selectedSticker.value = null;
}

onMounted(() => {
  const id = route.params.id as string;
  // Skip fetch when the detail was already loaded (e.g. validated with password from the list)
  if (albumDetail.value?.alb_cli_code === id) return;
  albumStore.fetchAlbumDetail(id);
});

watch(
  () => route.params.id,
  (newId, oldId) => {
    if (!newId || newId === oldId) return;
    selectedSticker.value = null;
    if (albumDetail.value?.alb_cli_code === newId) return;
    albumStore.fetchAlbumDetail(newId as string);
  },
);

watch(albumDetail, (detail) => {
  if (detail) preloadCriticalImages();
});
</script>

<template>
  <LandingPage>
    <div :class="['flex flex-col lg:flex-row items-stretch min-h-[60vh]', authStore.user ? 'justify-between' : 'justify-center']">
      <div v-if="authStore.user" class="lg:order-2 self-stretch w-full lg:w-auto">
        <VerticalMenu />
      </div>

      <div class="flex-1 w-full lg:order-1 p-2 sm:p-4 md:p-6">
        <div class="mb-4 relative flex items-center justify-center min-h-[40px]">
          <button
            class="absolute left-0 inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors"
            :class="
              theme === 'dark'
                ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            "
            @click="router.push('/')"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
            Go out
          </button>

          <!-- Book navigation (centered in the row) -->
          <div v-if="albumDetail && !loadingDetail" class="flex items-center gap-2 sm:gap-3">
            <button
              :disabled="bookRef?.prevDisabled"
              class="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              :class="
                theme === 'dark'
                  ? 'bg-white/10 text-stone-200 hover:bg-white/15'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              "
              @click="bookRef?.flipBackward()"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
              Prev
            </button>

            <span
              class="text-sm font-medium px-1"
              :class="theme === 'dark' ? 'text-stone-400' : 'text-stone-500'"
            >
              {{ bookRef?.pageIndicator }}
            </span>

            <button
              :disabled="bookRef?.nextDisabled"
              class="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              :class="
                theme === 'dark'
                  ? 'bg-white/10 text-stone-200 hover:bg-white/15'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              "
              @click="bookRef?.flipForward()"
            >
              Next
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>
            </button>
          </div>
        </div>

        <!-- Loading (API fetch) -->
        <div v-if="loadingDetail" class="flex flex-col items-center justify-center py-16 gap-4">
          <div
            class="w-12 h-12 rounded-full border-4 border-t-transparent animate-spin"
            :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
          ></div>
          <p :class="themeColors.body">Loading album...</p>
        </div>

        <!-- Error -->
        <div v-else-if="errorDetail" class="text-center py-16">
          <p class="text-red-500 text-lg">{{ errorDetail }}</p>
          <button
            class="mt-4 px-6 py-2 rounded-full font-medium transition-colors"
            :class="
              theme === 'dark'
                ? 'bg-white/10 text-white hover:bg-white/20'
                : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
            "
            @click="albumStore.fetchAlbumDetail(($route.params.id as string))"
          >
            Retry
          </button>
        </div>

        <!-- Album Book -->
        <div v-else-if="albumDetail" class="w-full py-4">
          <StickerBook
            ref="bookRef"
            :pages="pages"
            :cover-image="albumDetail.front_page_image_url"
            :back-cover-image="albumDetail.back_cover_image_url"
            :album-name="albumName"
            :background-image="albumDetail.background_image_url"
            @sticker-click="openSticker"
          />
        </div>

        <!-- No album -->
        <div v-else class="text-center py-16">
          <p :class="themeColors.body">Album not found.</p>
        </div>
      </div>
    </div>

    <!-- Sticker Detail Modal -->
    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="selectedSticker"
          class="fixed inset-0 z-[100] flex items-center justify-center p-4"
          @click.self="closeSticker"
        >
          <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="closeSticker"></div>
          <div
            class="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl"
            :class="
              theme === 'dark'
                ? 'bg-stone-900 text-stone-100'
                : 'bg-white text-stone-900'
            "
          >
            <button
              class="absolute top-4 right-4 z-10 p-2 rounded-full transition-colors"
              :class="
                theme === 'dark'
                  ? 'bg-white/10 text-white hover:bg-white/20'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              "
              @click="closeSticker"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>

            <div class="flex flex-col sm:flex-row">
              <div
                class="w-full sm:w-1/2 aspect-square shrink-0 overflow-hidden rounded-t-2xl sm:rounded-t-none sm:rounded-l-2xl"
                :class="theme === 'dark' ? 'bg-white/5' : 'bg-stone-50'"
              >
                <AuthImg
                  :src="selectedSticker.full_image_url"
                  :alt="selectedSticker.alb_fot_tit"
                  class="w-full h-full object-contain"
                />
              </div>

              <div class="flex-1 flex flex-col items-center justify-center text-center gap-4 p-6">
                <h2 class="text-xl sm:text-2xl font-bold" :class="themeColors.heading">
                  {{ selectedSticker.alb_fot_tit }}
                </h2>
                <span
                  class="text-xs font-mono px-2 py-1 rounded-full"
                  :class="
                    theme === 'dark'
                      ? 'bg-white/10 text-stone-400'
                      : 'bg-stone-100 text-stone-500'
                  "
                >
                  #{{ selectedSticker.alb_fot_code }}
                </span>
                <p
                  class="text-sm leading-relaxed"
                  :class="themeColors.body"
                >
                  {{ getStickerDescription(selectedSticker) }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </LandingPage>
</template>
