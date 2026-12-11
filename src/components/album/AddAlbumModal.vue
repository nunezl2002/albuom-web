<script setup lang="ts">
import { computed, inject, ref, watch, type Ref } from "vue";
import { storeToRefs } from "pinia";
import { useAlbumStore, type Album } from "@/stores/album";
import { useCategoryStore } from "@/stores/category";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import AuthImg from "@/components/ui/AuthImg.vue";
import UiInput from "@/components/ui/UiInput.vue";
import UiButton from "@/components/ui/UiButton.vue";

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: "close"): void;
  (e: "added"): void;
}>();

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));

const albumStore = useAlbumStore();
const categoryStore = useCategoryStore();
const { availableAlbums, loadingAvailable, errorAvailable, addingToCollection } =
  storeToRefs(albumStore);
const { activeCategoryId } = storeToRefs(categoryStore);

const passwordAlbum = ref<Album | null>(null);
const passwordValue = ref("");
const passwordError = ref("");
const addError = ref("");

watch(
  () => props.open,
  (open) => {
    if (open) {
      const categoryId = activeCategoryId.value ?? 0;
      albumStore.fetchAvailableAlbums(categoryId);
      passwordAlbum.value = null;
      passwordValue.value = "";
      passwordError.value = "";
      addError.value = "";
    }
  },
  { immediate: true },
);

function close() {
  emit("close");
}

function closePassword() {
  passwordAlbum.value = null;
  passwordValue.value = "";
  passwordError.value = "";
}

async function handleAdd(album: Album, password?: string) {
  passwordError.value = "";
  addError.value = "";
  const result = await albumStore.addToCollection(album.alb_cli_code, password);
  if (!result.ok) {
    if (result.code === "ALBUM_USER_LIMIT_REACHED") {
      // Album is full — not a password problem, so surface it on the main modal.
      addError.value = result.error || "This album has reached its maximum number of users.";
      closePassword();
    } else if (album.is_private) {
      passwordError.value = result.error || "Incorrect password.";
    } else {
      // Safety net for backend state errors (e.g. album no longer available to add).
      addError.value = result.error || "We couldn't add this album.";
    }
    return;
  }
  const categoryId = activeCategoryId.value ?? 0;
  await albumStore.fetchAlbumsByCategory(categoryId);
  emit("added");
}

function onCardClick(album: Album) {
  if (!album.active) return;
  addError.value = "";
  if (album.is_private) {
    passwordAlbum.value = album;
    passwordValue.value = "";
    passwordError.value = "";
    return;
  }
  handleAdd(album);
}

async function submitPassword() {
  if (!passwordAlbum.value || addingToCollection.value) return;
  const password = passwordValue.value.trim();
  if (!password) {
    passwordError.value = "Password is required.";
    return;
  }
  await handleAdd(passwordAlbum.value, password);
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="open"
        class="fixed inset-0 z-[100] flex items-center justify-center p-4"
        @click.self="close"
      >
        <div class="absolute inset-0 bg-black/70 backdrop-blur-sm" @click="close"></div>

        <div
          class="relative w-full max-w-5xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh]"
          :class="theme === 'dark' ? 'bg-stone-900 text-stone-100' : 'bg-white text-stone-900'"
        >
          <header
            class="px-5 py-4 border-b flex items-center justify-between"
            :class="themeColors.divider"
          >
            <div>
              <h2 class="text-lg font-semibold" :class="themeColors.heading">
                Add album to your collection
              </h2>
              <p class="text-xs" :class="themeColors.body">
                Pick an album below. Items already in your collection are locked.
              </p>
            </div>
            <button
              type="button"
              class="p-2 rounded-full transition-colors"
              :class="
                theme === 'dark'
                  ? 'bg-white/10 text-white hover:bg-white/20'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              "
              aria-label="Close"
              @click="close"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </header>

          <div class="flex-1 overflow-y-auto p-4">
            <p
              v-if="addError"
              class="mb-4 rounded-lg px-4 py-3 text-sm text-center"
              :class="theme === 'dark' ? 'bg-red-500/15 text-red-300' : 'bg-red-50 text-red-600'"
            >
              {{ addError }}
            </p>
            <div v-if="loadingAvailable" :class="['text-center py-12', themeColors.body]">
              Loading albums...
            </div>
            <div v-else-if="errorAvailable" class="text-center py-12 text-red-500">
              {{ errorAvailable }}
            </div>
            <div
              v-else-if="availableAlbums.length === 0"
              :class="['text-center py-12', themeColors.body]"
            >
              No albums available to add.
            </div>
            <div
              v-else
              class="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6"
            >
              <div
                v-for="album in availableAlbums"
                :key="album.pkid + album.alb_cli_code"
                :class="[
                  'relative aspect-2/3 w-full rounded-xl p-2 sm:p-3 flex flex-col gap-3 overflow-hidden transition-all',
                  themeColors.albumCard,
                  album.active
                    ? ['cursor-pointer', themeColors.albumCardHoverRing]
                    : 'cursor-not-allowed opacity-60',
                ]"
                @click="onCardClick(album)"
              >
                <span
                  v-if="album.is_private"
                  :class="[
                    'absolute top-2 right-2 z-10 inline-flex items-center justify-center w-7 h-7 rounded-full backdrop-blur-sm',
                    theme === 'dark' ? 'bg-black/50 text-stone-100' : 'bg-white/80 text-stone-700',
                  ]"
                  title="Private album"
                  aria-label="Private album"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    class="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <rect x="4" y="11" width="16" height="9" rx="2" />
                    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                  </svg>
                </span>

                <AuthImg
                  :src="album.full_image_url"
                  :alt="album.alb_cli_name"
                  class="w-full h-full flex-1 object-cover rounded-xl min-h-0"
                />

                <div class="grid gap-2">
                  <p
                    :class="[
                      'rounded-full text-sm sm:text-base px-3 py-1 border-2 w-full line-clamp-1',
                      themeColors.albumCardLabel,
                      themeColors.albumCardLabelBorder,
                    ]"
                  >
                    {{ album.alb_cli_name }}
                  </p>
                  <p
                    :class="[
                      'rounded-full text-sm sm:text-base px-3 py-1',
                      themeColors.albumCardBadge,
                    ]"
                  >
                    N° Stickers: {{ album.stikers_count }}
                  </p>
                </div>

                <div
                  v-if="!album.active"
                  class="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[1px] rounded-xl pointer-events-none"
                >
                  <div class="flex flex-col items-center gap-2 px-3 text-center text-white">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      class="w-7 h-7"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <rect x="4" y="11" width="16" height="9" rx="2" />
                      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                    </svg>
                    <span class="text-xs sm:text-sm font-semibold">
                      Already in your collection
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Password sub-modal for private albums -->
        <Transition name="fade">
          <div
            v-if="passwordAlbum"
            class="fixed inset-0 z-[110] flex items-center justify-center p-4"
            @click.self="closePassword"
          >
            <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="closePassword"></div>
            <form
              class="relative w-full max-w-md rounded-2xl shadow-2xl p-6"
              :class="theme === 'dark' ? 'bg-stone-900 text-stone-100' : 'bg-white text-stone-900'"
              @submit.prevent="submitPassword"
            >
              <button
                type="button"
                class="absolute top-3 right-3 p-2 rounded-full transition-colors"
                :class="
                  theme === 'dark'
                    ? 'bg-white/10 text-white hover:bg-white/20'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                "
                aria-label="Close"
                @click="closePassword"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  class="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>

              <div class="flex items-center gap-3 mb-4">
                <span
                  class="inline-flex items-center justify-center w-10 h-10 rounded-full"
                  :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-100'"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    class="w-5 h-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <rect x="4" y="11" width="16" height="9" rx="2" />
                    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                  </svg>
                </span>
                <div>
                  <h2 class="text-lg font-semibold" :class="themeColors.heading">Private album</h2>
                  <p class="text-sm" :class="themeColors.body">
                    Enter the password to add "{{ passwordAlbum.alb_cli_name }}".
                  </p>
                </div>
              </div>

              <UiInput
                v-model="passwordValue"
                label="Password"
                type="password"
                autocomplete="current-password"
                placeholder="Enter password"
                :tone="theme === 'dark' ? 'dark' : 'light'"
              />

              <p v-if="passwordError" class="mt-2 text-sm text-red-500">{{ passwordError }}</p>

              <div class="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  class="px-4 py-2 rounded-2xl text-sm font-medium transition-colors"
                  :class="
                    theme === 'dark'
                      ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  "
                  @click="closePassword"
                >
                  Cancel
                </button>
                <UiButton type="submit" variant="primary">
                  <span v-if="addingToCollection" class="inline-flex items-center gap-2">
                    <span
                      class="w-4 h-4 rounded-full border-2 border-stone-700 border-t-transparent animate-spin"
                    ></span>
                    Adding...
                  </span>
                  <span v-else>Add</span>
                </UiButton>
              </div>
            </form>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.18s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
