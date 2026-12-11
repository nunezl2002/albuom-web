<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, type Ref, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { useRoute, useRouter } from "vue-router";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import { useAlbumStore, ALBUM_CONTROL, albumControl, type Album } from "@/stores/album";
import { useCategoryStore } from "@/stores/category";
import { useLanguageStore } from "@/stores/language";
import AuthImg from "@/components/ui/AuthImg.vue";
import UiCheckbox from "@/components/ui/UiCheckbox.vue";
import UiInput from "@/components/ui/UiInput.vue";
import UiSelect from "@/components/ui/UiSelect.vue";
import ImageCropperModal from "@/components/ui/ImageCropperModal.vue";
import type { AlbumPage } from "@/stores/album";

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));
const tone = computed<"dark" | "light">(() => (theme?.value === "dark" ? "dark" : "light"));

const route = useRoute();
const router = useRouter();
const albumStore = useAlbumStore();
const categoryStore = useCategoryStore();
const { categories } = storeToRefs(categoryStore);
const languageStore = useLanguageStore();
const { languages } = storeToRefs(languageStore);
const { albumPages, loadingAlbumPages, errorAlbumPages } = storeToRefs(albumStore);

const PAGE_BG_ASPECT = 6 / 7;

type ImageField =
  | "background_image"
  | "title_image"
  | "front_page_image"
  | "back_cover_image"
  | "private_cover_image";

interface ImageFieldConfig {
  field: ImageField;
  label: string;
  helper: string;
  aspectRatio: number;
  aspectLabel: string;
  currentUrlKey?:
    | "background_image_url"
    | "title_image_url"
    | "front_page_image_url"
    | "back_cover_image_url"
    | "private_cover_image_url";
}

const imageFields: ImageFieldConfig[] = [
  {
    field: "front_page_image",
    label: "Front cover",
    helper: "Image shown on the front of the album.",
    aspectRatio: 6 / 7,
    aspectLabel: "6:7",
    currentUrlKey: "front_page_image_url",
  },
  {
    field: "back_cover_image",
    label: "Back cover",
    helper: "Image shown on the back of the album.",
    aspectRatio: 6 / 7,
    aspectLabel: "6:7",
    currentUrlKey: "back_cover_image_url",
  },
  {
    field: "background_image",
    label: "Background",
    helper: "Background image used inside the album.",
    aspectRatio: 6 / 7,
    aspectLabel: "6:7",
    currentUrlKey: "background_image_url",
  },
  {
    field: "title_image",
    label: "Title image",
    helper: "Horizontal title artwork.",
    aspectRatio: 4 / 1,
    aspectLabel: "4:1",
    currentUrlKey: "title_image_url",
  },
  {
    field: "private_cover_image",
    label: "Private cover",
    helper: "Cover shown to non-authorized viewers (only for private albums).",
    aspectRatio: 6 / 7,
    aspectLabel: "6:7",
    currentUrlKey: "private_cover_image_url",
  },
];

const albumCode = computed(() => route.params.id as string);

const album = ref<Album | null>(null);
const loading = ref(false);
const errorMessage = ref("");
const submitting = ref(false);
const submitError = ref("");

const form = ref({
  name: "",
  category: "",
  start_date: "",
  end_date: "",
  language: "1",
  password: "",
  control: String(ALBUM_CONTROL.ACTIVE),
});

// Selectable states. Private (5) is derived from the password and Draft (0) can't be set
// manually, so they are not offered here.
const statusOptions = [
  { label: "Preview (visible, no questions)", value: String(ALBUM_CONTROL.PREVIEW) },
  { label: "Active (full functionality)", value: String(ALBUM_CONTROL.ACTIVE) },
  { label: "Inactive (read-only)", value: String(ALBUM_CONTROL.INACTIVE) },
  { label: "Closed (no new collectors)", value: String(ALBUM_CONTROL.CLOSED) },
  { label: "Completed (no more questions)", value: String(ALBUM_CONTROL.COMPLETED) },
  { label: "Archived (read-only history)", value: String(ALBUM_CONTROL.ARCHIVED) },
];

// A non-empty password makes the album private (state 5), managed automatically by the backend.
const isPrivate = computed(() => form.value.password.trim() !== "");
const isDraft = computed(() => albumControl(album.value) === ALBUM_CONTROL.DRAFT);

// ─── User limit (max_users) ──────────────────────────────────────────────────

// Off = unlimited access (max_users: null is sent to remove any previous limit)
const limitUsers = ref(false);
const maxUsers = ref("");

const usersCount = computed(() => album.value?.users_count ?? 0);

const occupancyLabel = computed(() => {
  const limit = album.value?.alb_cli_max_users;
  return limit != null
    ? `${usersCount.value} / ${limit} users`
    : `${usersCount.value} users · no limit`;
});

function validMaxUsers(): boolean {
  const n = Number(maxUsers.value);
  return Number.isInteger(n) && n >= 1;
}

const files = ref<Record<ImageField, File | null>>({
  background_image: null,
  title_image: null,
  front_page_image: null,
  back_cover_image: null,
  private_cover_image: null,
});

const previews = ref<Record<ImageField, string | null>>({
  background_image: null,
  title_image: null,
  front_page_image: null,
  back_cover_image: null,
  private_cover_image: null,
});

const categoryOptions = computed(() =>
  categories.value.map((c) => ({ label: c.name, value: String(c.id) })),
);

const languageOptions = computed(() =>
  languages.value.map((l) => ({
    label: l.name ?? l.lang ?? `Language ${l.code}`,
    value: String(l.code),
  })),
);

const creatingPage = ref(false);
const pagesError = ref("");
const pageToDelete = ref<AlbumPage | null>(null);
const deletingPage = ref(false);

const pagesCount = computed(() => albumPages.value.length);

const sortedPages = computed(() =>
  [...albumPages.value].sort(
    (a, b) =>
      (parseInt(String(a.alb_fot_page), 10) || 0) - (parseInt(String(b.alb_fot_page), 10) || 0),
  ),
);

async function addPage() {
  if (creatingPage.value || !album.value) return;
  creatingPage.value = true;
  pagesError.value = "";
  const { page, error } = await albumStore.createAlbumPage(albumCode.value);
  creatingPage.value = false;
  if (!page) {
    pagesError.value = error || "We couldn't create the page. Please try again.";
    return;
  }
  if (album.value) {
    album.value = {
      ...album.value,
      alb_cli_pages: String(pagesCount.value),
    };
  }
}

function openDeletePage(page: AlbumPage) {
  pageToDelete.value = page;
}

function closeDeletePage() {
  if (deletingPage.value) return;
  pageToDelete.value = null;
}

async function confirmDeletePage() {
  if (!pageToDelete.value || deletingPage.value) return;
  const page = pageToDelete.value;
  deletingPage.value = true;
  pagesError.value = "";
  const { ok, error } = await albumStore.deleteAlbumPage(albumCode.value, page.alb_fot_page);
  deletingPage.value = false;
  if (!ok) {
    pagesError.value = error || "We couldn't delete the page.";
    return;
  }
  pageToDelete.value = null;
  if (album.value) {
    album.value = {
      ...album.value,
      alb_cli_pages: String(pagesCount.value),
    };
  }
}

function normalizeDate(value: unknown): string {
  if (value == null) return "";
  const str = String(value).trim();
  if (!str) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const datePart = str.replace(/\s+/g, " ").split(" ").slice(0, 3).join(" ");
  const d = new Date(datePart);
  if (isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function hydrateForm(data: Album) {
  form.value.name = data.alb_cli_name ?? "";
  form.value.category = data.alb_cli_typ != null ? String(data.alb_cli_typ) : "";
  form.value.start_date = normalizeDate(data.alb_cli_fecinc);
  form.value.end_date = normalizeDate(data.alb_cli_fecend);
  form.value.language = data.alb_cli_lan != null ? String(data.alb_cli_lan) : "1";
  form.value.password = data.alb_cli_pass ?? "";
  limitUsers.value = data.alb_cli_max_users != null;
  maxUsers.value = data.alb_cli_max_users != null ? String(data.alb_cli_max_users) : "";
  // Draft (0) and Private (5) aren't selectable; default those to Active so publishing is one step.
  const current = albumControl(data);
  form.value.control = statusOptions.some((o) => o.value === String(current))
    ? String(current)
    : String(ALBUM_CONTROL.ACTIVE);
}

async function loadAlbum() {
  loading.value = true;
  errorMessage.value = "";
  const [data] = await Promise.all([
    albumStore.fetchMyAlbumDetail(albumCode.value),
    albumStore.fetchAlbumPages(albumCode.value),
  ]);
  loading.value = false;
  if (data) {
    album.value = data;
    hydrateForm(data);
  } else {
    errorMessage.value = albumStore.errorMyAlbumDetail || "Album not found";
  }
}

type CropperContext =
  | { kind: "album-image"; field: ImageField }
  | { kind: "page-bg"; pageNumber: string | number };

const cropperOpen = ref(false);
const cropperContext = ref<CropperContext | null>(null);
const cropperSource = ref<File | null>(null);

const albumImageContext = computed(() => {
  const ctx = cropperContext.value;
  if (!ctx || ctx.kind !== "album-image") return null;
  return imageFields.find((c) => c.field === ctx.field) ?? null;
});

const cropperAspectRatio = computed(() => {
  const ctx = cropperContext.value;
  if (!ctx) return 1;
  if (ctx.kind === "page-bg") return PAGE_BG_ASPECT;
  return albumImageContext.value?.aspectRatio ?? 1;
});

const cropperTitle = computed(() => {
  const ctx = cropperContext.value;
  if (!ctx) return "Adjust image";
  if (ctx.kind === "page-bg") return `Adjust page ${ctx.pageNumber} background (6:7)`;
  const cfg = albumImageContext.value;
  if (!cfg) return "Adjust image";
  return `Adjust ${cfg.label.toLowerCase()} (${cfg.aspectLabel})`;
});

function handleFileChange(field: ImageField, event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0] ?? null;
  target.value = "";
  if (!file) return;
  // Animated GIFs would lose their animation if rasterized through the cropper's
  // canvas, so upload them as-is instead of opening the crop dialog.
  if (file.type === "image/gif") {
    setAlbumImageFile(field, file);
    return;
  }
  cropperContext.value = { kind: "album-image", field };
  cropperSource.value = file;
  cropperOpen.value = true;
}

function handlePageBgFileChange(pageNumber: string | number, event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0] ?? null;
  target.value = "";
  if (!file) return;
  cropperContext.value = { kind: "page-bg", pageNumber };
  cropperSource.value = file;
  cropperOpen.value = true;
}

const uploadingPages = ref<Set<string>>(new Set());

function setAlbumImageFile(field: ImageField, file: File) {
  if (previews.value[field]) {
    URL.revokeObjectURL(previews.value[field] as string);
  }
  files.value[field] = file;
  previews.value[field] = URL.createObjectURL(file);
}

async function handleCropConfirm(croppedFile: File) {
  const ctx = cropperContext.value;
  if (!ctx) return;
  if (ctx.kind === "album-image") {
    setAlbumImageFile(ctx.field, croppedFile);
    closeCropper();
  } else {
    const pageNumber = ctx.pageNumber;
    const key = String(pageNumber);
    uploadingPages.value = new Set([...uploadingPages.value, key]);
    closeCropper();
    const { error } = await albumStore.updateAlbumPageBackground(
      albumCode.value,
      pageNumber,
      croppedFile,
    );
    uploadingPages.value = new Set([...uploadingPages.value].filter((k) => k !== key));
    if (error) pagesError.value = error;
  }
}

function handleCropCancel() {
  closeCropper();
}

function closeCropper() {
  cropperOpen.value = false;
  cropperContext.value = null;
  cropperSource.value = null;
}

function clearFile(field: ImageField) {
  if (previews.value[field]) {
    URL.revokeObjectURL(previews.value[field] as string);
  }
  files.value[field] = null;
  previews.value[field] = null;
}

function getCurrentImageUrl(field: ImageField): string | null {
  if (!album.value) return null;
  switch (field) {
    case "background_image":
      return album.value.background_image_url || null;
    case "title_image":
      return album.value.title_image_url || null;
    case "front_page_image":
      return album.value.front_page_image_url || null;
    case "back_cover_image":
      return album.value.back_cover_image_url || null;
    case "private_cover_image":
      return album.value.private_cover_image_url || null;
  }
}

async function handleSubmit() {
  if (submitting.value) return;
  submitError.value = "";
  if (limitUsers.value && !validMaxUsers()) {
    submitError.value = "The user limit must be an integer of at least 1.";
    return;
  }
  submitting.value = true;
  const { album: updated, error } = await albumStore.updateMyAlbum(albumCode.value, {
    name: form.value.name,
    category: form.value.category,
    start_date: form.value.start_date,
    end_date: form.value.end_date,
    language: form.value.language,
    password: form.value.password,
    // When private, the backend derives state 5 from the password; don't override it.
    control: isPrivate.value ? undefined : form.value.control,
    max_users: limitUsers.value ? maxUsers.value.trim() : null,
    background_image: files.value.background_image,
    title_image: files.value.title_image,
    front_page_image: files.value.front_page_image,
    back_cover_image: files.value.back_cover_image,
    private_cover_image: files.value.private_cover_image,
  });
  submitting.value = false;
  if (!updated) {
    submitError.value = error || "We couldn't save the changes. Please try again.";
    return;
  }
  album.value = { ...(album.value ?? ({} as Album)), ...updated };
  for (const f of Object.keys(files.value) as ImageField[]) clearFile(f);
  router.push({ name: "admin" });
}

onMounted(() => {
  if (!categories.value.length) categoryStore.loadCategories();
  if (!languages.value.length) languageStore.loadLanguages();
  loadAlbum();
});

watch(albumCode, (newCode, oldCode) => {
  if (newCode && newCode !== oldCode) loadAlbum();
});

onBeforeUnmount(() => {
  for (const url of Object.values(previews.value)) {
    if (url) URL.revokeObjectURL(url);
  }
});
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
        @click="router.push({ name: 'admin' })"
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
        <h1 class="text-2xl sm:text-3xl font-bold" :class="themeColors.heading">Edit album</h1>
        <p class="text-sm" :class="themeColors.body">
          Update the details and assets of your album.
        </p>
      </div>
      <button
        v-if="album"
        type="button"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        :class="
          theme === 'dark'
            ? 'bg-white/10 text-stone-200 hover:bg-white/20'
            : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
        "
        @click="router.push({ name: 'admin-album-questions', params: { id: albumCode } })"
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
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
        Questions
      </button>
      <button
        v-if="album"
        type="button"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        :class="
          theme === 'dark'
            ? 'bg-white/10 text-stone-200 hover:bg-white/20'
            : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
        "
        @click="router.push({ name: 'admin-album-qrs', params: { id: albumCode } })"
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
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <path d="M14 14h3v3h-3z" />
          <path d="M21 14v7h-7" />
        </svg>
        QRs
      </button>
    </div>

    <div v-if="loading" class="flex flex-col items-center justify-center py-16 gap-4">
      <div
        class="w-12 h-12 rounded-full border-4 border-t-transparent animate-spin"
        :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
      ></div>
      <p :class="themeColors.body">Loading album...</p>
    </div>

    <div v-else-if="errorMessage" class="text-center py-16">
      <p class="text-red-500 text-lg">{{ errorMessage }}</p>
    </div>

    <form v-else-if="album" class="space-y-6" @submit.prevent="handleSubmit">
      <section :class="['rounded-2xl p-4 sm:p-6 border', themeColors.albumCard]">
        <h2 class="text-lg font-semibold mb-4" :class="themeColors.heading">Details</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <UiInput
            v-model="form.name"
            label="Name"
            placeholder="Album name"
            required
            :tone="tone"
          />
          <UiSelect
            v-model="form.category"
            label="Category"
            :options="categoryOptions"
            required
            :tone="tone"
          />
          <UiInput v-model="form.start_date" label="Start date" type="date" required :tone="tone" />
          <UiInput v-model="form.end_date" label="End date" type="date" required :tone="tone" />
          <UiSelect
            v-model="form.language"
            label="Language"
            :options="languageOptions"
            required
            :tone="tone"
          />
          <UiInput
            v-model="form.password"
            label="Password"
            type="text"
            autocomplete="off"
            placeholder="Leave empty for a public album"
            :tone="tone"
          />
          <!-- Status: hidden when private, since privacy (state 5) is derived from the password -->
          <UiSelect
            v-if="!isPrivate"
            v-model="form.control"
            label="Status"
            :options="statusOptions"
            :tone="tone"
          />
          <div v-else class="space-y-2">
            <label class="text-sm" :class="theme === 'dark' ? 'text-slate-200' : 'text-stone-700'">
              Status
            </label>
            <div
              class="w-full rounded-2xl border px-4 py-3 text-base"
              :class="
                theme === 'dark'
                  ? 'border-white/10 bg-white/5 text-stone-400'
                  : 'border-stone-300 bg-stone-100 text-stone-500'
              "
            >
              Private (managed automatically)
            </div>
          </div>
        </div>

        <div class="mt-4 pt-4 border-t space-y-3" :class="themeColors.divider">
          <div class="flex items-center justify-between gap-3 flex-wrap">
            <UiCheckbox v-model="limitUsers" label="Limit access" :tone="tone" />
            <span
              class="text-xs font-medium px-2.5 py-1 rounded-full"
              :class="
                theme === 'dark' ? 'bg-white/10 text-stone-200' : 'bg-stone-200 text-stone-700'
              "
            >
              {{ occupancyLabel }}
            </span>
          </div>
          <p class="text-xs" :class="themeColors.body">
            Cap how many users can add this album to their collection. Turning it off restores
            unlimited access. Lowering the limit below the current count doesn't remove anyone — it
            only blocks new users.
          </p>
          <div v-if="limitUsers" class="max-w-xs">
            <UiInput
              v-model="maxUsers"
              label="Max users"
              type="number"
              placeholder="e.g. 100"
              required
              :tone="tone"
            />
          </div>
        </div>

        <div
          v-if="isDraft && !isPrivate"
          class="mt-4 flex items-start gap-2 rounded-lg px-4 py-3 text-sm"
          :class="
            theme === 'dark' ? 'bg-amber-500/15 text-amber-200' : 'bg-amber-50 text-amber-800'
          "
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="w-4 h-4 mt-0.5 shrink-0"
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
          <span>
            This album is a <strong>draft</strong> and is not visible to anyone yet. Pick a status
            and save to publish it.
          </span>
        </div>

        <p class="mt-3 text-xs" :class="theme === 'dark' ? 'text-stone-400' : 'text-stone-500'">
          Setting a password makes the album private. Leave it empty to keep it public.
        </p>
      </section>

      <section :class="['rounded-2xl p-4 sm:p-6 border', themeColors.albumCard]">
        <h2 class="text-lg font-semibold mb-4" :class="themeColors.heading">Images</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div
            v-for="cfg in imageFields"
            :key="cfg.field"
            :class="[
              'rounded-xl border p-3 flex flex-col gap-3',
              theme === 'dark' ? 'border-white/10 bg-white/5' : 'border-stone-200 bg-stone-50',
            ]"
          >
            <div>
              <div class="flex items-center justify-between gap-2">
                <p class="text-sm font-medium" :class="themeColors.heading">{{ cfg.label }}</p>
                <span
                  class="text-xs font-mono px-2 py-0.5 rounded-full"
                  :class="
                    theme === 'dark' ? 'bg-white/10 text-stone-200' : 'bg-stone-200 text-stone-700'
                  "
                >
                  {{ cfg.aspectLabel }}
                </span>
              </div>
              <p class="text-xs mt-0.5" :class="themeColors.body">{{ cfg.helper }}</p>
            </div>

            <div
              :class="[
                'aspect-square w-full rounded-lg overflow-hidden flex items-center justify-center',
                theme === 'dark' ? 'bg-black/30' : 'bg-white',
              ]"
            >
              <img
                v-if="previews[cfg.field]"
                :src="previews[cfg.field] as string"
                :alt="cfg.label"
                class="w-full h-full object-cover"
              />
              <AuthImg
                v-else-if="cfg.currentUrlKey && getCurrentImageUrl(cfg.field)"
                :src="getCurrentImageUrl(cfg.field) as string"
                :alt="cfg.label"
                class="w-full h-full object-cover"
              />
              <span
                v-else
                class="text-xs"
                :class="theme === 'dark' ? 'text-stone-500' : 'text-stone-400'"
              >
                No image
              </span>
            </div>

            <div class="flex items-center gap-2">
              <label
                :class="[
                  'flex-1 cursor-pointer text-center text-xs font-medium px-3 py-2 rounded-lg transition-colors',
                  theme === 'dark'
                    ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                    : 'bg-stone-200 text-stone-800 hover:bg-stone-300',
                ]"
              >
                <input
                  type="file"
                  accept="image/*"
                  class="hidden"
                  @change="handleFileChange(cfg.field, $event)"
                />
                {{ files[cfg.field] ? "Change" : "Upload" }}
              </label>
              <button
                v-if="files[cfg.field]"
                type="button"
                :class="[
                  'text-xs font-medium px-3 py-2 rounded-lg transition-colors',
                  theme === 'dark'
                    ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200',
                ]"
                @click="clearFile(cfg.field)"
              >
                Reset
              </button>
            </div>
            <p
              v-if="files[cfg.field]"
              class="text-xs truncate"
              :class="theme === 'dark' ? 'text-stone-400' : 'text-stone-500'"
            >
              {{ files[cfg.field]?.name }}
            </p>
          </div>
        </div>
      </section>

      <section :class="['rounded-2xl p-4 sm:p-6 border', themeColors.albumCard]">
        <div class="flex items-center justify-between gap-3 flex-wrap mb-4">
          <div>
            <h2 class="text-lg font-semibold" :class="themeColors.heading">Pages</h2>
            <p class="text-sm" :class="themeColors.body">
              <span class="font-semibold" :class="themeColors.heading">{{ pagesCount }}</span>
              {{ pagesCount === 1 ? "page" : "pages" }} in this album.
            </p>
          </div>
          <button
            type="button"
            class="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            :class="
              theme === 'dark'
                ? 'bg-white/15 text-white hover:bg-white/25'
                : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
            "
            :disabled="creatingPage"
            @click="addPage"
          >
            <span
              v-if="creatingPage"
              class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
            ></span>
            <svg
              v-else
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
            {{ creatingPage ? "Adding..." : "Add page" }}
          </button>
        </div>

        <p v-if="pagesError" class="mb-3 text-sm text-red-500">{{ pagesError }}</p>
        <p v-if="errorAlbumPages" class="mb-3 text-sm text-red-500">{{ errorAlbumPages }}</p>

        <div
          v-if="loadingAlbumPages && albumPages.length === 0"
          class="flex items-center justify-center py-8"
        >
          <div
            class="w-8 h-8 rounded-full border-4 border-t-transparent animate-spin"
            :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
          ></div>
        </div>

        <div
          v-else-if="sortedPages.length === 0"
          :class="['text-sm py-6 text-center', themeColors.body]"
        >
          No pages yet. Click "Add page" to create the first one.
        </div>

        <div v-else class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          <div
            v-for="page in sortedPages"
            :key="page.pkid"
            :class="[
              'rounded-xl border overflow-hidden flex flex-col',
              theme === 'dark' ? 'border-white/10 bg-white/5' : 'border-stone-200 bg-stone-50',
            ]"
          >
            <div class="relative" :style="{ aspectRatio: '6 / 7' }">
              <AuthImg
                v-if="page.background_image_url"
                :src="page.background_image_url"
                :alt="`Page ${page.alb_fot_page} background`"
                class="absolute inset-0 w-full h-full object-cover"
              />
              <div
                v-else
                class="absolute inset-0 flex items-center justify-center text-xs"
                :class="theme === 'dark' ? 'bg-black/30 text-stone-500' : 'bg-white text-stone-400'"
              >
                No background
              </div>
              <span
                class="absolute top-2 left-2 inline-flex items-center justify-center min-w-[1.75rem] h-7 px-2 rounded-full text-xs font-semibold backdrop-blur-sm"
                :class="
                  theme === 'dark' ? 'bg-black/60 text-stone-100' : 'bg-white/90 text-stone-700'
                "
              >
                #{{ page.alb_fot_page }}
              </span>
              <div
                v-if="uploadingPages.has(String(page.alb_fot_page))"
                class="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm"
              >
                <div
                  class="w-8 h-8 rounded-full border-4 border-white border-t-transparent animate-spin"
                ></div>
              </div>
            </div>
            <div class="p-2 flex flex-col gap-2">
              <button
                type="button"
                class="inline-flex items-center justify-center gap-1.5 w-full px-3 py-2 rounded-lg text-xs font-medium transition-colors"
                :class="
                  theme === 'dark'
                    ? 'bg-white/15 text-white hover:bg-white/25'
                    : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
                "
                @click="
                  router.push({
                    name: 'admin-page-stickers',
                    params: { id: albumCode, page: String(page.alb_fot_page) },
                  })
                "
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
                  <rect x="3" y="3" width="7" height="7" rx="1" />
                  <rect x="14" y="3" width="7" height="7" rx="1" />
                  <rect x="3" y="14" width="7" height="7" rx="1" />
                  <rect x="14" y="14" width="7" height="7" rx="1" />
                </svg>
                Stickers
              </button>
              <div class="flex items-center gap-2">
                <label
                  :class="[
                    'flex-1 cursor-pointer text-center text-xs font-medium px-3 py-2 rounded-lg transition-colors',
                    theme === 'dark'
                      ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                      : 'bg-stone-200 text-stone-800 hover:bg-stone-300',
                  ]"
                >
                  <input
                    type="file"
                    accept="image/*"
                    class="hidden"
                    :disabled="uploadingPages.has(String(page.alb_fot_page))"
                    @change="handlePageBgFileChange(page.alb_fot_page, $event)"
                  />
                  {{ page.background_image_url ? "Change bg" : "Upload bg" }}
                </label>
                <button
                  type="button"
                  class="inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors"
                  :class="
                    theme === 'dark'
                      ? 'bg-red-500/20 text-red-200 hover:bg-red-500/30'
                      : 'bg-red-100 text-red-700 hover:bg-red-200'
                  "
                  :aria-label="'Delete page'"
                  :disabled="uploadingPages.has(String(page.alb_fot_page))"
                  @click="openDeletePage(page)"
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
          @click="router.push({ name: 'admin' })"
        >
          Cancel
        </button>
        <button
          type="submit"
          class="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-colors"
          :class="
            theme === 'dark'
              ? 'bg-white/15 text-white hover:bg-white/25'
              : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
          "
          :disabled="submitting"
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
      :aspect-ratio="cropperAspectRatio"
      :title="cropperTitle"
      :file-name="cropperSource?.name"
      @confirm="handleCropConfirm"
      @cancel="handleCropCancel"
    />

    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="pageToDelete"
          class="fixed inset-0 z-[100] flex items-center justify-center p-4"
          @click.self="closeDeletePage"
        >
          <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="closeDeletePage"></div>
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
                <h2 class="text-lg font-semibold" :class="themeColors.heading">Delete page</h2>
                <p class="text-sm" :class="themeColors.body">
                  Page <span class="font-semibold">{{ pageToDelete.alb_fot_page }}</span> will be
                  removed permanently.
                </p>
              </div>
            </div>
            <div class="flex items-center justify-end gap-2">
              <button
                type="button"
                class="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                :class="
                  theme === 'dark'
                    ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                "
                :disabled="deletingPage"
                @click="closeDeletePage"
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
                :disabled="deletingPage"
                @click="confirmDeletePage"
              >
                <span
                  v-if="deletingPage"
                  class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
                ></span>
                {{ deletingPage ? "Deleting..." : "Delete page" }}
              </button>
            </div>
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
