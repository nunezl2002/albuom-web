<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, type Ref, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { useRoute, useRouter } from "vue-router";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import { useAlbumStore, type AlbumQuestion } from "@/stores/album";
import AuthImg from "@/components/ui/AuthImg.vue";
import { fetchAuthImageUrl } from "@/composables/useAuthImage";

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));

const route = useRoute();
const router = useRouter();
const albumStore = useAlbumStore();
const {
  myAlbumDetail,
  myAlbumQuestions,
  myAlbumQuestionsPagination,
  loadingMyAlbumQuestions,
  errorMyAlbumQuestions,
} = storeToRefs(albumStore);

const albumCode = computed(() => route.params.id as string);
const currentPage = ref(1);

const language = computed(() => {
  const lan = myAlbumDetail.value?.alb_cli_lan;
  return lan != null ? String(lan) : "1";
});

const lastPage = computed(() => myAlbumQuestionsPagination.value?.last_page ?? 1);
const total = computed(() => myAlbumQuestionsPagination.value?.total ?? 0);
const fromItem = computed(() => myAlbumQuestionsPagination.value?.from ?? 0);
const toItem = computed(() => myAlbumQuestionsPagination.value?.to ?? 0);

async function loadQuestions(page: number) {
  currentPage.value = page;
  await albumStore.fetchMyAlbumQuestions(albumCode.value, language.value, page);
}

async function ensureAlbumLoaded() {
  if (!myAlbumDetail.value || myAlbumDetail.value.alb_cli_code !== albumCode.value) {
    await albumStore.fetchMyAlbumDetail(albumCode.value);
  }
}

async function init() {
  await ensureAlbumLoaded();
  if (myAlbumDetail.value) {
    await loadQuestions(1);
  }
}

onMounted(init);

watch(albumCode, async (newCode, oldCode) => {
  if (newCode && newCode !== oldCode) await init();
});

function goBack() {
  router.push({ name: "admin-album-edit", params: { id: albumCode.value } });
}

// ─── Media preview modal ─────────────────────────────────────────────────────

type PreviewMedia = { type: "image" | "video"; url: string };

const preview = ref<PreviewMedia | null>(null);
const videoBlobUrl = ref<string | null>(null);
const videoLoading = ref(false);
const videoError = ref(false);

async function openPreview(media: PreviewMedia) {
  preview.value = media;
  if (media.type === "video") {
    videoBlobUrl.value = null;
    videoError.value = false;
    videoLoading.value = true;
    try {
      videoBlobUrl.value = await fetchAuthImageUrl(media.url);
    } catch {
      videoError.value = true;
    } finally {
      videoLoading.value = false;
    }
  }
}

function closePreview() {
  preview.value = null;
  videoBlobUrl.value = null;
  videoError.value = false;
  videoLoading.value = false;
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === "Escape") {
    if (preview.value) closePreview();
    else if (questionToDelete.value && !deleting.value) closeDeleteModal();
  }
}

onMounted(() => window.addEventListener("keydown", handleKeydown));
onBeforeUnmount(() => window.removeEventListener("keydown", handleKeydown));

// ─── Delete confirmation ─────────────────────────────────────────────────────

const questionToDelete = ref<AlbumQuestion | null>(null);
const deleting = ref(false);
const deleteError = ref("");

function openDeleteModal(q: AlbumQuestion) {
  questionToDelete.value = q;
  deleteError.value = "";
}

function closeDeleteModal() {
  if (deleting.value) return;
  questionToDelete.value = null;
  deleteError.value = "";
}

async function confirmDelete() {
  if (!questionToDelete.value || deleting.value) return;
  const q = questionToDelete.value;
  deleting.value = true;
  deleteError.value = "";
  const { ok, error } = await albumStore.deleteMyAlbumQuestion(
    albumCode.value,
    language.value,
    q.cons,
  );
  deleting.value = false;
  if (!ok) {
    deleteError.value = error || "We couldn't delete the question.";
    return;
  }
  questionToDelete.value = null;
  if (myAlbumQuestions.value.length === 0 && currentPage.value > 1) {
    await loadQuestions(currentPage.value - 1);
  }
}
</script>

<template>
  <div class="p-4 sm:p-6 md:p-8 max-w-5xl mx-auto">
    <div class="mb-6 flex items-center gap-3 flex-wrap">
      <button
        class="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
        :class="
          theme === 'dark'
            ? 'bg-white/10 text-stone-200 hover:bg-white/20'
            : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
        "
        @click="goBack"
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
          <path d="M15 18l-6-6 6-6" />
        </svg>
        Back
      </button>
      <div class="flex-1 min-w-0">
        <h1 class="text-2xl sm:text-3xl font-bold" :class="themeColors.heading">Questions</h1>
        <p class="text-sm" :class="themeColors.body">
          <span v-if="myAlbumDetail">
            {{ myAlbumDetail.alb_cli_name }} · Language {{ language }} ·
            <span class="font-semibold" :class="themeColors.heading">{{ total }}</span>
            {{ total === 1 ? "question" : "questions" }}
          </span>
          <span v-else>Loading album...</span>
        </p>
      </div>
      <button
        type="button"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        :class="
          theme === 'dark'
            ? 'bg-white/15 text-white hover:bg-white/25'
            : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
        "
        @click="router.push({ name: 'admin-album-question-new', params: { id: albumCode } })"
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
        New question
      </button>
    </div>

    <p v-if="errorMyAlbumQuestions" class="mb-4 text-sm text-red-500">
      {{ errorMyAlbumQuestions }}
    </p>

    <div
      v-if="loadingMyAlbumQuestions && myAlbumQuestions.length === 0"
      class="flex flex-col items-center justify-center py-16 gap-4"
    >
      <div
        class="w-12 h-12 rounded-full border-4 border-t-transparent animate-spin"
        :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
      ></div>
      <p :class="themeColors.body">Loading questions...</p>
    </div>

    <div
      v-else-if="!loadingMyAlbumQuestions && myAlbumQuestions.length === 0"
      :class="['text-sm py-12 text-center', themeColors.body]"
    >
      No questions yet for this album.
    </div>

    <div v-else>
      <div :class="['rounded-2xl border overflow-hidden', themeColors.albumCard]">
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead
              :class="
                theme === 'dark' ? 'bg-white/5 text-stone-300' : 'bg-stone-100 text-stone-600'
              "
            >
              <tr class="text-left">
                <th class="px-4 py-3 font-semibold w-16">#</th>
                <th class="px-4 py-3 font-semibold w-24">Type</th>
                <th class="px-4 py-3 font-semibold">Question</th>
                <th class="px-4 py-3 font-semibold w-24 text-center">Answer</th>
                <th class="px-4 py-3 font-semibold w-28 text-right">Actions</th>
              </tr>
            </thead>
            <tbody
              :class="theme === 'dark' ? 'divide-y divide-white/10' : 'divide-y divide-stone-200'"
            >
              <tr
                v-for="q in myAlbumQuestions"
                :key="`${q.album_code}-${q.set_id}-${q.cons}`"
                :class="theme === 'dark' ? 'hover:bg-white/5' : 'hover:bg-stone-50'"
              >
                <td class="px-4 py-3 font-mono text-xs align-top" :class="themeColors.body">
                  {{ q.cons }}
                </td>
                <td class="px-4 py-3 align-top">
                  <span
                    class="text-xs font-semibold uppercase tracking-wide px-2 py-1 rounded-full"
                    :class="
                      q.type === 'image'
                        ? theme === 'dark'
                          ? 'bg-indigo-500/20 text-indigo-200'
                          : 'bg-indigo-100 text-indigo-700'
                        : q.type === 'video'
                          ? theme === 'dark'
                            ? 'bg-rose-500/20 text-rose-200'
                            : 'bg-rose-100 text-rose-700'
                          : theme === 'dark'
                            ? 'bg-emerald-500/20 text-emerald-200'
                            : 'bg-emerald-100 text-emerald-700'
                    "
                  >
                    {{ q.type }}
                  </span>
                </td>
                <td class="px-4 py-3 align-top">
                  <div class="flex items-center gap-3 min-w-0">
                    <button
                      v-if="q.type === 'image' && q.image_url"
                      type="button"
                      class="flex-shrink-0 w-10 h-12 rounded overflow-hidden border cursor-pointer transition-opacity hover:opacity-80"
                      :class="
                        theme === 'dark'
                          ? 'border-white/10 bg-black/30'
                          : 'border-stone-200 bg-stone-50'
                      "
                      aria-label="View image"
                      @click="openPreview({ type: 'image', url: q.image_url })"
                    >
                      <AuthImg
                        :src="q.image_url"
                        alt="Question image"
                        class="w-full h-full object-cover"
                      />
                    </button>
                    <span
                      v-if="q.text"
                      class="truncate"
                      :class="themeColors.heading"
                      :title="q.text"
                    >
                      {{ q.text }}
                    </span>
                    <button
                      v-else-if="q.type === 'video' && q.video_url"
                      type="button"
                      class="inline-flex items-center gap-1 underline cursor-pointer"
                      :class="theme === 'dark' ? 'text-stone-200' : 'text-stone-700'"
                      @click="openPreview({ type: 'video', url: q.video_url })"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        class="w-3.5 h-3.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      >
                        <polygon points="5 3 19 12 5 21 5 3" />
                      </svg>
                      Play video
                    </button>
                    <span v-else-if="q.type === 'image'" :class="themeColors.body"> (image) </span>
                    <span v-else :class="themeColors.body">—</span>
                  </div>
                </td>
                <td class="px-4 py-3 align-top text-center">
                  <span
                    class="inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold"
                    :class="
                      theme === 'dark'
                        ? 'bg-emerald-500/20 text-emerald-200'
                        : 'bg-emerald-100 text-emerald-700'
                    "
                  >
                    {{ q.correct_answer }}
                  </span>
                </td>
                <td class="px-4 py-3 align-top text-right">
                  <div class="inline-flex items-center gap-2">
                    <button
                      type="button"
                      class="inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors"
                      :class="
                        theme === 'dark'
                          ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                      "
                      aria-label="Edit question"
                      @click="
                        router.push({
                          name: 'admin-album-question-edit',
                          params: { id: albumCode, cons: String(q.cons) },
                        })
                      "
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
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      class="inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors"
                      :class="
                        theme === 'dark'
                          ? 'bg-red-500/20 text-red-200 hover:bg-red-500/30'
                          : 'bg-red-100 text-red-700 hover:bg-red-200'
                      "
                      aria-label="Delete question"
                      @click="openDeleteModal(q)"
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
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div v-if="lastPage > 1" class="flex items-center justify-between flex-wrap gap-3 pt-4">
        <p class="text-sm" :class="themeColors.body">
          Showing
          <span class="font-semibold" :class="themeColors.heading"
            >{{ fromItem }}–{{ toItem }}</span
          >
          of <span class="font-semibold" :class="themeColors.heading">{{ total }}</span>
        </p>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            :class="
              theme === 'dark'
                ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            "
            :disabled="currentPage <= 1 || loadingMyAlbumQuestions"
            @click="loadQuestions(currentPage - 1)"
          >
            Previous
          </button>
          <span class="text-sm" :class="themeColors.body">
            Page
            <span class="font-semibold" :class="themeColors.heading">{{ currentPage }}</span> of
            <span class="font-semibold" :class="themeColors.heading">{{ lastPage }}</span>
          </span>
          <button
            type="button"
            class="px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            :class="
              theme === 'dark'
                ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            "
            :disabled="currentPage >= lastPage || loadingMyAlbumQuestions"
            @click="loadQuestions(currentPage + 1)"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="questionToDelete"
          class="fixed inset-0 z-[100] flex items-center justify-center p-4"
          @click.self="closeDeleteModal"
        >
          <div
            class="absolute inset-0 bg-black/60 backdrop-blur-sm"
            @click="closeDeleteModal"
          ></div>
          <div
            class="relative w-full max-w-md rounded-2xl shadow-2xl p-6"
            :class="theme === 'dark' ? 'bg-stone-900 text-stone-100' : 'bg-white text-stone-900'"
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
                  <path
                    d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"
                  />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </span>
              <div>
                <h2 class="text-lg font-semibold" :class="themeColors.heading">Delete question</h2>
                <p class="text-sm" :class="themeColors.body">
                  Question
                  <span class="font-semibold">#{{ questionToDelete.cons }}</span> will be removed
                  permanently.
                </p>
              </div>
            </div>
            <p v-if="deleteError" class="mb-3 text-sm text-red-500">{{ deleteError }}</p>
            <div class="flex items-center justify-end gap-2">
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
                type="button"
                class="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                :class="
                  theme === 'dark'
                    ? 'bg-red-500/80 text-white hover:bg-red-500'
                    : 'bg-red-600 text-white hover:bg-red-700'
                "
                :disabled="deleting"
                @click="confirmDelete"
              >
                <span
                  v-if="deleting"
                  class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
                ></span>
                {{ deleting ? "Deleting..." : "Delete question" }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="preview"
          class="fixed inset-0 z-[100] flex items-center justify-center p-4"
          @click.self="closePreview"
        >
          <div class="absolute inset-0 bg-black/80 backdrop-blur-sm" @click="closePreview"></div>

          <button
            type="button"
            class="absolute top-4 right-4 z-10 inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
            aria-label="Close preview"
            @click="closePreview"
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
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          <div
            class="relative max-w-[90vw] max-h-[90vh] flex items-center justify-center"
            @click.stop
          >
            <AuthImg
              v-if="preview.type === 'image'"
              :src="preview.url"
              alt="Preview"
              :lazy="false"
              class="max-w-[90vw] max-h-[90vh] object-contain rounded-lg shadow-2xl"
            />

            <template v-else>
              <div
                v-if="videoLoading"
                class="flex flex-col items-center justify-center gap-3 text-white"
              >
                <div
                  class="w-12 h-12 rounded-full border-4 border-white border-t-transparent animate-spin"
                ></div>
                <p class="text-sm">Loading video...</p>
              </div>
              <div
                v-else-if="videoError"
                class="text-white text-sm bg-red-500/20 px-4 py-3 rounded-lg"
              >
                Failed to load video.
              </div>
              <video
                v-else-if="videoBlobUrl"
                :src="videoBlobUrl"
                controls
                autoplay
                class="max-w-[90vw] max-h-[90vh] rounded-lg shadow-2xl bg-black"
              ></video>
            </template>
          </div>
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
