<script setup lang="ts">
import { computed, inject, type Ref, ref } from "vue";
import { storeToRefs } from "pinia";
import { useRouter } from "vue-router";
import { useAlbumStore, type Album } from "@/stores/album";
import { useAuthStore } from "@/stores/auth";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import AuthImg from "@/components/ui/AuthImg.vue";
import UiInput from "@/components/ui/UiInput.vue";
import UiButton from "@/components/ui/UiButton.vue";
import AddAlbumModal from "@/components/album/AddAlbumModal.vue";

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));

const router = useRouter();
const albumStore = useAlbumStore();
const authStore = useAuthStore();
const { albums, loading, error } = storeToRefs(albumStore);

const passwordAlbum = ref<Album | null>(null);
const passwordValue = ref("");
const passwordError = ref("");
const submitting = ref(false);

const showAddModal = ref(false);

function goToAlbum(album: Album) {
  if (album.is_private) {
    passwordAlbum.value = album;
    passwordValue.value = "";
    passwordError.value = "";
    return;
  }
  albumStore.selectAlbum(album);
  router.push({ name: "album", params: { id: album.alb_cli_code } });
}

function closePasswordModal() {
  passwordAlbum.value = null;
  passwordValue.value = "";
  passwordError.value = "";
  submitting.value = false;
}

async function submitPassword() {
  if (!passwordAlbum.value || submitting.value) return;
  const album = passwordAlbum.value;
  const password = passwordValue.value.trim();
  if (!password) {
    passwordError.value = "Password is required.";
    return;
  }
  submitting.value = true;
  passwordError.value = "";
  const ok = await albumStore.fetchAlbumDetail(album.alb_cli_code, password);
  submitting.value = false;
  if (!ok) {
    passwordError.value = "Incorrect password.";
    return;
  }
  albumStore.selectAlbum(album);
  closePasswordModal();
  router.push({ name: "album", params: { id: album.alb_cli_code } });
}
</script>

<template>
  <div>
    <div v-if="loading" :class="['text-center py-8', themeColors.body]">Loading albums...</div>
    <div v-else-if="error" class="text-center py-8 text-red-500">{{ error }}</div>
    <div v-else>
      <div
        v-if="albums.length === 0 && !authStore.user"
        :class="['text-center py-8', themeColors.body]"
      >
        No albums for this category.
      </div>

      <div
        v-else
        class="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 p-4"
      >
        <button
          v-if="authStore.user"
          type="button"
          :class="[
            'relative aspect-2/3 w-full rounded-xl p-2 sm:p-3 flex flex-col items-center justify-center gap-3 overflow-hidden cursor-pointer transition-all border-2 border-dashed',
            themeColors.albumCard,
            themeColors.albumCardHoverRing,
            theme === 'dark' ? 'border-stone-600' : 'border-stone-300',
          ]"
          aria-label="Add album"
          @click="showAddModal = true"
        >
          <span
            :class="[
              'inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full',
              theme === 'dark' ? 'bg-white/10 text-stone-100' : 'bg-stone-100 text-stone-700',
            ]"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="w-10 h-10 sm:w-12 sm:h-12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          <span
            :class="[
              'rounded-full text-sm sm:text-base px-3 py-1 border-2 line-clamp-1',
              themeColors.albumCardLabel,
              themeColors.albumCardLabelBorder,
            ]"
          >
            Add album
          </span>
        </button>

        <div
          v-for="album in albums"
          :key="album.pkid"
          :class="[
            'relative aspect-2/3 w-full rounded-xl p-2 sm:p-3 flex flex-col gap-3 overflow-hidden cursor-pointer transition-all',
            themeColors.albumCard,
            themeColors.albumCardHoverRing,
          ]"
          @click="goToAlbum(album)"
        >
          <span
            v-if="album.is_private"
            :class="[
              'absolute top-2 right-2 z-10 inline-flex items-center justify-center w-7 h-7 rounded-full backdrop-blur-sm',
              theme === 'dark' ? 'bg-black/50 text-stone-100' : 'bg-white/80 text-stone-700',
            ]"
            :title="'Private album'"
            :aria-label="'Private album'"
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
              {{
                album.owned_stikers_count != null
                  ? `Stickers: ${album.owned_stikers_count} / ${album.stikers_count}`
                  : `N° Stickers: ${album.stikers_count}`
              }}
            </p>
          </div>
        </div>
      </div>
    </div>

    <AddAlbumModal
      :open="showAddModal"
      @close="showAddModal = false"
      @added="showAddModal = false"
    />

    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="passwordAlbum"
          class="fixed inset-0 z-[100] flex items-center justify-center p-4"
          @click.self="closePasswordModal"
        >
          <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="closePasswordModal"></div>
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
              :aria-label="'Close'"
              @click="closePasswordModal"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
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
                  Enter the password to open "{{ passwordAlbum.alb_cli_name }}".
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
                @click="closePasswordModal"
              >
                Cancel
              </button>
              <UiButton type="submit" variant="primary">
                <span v-if="submitting" class="inline-flex items-center gap-2">
                  <span
                    class="w-4 h-4 rounded-full border-2 border-stone-700 border-t-transparent animate-spin"
                  ></span>
                  Opening...
                </span>
                <span v-else>Open</span>
              </UiButton>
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
