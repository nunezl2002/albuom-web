<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, type Ref, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { useRoute, useRouter } from "vue-router";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import { useAlbumStore, type AlbumQuestion, type AlbumQuestionType } from "@/stores/album";
import { fetchAuthImageUrl } from "@/composables/useAuthImage";
import AuthImg from "@/components/ui/AuthImg.vue";
import UiInput from "@/components/ui/UiInput.vue";
import UiSelect from "@/components/ui/UiSelect.vue";
import UiTextarea from "@/components/ui/UiTextarea.vue";
import ImageCropperModal from "@/components/ui/ImageCropperModal.vue";

const QUESTION_IMAGE_MAX_SIZE = 1000;

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));
const tone = computed<"dark" | "light">(() => (theme?.value === "dark" ? "dark" : "light"));

const route = useRoute();
const router = useRouter();
const albumStore = useAlbumStore();
const { myAlbumDetail } = storeToRefs(albumStore);

const albumCode = computed(() => route.params.id as string);
const cons = computed(() => route.params.cons as string);

const language = computed(() => {
  const lan = myAlbumDetail.value?.alb_cli_lan;
  return lan != null ? String(lan) : "1";
});

const loading = ref(false);
const errorMessage = ref("");
const submitting = ref(false);
const submitError = ref("");

const original = ref<AlbumQuestion | null>(null);

const form = ref({
  type: "text" as AlbumQuestionType,
  text: "",
  option_a: "",
  option_b: "",
  option_c: "",
  option_d: "",
  option_e: "",
  correct_answer: "A" as "A" | "B" | "C" | "D" | "E",
});

const imageFile = ref<File | null>(null);
const imagePreview = ref<string | null>(null);
const videoFile = ref<File | null>(null);
const videoLocalUrl = ref<string | null>(null);
const videoBlobUrl = ref<string | null>(null);
const videoLoading = ref(false);

const typeOptions = [
  { label: "Text", value: "text" },
  { label: "Image", value: "image" },
  { label: "Video", value: "video" },
];

const answerOptions = (["A", "B", "C", "D", "E"] as const).map((l) => ({
  label: l,
  value: l,
}));

function clearImagePreview() {
  if (imagePreview.value) {
    URL.revokeObjectURL(imagePreview.value);
    imagePreview.value = null;
  }
  imageFile.value = null;
}

function clearVideoPreview() {
  if (videoLocalUrl.value) {
    URL.revokeObjectURL(videoLocalUrl.value);
    videoLocalUrl.value = null;
  }
  videoFile.value = null;
}

const cropperOpen = ref(false);
const cropperSource = ref<File | null>(null);

function handleImageChange(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0] ?? null;
  target.value = "";
  if (!file) return;
  cropperSource.value = file;
  cropperOpen.value = true;
}

function handleCropConfirm(croppedFile: File) {
  clearImagePreview();
  imageFile.value = croppedFile;
  imagePreview.value = URL.createObjectURL(croppedFile);
  closeCropper();
}

function closeCropper() {
  cropperOpen.value = false;
  cropperSource.value = null;
}

function handleVideoChange(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0] ?? null;
  target.value = "";
  if (!file) return;
  clearVideoPreview();
  videoFile.value = file;
  videoLocalUrl.value = URL.createObjectURL(file);
}

async function loadRemoteVideo(url: string | null | undefined) {
  videoBlobUrl.value = null;
  if (!url) return;
  videoLoading.value = true;
  try {
    videoBlobUrl.value = await fetchAuthImageUrl(url);
  } catch {
    videoBlobUrl.value = null;
  } finally {
    videoLoading.value = false;
  }
}

function hydrateForm(q: AlbumQuestion) {
  form.value = {
    type: q.type,
    text: q.text ?? "",
    option_a: q.option_a ?? "",
    option_b: q.option_b ?? "",
    option_c: q.option_c ?? "",
    option_d: q.option_d ?? "",
    option_e: q.option_e ?? "",
    correct_answer: q.correct_answer,
  };
  clearImagePreview();
  clearVideoPreview();
  if (q.type === "video") loadRemoteVideo(q.video_url);
}

async function ensureAlbumLoaded() {
  if (!myAlbumDetail.value || myAlbumDetail.value.alb_cli_code !== albumCode.value) {
    await albumStore.fetchMyAlbumDetail(albumCode.value);
  }
}

async function loadQuestion() {
  loading.value = true;
  errorMessage.value = "";
  await ensureAlbumLoaded();
  if (!myAlbumDetail.value) {
    loading.value = false;
    errorMessage.value = "Album not found";
    return;
  }
  const q = await albumStore.fetchMyAlbumQuestion(albumCode.value, language.value, cons.value);
  loading.value = false;
  if (!q) {
    errorMessage.value = "Question not found";
    return;
  }
  original.value = q;
  hydrateForm(q);
}

onMounted(loadQuestion);

watch([albumCode, cons], (next, prev) => {
  if (next[0] !== prev[0] || next[1] !== prev[1]) loadQuestion();
});

watch(
  () => form.value.type,
  (newType, oldType) => {
    if (newType === oldType) return;
    if (newType !== "image") clearImagePreview();
    if (newType !== "video") {
      clearVideoPreview();
      videoBlobUrl.value = null;
    } else if (original.value?.type === "video") {
      loadRemoteVideo(original.value.video_url);
    }
  },
);

onBeforeUnmount(() => {
  clearImagePreview();
  clearVideoPreview();
});

const canSubmit = computed(() => {
  if (submitting.value) return false;
  if (!form.value.option_a.trim()) return false;
  if (form.value.type === "text" && !form.value.text.trim()) return false;
  if (form.value.type === "image" && !imageFile.value && !original.value?.image_url) {
    return false;
  }
  if (form.value.type === "video" && !videoFile.value && !original.value?.video_url) {
    return false;
  }
  return true;
});

async function handleSubmit() {
  if (!canSubmit.value) return;
  submitting.value = true;
  submitError.value = "";
  const { question, error } = await albumStore.updateMyAlbumQuestion(
    albumCode.value,
    language.value,
    cons.value,
    {
      type: form.value.type,
      text: form.value.text,
      option_a: form.value.option_a,
      option_b: form.value.option_b,
      option_c: form.value.option_c,
      option_d: form.value.option_d,
      option_e: form.value.option_e,
      correct_answer: form.value.correct_answer,
      image: form.value.type === "image" ? imageFile.value : null,
      video: form.value.type === "video" ? videoFile.value : null,
    },
  );
  submitting.value = false;
  if (!question) {
    submitError.value = error || "We couldn't update the question.";
    return;
  }
  router.push({ name: "admin-album-questions", params: { id: albumCode.value } });
}

function goBack() {
  router.push({ name: "admin-album-questions", params: { id: albumCode.value } });
}
</script>

<template>
  <div class="p-4 sm:p-6 md:p-8 max-w-3xl mx-auto">
    <div class="mb-6 flex items-center gap-3">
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
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold" :class="themeColors.heading">Edit question</h1>
        <p class="text-sm" :class="themeColors.body">
          <span v-if="myAlbumDetail">
            {{ myAlbumDetail.alb_cli_name }} · Language {{ language }} · Question
            <span class="font-semibold" :class="themeColors.heading">#{{ cons }}</span>
          </span>
        </p>
      </div>
    </div>

    <div v-if="loading" class="flex flex-col items-center justify-center py-16 gap-4">
      <div
        class="w-12 h-12 rounded-full border-4 border-t-transparent animate-spin"
        :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
      ></div>
      <p :class="themeColors.body">Loading question...</p>
    </div>

    <div v-else-if="errorMessage" class="text-center py-16">
      <p class="text-red-500 text-lg">{{ errorMessage }}</p>
    </div>

    <form v-else class="space-y-6" @submit.prevent="handleSubmit">
      <section :class="['rounded-2xl p-4 sm:p-6 border', themeColors.albumCard]">
        <h2 class="text-lg font-semibold mb-4" :class="themeColors.heading">Type</h2>
        <div class="grid grid-cols-3 gap-2">
          <label
            v-for="opt in typeOptions"
            :key="opt.value"
            :class="[
              'cursor-pointer text-center text-sm font-medium px-3 py-2 rounded-lg border transition-colors',
              form.type === opt.value
                ? theme === 'dark'
                  ? 'bg-white/15 text-white border-white/30'
                  : 'bg-[#167a76] text-white border-[#167a76]'
                : theme === 'dark'
                  ? 'bg-white/5 text-stone-300 border-white/10 hover:bg-white/10'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100',
            ]"
          >
            <input v-model="form.type" type="radio" :value="opt.value" class="sr-only" />
            {{ opt.label }}
          </label>
        </div>
      </section>

      <section :class="['rounded-2xl p-4 sm:p-6 border', themeColors.albumCard]">
        <h2 class="text-lg font-semibold mb-4" :class="themeColors.heading">Question</h2>

        <UiTextarea
          v-if="form.type === 'text'"
          v-model="form.text"
          label="Question text"
          placeholder="Write the question..."
          :rows="3"
          required
          :tone="tone"
        />

        <div v-else-if="form.type === 'image'" class="space-y-3">
          <div
            class="w-full max-w-sm mx-auto rounded-xl overflow-hidden border flex items-center justify-center"
            :class="
              theme === 'dark' ? 'border-white/10 bg-black/30' : 'border-stone-200 bg-stone-50'
            "
            :style="{ aspectRatio: '1 / 1' }"
          >
            <img
              v-if="imagePreview"
              :src="imagePreview"
              alt="New image"
              class="w-full h-full object-contain"
            />
            <AuthImg
              v-else-if="original?.image_url && original.type === 'image'"
              :src="original.image_url"
              alt="Current image"
              class="w-full h-full object-contain"
            />
            <span
              v-else
              class="text-xs"
              :class="theme === 'dark' ? 'text-stone-500' : 'text-stone-400'"
            >
              No image
            </span>
          </div>
          <div class="flex items-center gap-2 justify-center">
            <label
              :class="[
                'cursor-pointer text-xs font-medium px-3 py-2 rounded-lg transition-colors',
                theme === 'dark'
                  ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                  : 'bg-stone-200 text-stone-800 hover:bg-stone-300',
              ]"
            >
              <input type="file" accept="image/*" class="hidden" @change="handleImageChange" />
              {{ imageFile ? "Change" : "Upload image" }}
            </label>
            <button
              v-if="imageFile"
              type="button"
              :class="[
                'text-xs font-medium px-3 py-2 rounded-lg transition-colors',
                theme === 'dark'
                  ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200',
              ]"
              @click="clearImagePreview"
            >
              Reset
            </button>
          </div>
          <p
            v-if="imageFile"
            class="text-xs text-center truncate"
            :class="theme === 'dark' ? 'text-stone-400' : 'text-stone-500'"
          >
            {{ imageFile.name }}
          </p>
        </div>

        <div v-else-if="form.type === 'video'" class="space-y-3">
          <div
            class="w-full max-w-md mx-auto rounded-xl overflow-hidden border flex items-center justify-center bg-black"
            :class="theme === 'dark' ? 'border-white/10' : 'border-stone-200'"
            :style="{ minHeight: '200px' }"
          >
            <video
              v-if="videoLocalUrl"
              :src="videoLocalUrl"
              controls
              class="w-full max-h-[300px]"
            ></video>
            <video
              v-else-if="videoBlobUrl"
              :src="videoBlobUrl"
              controls
              class="w-full max-h-[300px]"
            ></video>
            <div v-else-if="videoLoading" class="flex flex-col items-center gap-2 text-white py-8">
              <div
                class="w-8 h-8 rounded-full border-4 border-white border-t-transparent animate-spin"
              ></div>
              <p class="text-xs">Loading video...</p>
            </div>
            <span v-else class="text-xs text-stone-400 py-8">No video</span>
          </div>
          <div class="flex items-center gap-2 justify-center">
            <label
              :class="[
                'cursor-pointer text-xs font-medium px-3 py-2 rounded-lg transition-colors',
                theme === 'dark'
                  ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                  : 'bg-stone-200 text-stone-800 hover:bg-stone-300',
              ]"
            >
              <input type="file" accept="video/*" class="hidden" @change="handleVideoChange" />
              {{ videoFile ? "Change" : "Upload video" }}
            </label>
            <button
              v-if="videoFile"
              type="button"
              :class="[
                'text-xs font-medium px-3 py-2 rounded-lg transition-colors',
                theme === 'dark'
                  ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200',
              ]"
              @click="clearVideoPreview"
            >
              Reset
            </button>
          </div>
          <p
            v-if="videoFile"
            class="text-xs text-center truncate"
            :class="theme === 'dark' ? 'text-stone-400' : 'text-stone-500'"
          >
            {{ videoFile.name }}
          </p>
        </div>
      </section>

      <section :class="['rounded-2xl p-4 sm:p-6 border', themeColors.albumCard]">
        <h2 class="text-lg font-semibold mb-4" :class="themeColors.heading">Options</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <UiInput v-model="form.option_a" label="Option A" :tone="tone" required />
          <UiInput v-model="form.option_b" label="Option B" :tone="tone" />
          <UiInput v-model="form.option_c" label="Option C" :tone="tone" />
          <UiInput v-model="form.option_d" label="Option D" :tone="tone" />
          <UiInput v-model="form.option_e" label="Option E" :tone="tone" />
          <UiSelect
            v-model="form.correct_answer"
            label="Correct answer"
            :options="answerOptions"
            :tone="tone"
            required
          />
        </div>
      </section>

      <p v-if="submitError" class="text-sm text-red-500">{{ submitError }}</p>

      <div class="flex items-center justify-end gap-3">
        <button
          type="button"
          class="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          :class="
            theme === 'dark'
              ? 'bg-white/10 text-stone-200 hover:bg-white/20'
              : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
          "
          :disabled="submitting"
          @click="goBack"
        >
          Cancel
        </button>
        <button
          type="submit"
          class="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          :class="
            theme === 'dark'
              ? 'bg-white/15 text-white hover:bg-white/25'
              : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
          "
          :disabled="!canSubmit"
        >
          <span
            v-if="submitting"
            class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
          ></span>
          {{ submitting ? "Saving..." : "Save changes" }}
        </button>
      </div>
    </form>

    <ImageCropperModal
      :open="cropperOpen"
      :source="cropperSource"
      :aspect-ratio="1"
      :max-output-size="QUESTION_IMAGE_MAX_SIZE"
      output-format="image/jpeg"
      :output-quality="0.8"
      title="Adjust question image (1:1)"
      :file-name="cropperSource?.name"
      @confirm="handleCropConfirm"
      @cancel="closeCropper"
    />
  </div>
</template>
