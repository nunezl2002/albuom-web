<script setup lang="ts">
import { computed, inject, onMounted, reactive, ref, watch, type Ref } from "vue";
import { useRoute } from "vue-router";
import { storeToRefs } from "pinia";
import { useAlbumStore, albumControl, canFillAlbum, type WallSticker } from "@/stores/album";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import LandingPage from "@/pages/public/LandingPage.vue";
import VerticalMenu from "@/components/layout/VerticalMenu.vue";
import StickerCard from "@/components/album/StickerCard.vue";

const route = useRoute();
const albumId = computed(() => route.params.id as string);

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));

const albumStore = useAlbumStore();
const {
  wallStickers,
  wallPagination,
  loadingWall,
  errorWall,
  availableStickers,
  availableStickersPagination,
  loadingAvailableStickers,
} = storeToRefs(albumStore);

const currentPage = ref(1);
const removingStickers = reactive(new Set<string>());
const addingStickers = reactive(new Set<string>());
const wallActionError = ref("");

// Album state machine: wall edits are only allowed while the album can still be filled.
const albumState = computed(() =>
  albumStore.selectedAlbum?.alb_cli_code === albumId.value ? albumStore.selectedAlbum : null,
);
const canFill = computed(() => canFillAlbum(albumControl(albumState.value)));

// Modal state
const showAddModal = ref(false);
const availablePage = ref(1);

function stickerKey(sticker: WallSticker): string {
  return `${sticker.pla_fot_code}-${sticker.pla_fot_posici}`;
}

async function handleRemove(sticker: WallSticker) {
  const key = stickerKey(sticker);
  if (removingStickers.has(key)) return;
  wallActionError.value = "";
  removingStickers.add(key);
  const { ok, error } = await albumStore.removeWallSticker(albumId.value, sticker);
  removingStickers.delete(key);
  if (!ok) wallActionError.value = error || "We couldn't remove the sticker.";
}

function openAddModal() {
  showAddModal.value = true;
  availablePage.value = 1;
  albumStore.fetchAvailableStickers(albumId.value);
}

function closeAddModal() {
  showAddModal.value = false;
}

async function handleAddSticker(sticker: WallSticker) {
  const key = stickerKey(sticker);
  if (addingStickers.has(key)) return;
  wallActionError.value = "";
  addingStickers.add(key);
  const { ok, error } = await albumStore.addWallSticker(albumId.value, sticker);
  addingStickers.delete(key);
  if (ok) {
    // Refresh both lists
    albumStore.fetchWallStickers(albumId.value, currentPage.value);
    albumStore.fetchAvailableStickers(albumId.value, availablePage.value);
  } else {
    wallActionError.value = error || "We couldn't add the sticker.";
  }
}

function goToAvailablePage(page: number) {
  availablePage.value = page;
  albumStore.fetchAvailableStickers(albumId.value, page);
}

function goToPage(page: number) {
  currentPage.value = page;
  albumStore.fetchWallStickers(albumId.value, page);
}

onMounted(() => {
  albumStore.fetchWallStickers(albumId.value);
});

watch(albumId, (newId) => {
  if (newId) {
    currentPage.value = 1;
    albumStore.fetchWallStickers(newId);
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
        <h1 :class="[themeColors.heading, 'text-2xl sm:text-3xl font-bold text-center mb-6']">
          Wall
        </h1>

        <p
          v-if="wallActionError"
          class="mb-4 text-center text-sm text-red-500"
        >
          {{ wallActionError }}
        </p>

        <!-- Loading -->
        <div v-if="loadingWall" class="flex flex-col items-center justify-center py-16 gap-4">
          <div
            class="w-12 h-12 rounded-full border-4 border-t-transparent animate-spin"
            :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
          ></div>
          <p :class="themeColors.body">Loading stickers...</p>
        </div>

        <!-- Error -->
        <div v-else-if="errorWall" class="text-center py-16">
          <p class="text-red-500 text-lg">{{ errorWall }}</p>
          <button
            class="mt-4 px-6 py-2 rounded-full font-medium transition-colors"
            :class="
              theme === 'dark'
                ? 'bg-white/10 text-white hover:bg-white/20'
                : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
            "
            @click="albumStore.fetchWallStickers(albumId, currentPage)"
          >
            Retry
          </button>
        </div>

        <!-- Empty state (still show add button) -->
        <div v-else-if="wallStickers.length === 0" class="text-center py-16">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            class="w-16 h-16 mx-auto mb-4 opacity-30"
            :class="themeColors.body"
            viewBox="0 0 16 16"
          >
            <path d="M6.002 5.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0" />
            <path
              d="M2.002 1a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V3a2 2 0 0 0-2-2zm12 1a1 1 0 0 1 1 1v6.5l-3.777-1.947a.5.5 0 0 0-.577.093l-3.71 3.71-2.66-1.772a.5.5 0 0 0-.63.062L1.002 12V3a1 1 0 0 1 1-1z"
            />
          </svg>
          <p :class="[themeColors.body, 'text-lg mb-4']">No stickers on the wall yet.</p>
          <button
            v-if="canFill"
            class="cursor-pointer px-6 py-2 rounded-full font-medium transition-colors"
            :class="
              theme === 'dark'
                ? 'bg-white/10 text-white hover:bg-white/20'
                : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
            "
            @click="openAddModal"
          >
            Add Sticker
          </button>
          <p v-else :class="[themeColors.body, 'text-sm opacity-70']">
            This album is read-only right now.
          </p>
        </div>

        <!-- Stickers grid (same layout as CloudPage) -->
        <div v-else>
          <div
            class="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6 w-full sm:w-[80%] lg:w-[60%] mx-auto max-h-[calc(100vh-14rem)] overflow-y-auto py-2 px-1"
          >
            <StickerCard
              v-for="sticker in wallStickers"
              :key="`${sticker.pla_fot_code}-${sticker.pla_fot_posici}`"
              :src="sticker.full_image_url"
              :badge="sticker.amount"
              alt="Wall sticker"
              :removable="canFill"
              :removing="removingStickers.has(stickerKey(sticker))"
              @remove="handleRemove(sticker)"
            />

            <!-- Add sticker button -->
            <div
              v-if="canFill"
              :class="[
                'aspect-4/5 w-full rounded-sm flex items-center justify-center cursor-pointer transition-all border-2 border-dashed',
                theme === 'dark'
                  ? 'border-stone-600 hover:border-stone-400 text-stone-500 hover:text-stone-300'
                  : 'border-stone-300 hover:border-[#167a76] text-stone-400 hover:text-[#167a76]',
              ]"
              @click="openAddModal"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="currentColor"
                class="w-10 h-10"
                viewBox="0 0 16 16"
              >
                <path
                  d="M8 4a.5.5 0 0 1 .5.5v3h3a.5.5 0 0 1 0 1h-3v3a.5.5 0 0 1-1 0v-3h-3a.5.5 0 0 1 0-1h3v-3A.5.5 0 0 1 8 4"
                />
              </svg>
            </div>
          </div>

          <!-- Pagination -->
          <div
            v-if="wallPagination && wallPagination.last_page > 1"
            class="flex items-center justify-center gap-2 mt-6"
          >
            <button
              :disabled="currentPage <= 1"
              class="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-40"
              :class="
                theme === 'dark'
                  ? 'bg-white/10 text-white hover:bg-white/20'
                  : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
              "
              @click="goToPage(currentPage - 1)"
            >
              Previous
            </button>
            <span :class="[themeColors.body, 'text-sm']">
              {{ currentPage }} / {{ wallPagination.last_page }}
            </span>
            <button
              :disabled="currentPage >= wallPagination.last_page"
              class="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-40"
              :class="
                theme === 'dark'
                  ? 'bg-white/10 text-white hover:bg-white/20'
                  : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
              "
              @click="goToPage(currentPage + 1)"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Add Sticker Modal -->
    <Teleport to="body">
      <div
        v-if="showAddModal"
        class="fixed inset-0 z-50 flex items-center justify-center"
        @click.self="closeAddModal"
      >
        <!-- Backdrop -->
        <div class="absolute inset-0 bg-black/70 backdrop-blur-sm"></div>

        <!-- Modal content -->
        <div
          class="relative z-10 w-[90vw] max-w-2xl max-h-[80vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          :class="theme === 'dark' ? 'bg-stone-900' : 'bg-white'"
        >
          <!-- Header -->
          <div
            class="flex items-center justify-between px-6 py-4 border-b"
            :class="theme === 'dark' ? 'border-stone-700' : 'border-stone-200'"
          >
            <h2 :class="[themeColors.heading, 'text-xl font-bold']">Add Sticker</h2>
            <button
              class="cursor-pointer w-8 h-8 rounded-full flex items-center justify-center transition-colors"
              :class="
                theme === 'dark'
                  ? 'text-stone-400 hover:bg-stone-800 hover:text-white'
                  : 'text-stone-500 hover:bg-stone-100 hover:text-stone-800'
              "
              @click="closeAddModal"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 16 16"
                fill="currentColor"
                class="w-5 h-5"
              >
                <path
                  d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708"
                />
              </svg>
            </button>
          </div>

          <!-- Body -->
          <div class="flex-1 overflow-y-auto p-6">
            <!-- Loading -->
            <div
              v-if="loadingAvailableStickers"
              class="flex flex-col items-center justify-center py-12 gap-4"
            >
              <div
                class="w-10 h-10 rounded-full border-4 border-t-transparent animate-spin"
                :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
              ></div>
              <p :class="themeColors.body">Loading stickers...</p>
            </div>

            <!-- Empty -->
            <div
              v-else-if="availableStickers.length === 0"
              class="text-center py-12"
            >
              <p :class="[themeColors.body, 'text-lg']">No stickers available.</p>
            </div>

            <!-- Sticker grid -->
            <div
              v-else
              class="grid grid-cols-3 sm:grid-cols-4 gap-4"
            >
              <div
                v-for="sticker in availableStickers"
                :key="`avail-${sticker.pla_fot_code}-${sticker.pla_fot_posici}`"
                class="relative"
              >
                <StickerCard
                  :src="sticker.full_image_url"
                  :badge="sticker.amount"
                  alt="Available sticker"
                  :disabled="addingStickers.has(stickerKey(sticker))"
                  @click="handleAddSticker(sticker)"
                />
                <!-- Adding spinner overlay -->
                <div
                  v-if="addingStickers.has(stickerKey(sticker))"
                  class="absolute inset-0 flex items-center justify-center bg-black/40 rounded-sm"
                >
                  <div
                    class="w-8 h-8 rounded-full border-3 border-white border-t-transparent animate-spin"
                  ></div>
                </div>
              </div>
            </div>

            <!-- Pagination -->
            <div
              v-if="
                !loadingAvailableStickers &&
                availableStickersPagination &&
                availableStickersPagination.last_page > 1
              "
              class="flex items-center justify-center gap-2 mt-6"
            >
              <button
                :disabled="availablePage <= 1"
                class="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-40"
                :class="
                  theme === 'dark'
                    ? 'bg-white/10 text-white hover:bg-white/20'
                    : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                "
                @click="goToAvailablePage(availablePage - 1)"
              >
                Previous
              </button>
              <span :class="[themeColors.body, 'text-sm']">
                {{ availablePage }} / {{ availableStickersPagination.last_page }}
              </span>
              <button
                :disabled="availablePage >= availableStickersPagination.last_page"
                class="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-40"
                :class="
                  theme === 'dark'
                    ? 'bg-white/10 text-white hover:bg-white/20'
                    : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                "
                @click="goToAvailablePage(availablePage + 1)"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </LandingPage>
</template>
