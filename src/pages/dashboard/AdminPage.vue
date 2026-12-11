<script setup lang="ts">
import { computed, inject, onMounted, type Ref, ref } from "vue";
import { storeToRefs } from "pinia";
import { useRouter } from "vue-router";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import {
  useAlbumStore,
  ALBUM_CONTROL,
  albumControl,
  albumStateLabel,
  type Album,
} from "@/stores/album";
import AuthImg from "@/components/ui/AuthImg.vue";
import UiInput from "@/components/ui/UiInput.vue";
import { useAuthStore } from "@/stores/auth";

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));

const router = useRouter();
const albumStore = useAlbumStore();
const authStore = useAuthStore();
// Superadmins see every album on the platform, not just their own.
const isSuperadmin = computed(() => authStore.isSuperadmin);
const { myAlbums, myAlbumsPagination, loadingMyAlbums, errorMyAlbums } =
  storeToRefs(albumStore);

const PER_PAGE = 15;
const currentPage = ref(1);

const lastPage = computed(() => myAlbumsPagination.value?.last_page ?? 1);
const total = computed(() => myAlbumsPagination.value?.total ?? 0);
const fromItem = computed(() => myAlbumsPagination.value?.from ?? 0);
const toItem = computed(() => myAlbumsPagination.value?.to ?? 0);

async function loadPage(page: number) {
  currentPage.value = page;
  await albumStore.fetchMyAlbums(page, PER_PAGE);
}

function goToEdit(album: Album) {
  router.push({ name: "admin-album-edit", params: { id: album.alb_cli_code } });
}

const albumToDelete = ref<Album | null>(null);
const deleteConfirmText = ref("");
const deleting = ref(false);
const deleteError = ref("");
const tone = computed<"dark" | "light">(() => (theme?.value === "dark" ? "dark" : "light"));

const canDelete = computed(
  () =>
    !!albumToDelete.value &&
    deleteConfirmText.value.trim() === albumToDelete.value.alb_cli_name &&
    !deleting.value,
);

function openDeleteModal(album: Album) {
  albumToDelete.value = album;
  deleteConfirmText.value = "";
  deleteError.value = "";
}

function closeDeleteModal() {
  if (deleting.value) return;
  albumToDelete.value = null;
  deleteConfirmText.value = "";
  deleteError.value = "";
}

async function confirmDelete() {
  if (!albumToDelete.value || !canDelete.value) return;
  const album = albumToDelete.value;
  deleting.value = true;
  deleteError.value = "";
  const { ok, error } = await albumStore.deleteMyAlbum(album.alb_cli_code);
  deleting.value = false;
  if (!ok) {
    deleteError.value = error || "We couldn't delete the album. Please try again.";
    return;
  }
  albumToDelete.value = null;
  deleteConfirmText.value = "";
  if (myAlbums.value.length === 0 && currentPage.value > 1) {
    loadPage(currentPage.value - 1);
  } else if (myAlbums.value.length === 0) {
    loadPage(1);
  }
}

function nextPage() {
  if (currentPage.value < lastPage.value) loadPage(currentPage.value + 1);
}

function prevPage() {
  if (currentPage.value > 1) loadPage(currentPage.value - 1);
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  return value;
}

function stateBadge(album: Album): { label: string; classes: string } {
  const control = albumControl(album);
  const label = albumStateLabel(control);
  const dark = theme?.value === "dark";
  let classes: string;
  switch (control) {
    case ALBUM_CONTROL.ACTIVE:
      classes = dark ? "bg-emerald-500/20 text-emerald-200" : "bg-emerald-100 text-emerald-800";
      break;
    case ALBUM_CONTROL.PREVIEW:
      classes = dark ? "bg-sky-500/20 text-sky-200" : "bg-sky-100 text-sky-800";
      break;
    case ALBUM_CONTROL.CLOSED:
    case ALBUM_CONTROL.COMPLETED:
      classes = dark ? "bg-amber-500/20 text-amber-200" : "bg-amber-100 text-amber-800";
      break;
    case ALBUM_CONTROL.INACTIVE:
    case ALBUM_CONTROL.ARCHIVED:
      classes = dark ? "bg-red-500/20 text-red-200" : "bg-red-100 text-red-700";
      break;
    case ALBUM_CONTROL.PRIVATE:
      classes = dark ? "bg-purple-500/20 text-purple-200" : "bg-purple-100 text-purple-800";
      break;
    default: // Draft / Unknown
      classes = dark ? "bg-stone-500/20 text-stone-200" : "bg-stone-200 text-stone-700";
  }
  return { label, classes };
}

onMounted(() => {
  loadPage(1);
});
</script>

<template>
  <div class="p-4 sm:p-6 md:p-8">
    <div class="mb-6 flex items-end justify-between gap-3 flex-wrap">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold" :class="themeColors.heading">
          {{ isSuperadmin ? "All Albums" : "My Albums" }}
        </h1>
        <p class="mt-1 text-sm" :class="themeColors.body">
          {{
            isSuperadmin
              ? "Manage all albums on the platform."
              : "Manage the albums you have created."
          }}
        </p>
      </div>
      <button
        class="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        :class="
          theme === 'dark'
            ? 'bg-white/15 text-white hover:bg-white/25'
            : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
        "
        @click="router.push({ name: 'admin-album-new' })"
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
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
        New album
      </button>
    </div>

    <div v-if="loadingMyAlbums" class="flex flex-col items-center justify-center py-16 gap-4">
      <div
        class="w-12 h-12 rounded-full border-4 border-t-transparent animate-spin"
        :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
      ></div>
      <p :class="themeColors.body">Loading albums...</p>
    </div>

    <div v-else-if="errorMyAlbums" class="text-center py-16">
      <p class="text-red-500 text-lg">{{ errorMyAlbums }}</p>
      <button
        class="mt-4 px-6 py-2 rounded-full font-medium transition-colors"
        :class="
          theme === 'dark'
            ? 'bg-white/10 text-white hover:bg-white/20'
            : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
        "
        @click="loadPage(currentPage)"
      >
        Retry
      </button>
    </div>

    <div v-else-if="myAlbums.length === 0" class="text-center py-16">
      <p :class="themeColors.body">
        {{
          isSuperadmin
            ? "There are no albums on the platform yet."
            : "You haven't created any albums yet."
        }}
      </p>
      <button
        class="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        :class="
          theme === 'dark'
            ? 'bg-white/15 text-white hover:bg-white/25'
            : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
        "
        @click="router.push({ name: 'admin-album-new' })"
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
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
        Create your first album
      </button>
    </div>

    <div v-else>
      <div
        class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6"
      >
        <div
          v-for="album in myAlbums"
          :key="album.pkid"
          :class="[
            'rounded-xl overflow-hidden flex flex-col transition-all',
            themeColors.albumCard,
          ]"
        >
          <div class="relative aspect-4/3 w-full overflow-hidden">
            <AuthImg
              :src="album.full_image_url"
              :alt="album.alb_cli_name"
              class="w-full h-full object-cover"
            />
            <span
              :class="[
                'absolute top-2 left-2 inline-flex items-center px-2 py-1 text-xs font-medium rounded-full backdrop-blur-sm',
                stateBadge(album).classes,
              ]"
            >
              {{ stateBadge(album).label }}
            </span>
            <span
              :class="[
                'absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full backdrop-blur-sm',
                album.is_private
                  ? theme === 'dark'
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'bg-amber-100 text-amber-800'
                  : theme === 'dark'
                    ? 'bg-emerald-500/20 text-emerald-200'
                    : 'bg-emerald-100 text-emerald-800',
              ]"
            >
              <svg
                v-if="album.is_private"
                xmlns="http://www.w3.org/2000/svg"
                class="w-3 h-3"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <rect x="4" y="11" width="16" height="9" rx="2" />
                <path d="M8 11V8a4 4 0 0 1 8 0v3" />
              </svg>
              <svg
                v-else
                xmlns="http://www.w3.org/2000/svg"
                class="w-3 h-3"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
              </svg>
              {{ album.is_private ? "Private" : "Public" }}
            </span>
          </div>

          <div class="p-3 sm:p-4 flex flex-col gap-3 flex-1">
            <div>
              <h3
                class="text-base sm:text-lg font-semibold line-clamp-1"
                :class="themeColors.heading"
              >
                {{ album.alb_cli_name }}
              </h3>
              <p class="text-xs mt-1" :class="themeColors.body">
                <span class="font-mono">#{{ album.alb_cli_code }}</span>
              </p>
            </div>

            <dl class="grid grid-cols-2 gap-2 text-xs" :class="themeColors.body">
              <div>
                <dt class="opacity-70">Start date</dt>
                <dd class="font-medium" :class="themeColors.heading">
                  {{ formatDate(album.alb_cli_fecinc) }}
                </dd>
              </div>
              <div>
                <dt class="opacity-70">End date</dt>
                <dd class="font-medium" :class="themeColors.heading">
                  {{ formatDate(album.alb_cli_fecend) }}
                </dd>
              </div>
              <div>
                <dt class="opacity-70">Pages</dt>
                <dd class="font-medium" :class="themeColors.heading">
                  {{ album.alb_cli_pages }}
                </dd>
              </div>
              <div>
                <dt class="opacity-70">Stickers</dt>
                <dd class="font-medium" :class="themeColors.heading">
                  {{ album.stikers_count ?? 0 }}
                </dd>
              </div>
            </dl>

            <div class="mt-auto flex items-center gap-2">
              <button
                class="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                :class="
                  theme === 'dark'
                    ? 'bg-white/10 text-white hover:bg-white/20'
                    : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
                "
                @click="goToEdit(album)"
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
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
                Edit
              </button>
              <button
                class="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                :class="
                  theme === 'dark'
                    ? 'bg-red-500/20 text-red-200 hover:bg-red-500/30'
                    : 'bg-red-100 text-red-700 hover:bg-red-200'
                "
                :aria-label="'Delete album'"
                @click="openDeleteModal(album)"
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
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  <path d="M10 11v6M14 11v6" />
                  <path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        v-if="lastPage > 1"
        class="mt-8 flex flex-col sm:flex-row items-center justify-between gap-3"
      >
        <p class="text-sm" :class="themeColors.body">
          Showing {{ fromItem }} - {{ toItem }} of {{ total }}
        </p>
        <div class="flex items-center gap-2">
          <button
            class="px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            :class="
              theme === 'dark'
                ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            "
            :disabled="currentPage <= 1 || loadingMyAlbums"
            @click="prevPage"
          >
            Previous
          </button>
          <span class="text-sm" :class="themeColors.body">
            Page {{ currentPage }} / {{ lastPage }}
          </span>
          <button
            class="px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            :class="
              theme === 'dark'
                ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            "
            :disabled="currentPage >= lastPage || loadingMyAlbums"
            @click="nextPage"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="albumToDelete"
          class="fixed inset-0 z-[100] flex items-center justify-center p-4"
          @click.self="closeDeleteModal"
        >
          <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="closeDeleteModal"></div>
          <form
            class="relative w-full max-w-md rounded-2xl shadow-2xl p-6"
            :class="theme === 'dark' ? 'bg-stone-900 text-stone-100' : 'bg-white text-stone-900'"
            @submit.prevent="confirmDelete"
          >
            <div class="flex items-center gap-3 mb-4">
              <span
                class="inline-flex items-center justify-center w-10 h-10 rounded-full"
                :class="theme === 'dark' ? 'bg-red-500/20 text-red-300' : 'bg-red-100 text-red-700'"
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
                  <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </span>
              <div>
                <h2 class="text-lg font-semibold" :class="themeColors.heading">Delete album</h2>
                <p class="text-sm" :class="themeColors.body">This action cannot be undone.</p>
              </div>
            </div>

            <p class="text-sm mb-3" :class="themeColors.body">
              To confirm, type the album name
              <span class="font-semibold" :class="themeColors.heading">"{{ albumToDelete.alb_cli_name }}"</span>
              below.
            </p>

            <UiInput
              v-model="deleteConfirmText"
              label="Album name"
              placeholder="Type the album name"
              autocomplete="off"
              :tone="tone"
            />

            <p v-if="deleteError" class="mt-2 text-sm text-red-500">{{ deleteError }}</p>

            <div class="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                class="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                :class="
                  theme === 'dark'
                    ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                "
                :disabled="deleting"
                @click="closeDeleteModal"
              >
                Cancel
              </button>
              <button
                type="submit"
                class="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                :class="
                  theme === 'dark'
                    ? 'bg-red-500/80 text-white hover:bg-red-500'
                    : 'bg-red-600 text-white hover:bg-red-700'
                "
                :disabled="!canDelete"
              >
                <span
                  v-if="deleting"
                  class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
                ></span>
                {{ deleting ? "Deleting..." : "Delete album" }}
              </button>
            </div>
          </form>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
