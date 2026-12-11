<script setup lang="ts">
import { computed, inject, onMounted, type Ref, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { useRoute, useRouter } from "vue-router";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import {
  useAlbumStore,
  type AlbumSilhouette,
  type PackageSummary,
  type Sticker,
} from "@/stores/album";
import AuthImg from "@/components/ui/AuthImg.vue";
import UiInput from "@/components/ui/UiInput.vue";
import UiTextarea from "@/components/ui/UiTextarea.vue";
import ImageCropperModal from "@/components/ui/ImageCropperModal.vue";

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));
const tone = computed<"dark" | "light">(() => (theme?.value === "dark" ? "dark" : "light"));

const STICKER_ASPECT = 6 / 7;
const MAX_STICKERS_PER_PAGE = 12;

const route = useRoute();
const router = useRouter();
const albumStore = useAlbumStore();
const { pageStickers, loadingPageStickers, errorPageStickers, albumPackages, mutatingPackages } =
  storeToRefs(albumStore);

const packagesByCode = computed(() => {
  const map = new Map<string, PackageSummary>();
  for (const pkg of albumPackages.value) {
    map.set(String(pkg.alb_uni_code), pkg);
  }
  return map;
});

function packageFor(sticker: Sticker): PackageSummary {
  return (
    packagesByCode.value.get(String(sticker.alb_fot_code)) || {
      alb_uni_page: parseInt(String(sticker.alb_fot_page), 10) || 0,
      alb_uni_code: parseInt(String(sticker.alb_fot_code), 10) || 0,
      alb_uni_posici: parseInt(String(sticker.alb_fot_posici), 10) || 0,
      total: 0,
      available: 0,
      assigned: 0,
      opened: 0,
    }
  );
}

const albumCode = computed(() => route.params.id as string);
const pageNumber = computed(() => route.params.page as string);

const sortedStickers = computed(() =>
  [...pageStickers.value].sort(
    (a, b) =>
      (parseInt(String(a.alb_fot_posici), 10) || 0) - (parseInt(String(b.alb_fot_posici), 10) || 0),
  ),
);

const pageIsFull = computed(() => sortedStickers.value.length >= MAX_STICKERS_PER_PAGE);

async function loadStickers() {
  await albumStore.fetchPageStickers(albumCode.value, pageNumber.value);
}

async function loadPackages() {
  await albumStore.fetchAlbumPackages(albumCode.value);
}

onMounted(() => {
  loadStickers();
  loadPackages();
});

watch([albumCode, pageNumber], () => {
  loadStickers();
});

watch(albumCode, () => {
  loadPackages();
});

// ─── Form state ──────────────────────────────────────────────────────────────

type FormMode = "create" | "edit";

const formOpen = ref(false);
const formMode = ref<FormMode>("create");
const editingSticker = ref<Sticker | null>(null);
const submitting = ref(false);
const formError = ref("");

const form = ref({
  position: "1",
  title: "",
  description: "",
});

const imageFile = ref<File | null>(null);
const silhouetteFile = ref<File | null>(null);
const imagePreview = ref<string | null>(null);
const silhouettePreview = ref<string | null>(null);

function clearLocalPreviews() {
  if (imagePreview.value) URL.revokeObjectURL(imagePreview.value);
  if (silhouettePreview.value) URL.revokeObjectURL(silhouettePreview.value);
  imagePreview.value = null;
  silhouettePreview.value = null;
}

function resetSilhouetteState() {
  silhouetteMode.value = "upload";
  selectedSilhouettePath.value = null;
  silhouettesError.value = "";
  overwriteWarningOpen.value = false;
  overwriteSharedCount.value = 0;
  overwriteConfirmed.value = false;
}

function openCreate() {
  if (pageIsFull.value) return;
  formMode.value = "create";
  editingSticker.value = null;
  const next = sortedStickers.value.length
    ? Math.min(
        Math.max(...sortedStickers.value.map((s) => parseInt(String(s.alb_fot_posici), 10) || 0)) +
          1,
        MAX_STICKERS_PER_PAGE,
      )
    : 1;
  form.value = {
    position: String(next),
    title: "",
    description: "",
  };
  imageFile.value = null;
  silhouetteFile.value = null;
  clearLocalPreviews();
  resetSilhouetteState();
  formError.value = "";
  formOpen.value = true;
}

function openEdit(sticker: Sticker) {
  formMode.value = "edit";
  editingSticker.value = sticker;
  form.value = {
    position: String(sticker.alb_fot_posici ?? "1"),
    title: sticker.alb_fot_tit ?? "",
    description: sticker.alb_fot_des ?? sticker.alb_fot_desc ?? "",
  };
  imageFile.value = null;
  silhouetteFile.value = null;
  clearLocalPreviews();
  resetSilhouetteState();
  formError.value = "";
  formOpen.value = true;
}

function closeForm() {
  if (submitting.value) return;
  formOpen.value = false;
  editingSticker.value = null;
  imageFile.value = null;
  silhouetteFile.value = null;
  clearLocalPreviews();
  resetSilhouetteState();
}

async function submitForm() {
  if (submitting.value) return;

  // Uploading a new file over a silhouette shared with other stickers overwrites it
  // for all of them — ask for confirmation first.
  if (
    formMode.value === "edit" &&
    silhouetteFile.value &&
    editingSticker.value?.alb_fot_link1 &&
    !overwriteConfirmed.value
  ) {
    const count = await sharedSilhouetteCount(editingSticker.value.alb_fot_link1);
    if (count >= 2) {
      overwriteSharedCount.value = count;
      overwriteWarningOpen.value = true;
      return;
    }
  }

  submitting.value = true;
  formError.value = "";

  const payload = {
    position: form.value.position,
    title: form.value.title,
    description: form.value.description,
    image: imageFile.value,
    silhouette_image: silhouetteFile.value,
    silhouette_path: silhouetteFile.value ? null : selectedSilhouettePath.value,
  };

  if (formMode.value === "create") {
    const { sticker, error } = await albumStore.createPageSticker(
      albumCode.value,
      pageNumber.value,
      payload,
    );
    submitting.value = false;
    if (!sticker) {
      formError.value = error || "We couldn't create the sticker.";
      return;
    }
  } else {
    if (!editingSticker.value) {
      submitting.value = false;
      return;
    }
    const { sticker, error } = await albumStore.updatePageSticker(
      albumCode.value,
      pageNumber.value,
      editingSticker.value.alb_fot_code,
      payload,
    );
    submitting.value = false;
    if (!sticker) {
      formError.value = error || "We couldn't update the sticker.";
      return;
    }
  }
  // The album's silhouettes may have changed (new upload or re-pointed sticker).
  silhouettesAlbum.value = null;
  closeForm();
}

// ─── Silhouette reuse (upload vs existing) ───────────────────────────────────

type SilhouetteMode = "upload" | "existing";

const silhouetteMode = ref<SilhouetteMode>("upload");
const selectedSilhouettePath = ref<string | null>(null);

// Album-wide silhouette gallery, cached per album code
const silhouettes = ref<AlbumSilhouette[]>([]);
const silhouettesAlbum = ref<string | null>(null);
const loadingSilhouettes = ref(false);
const silhouettesError = ref("");

const selectedSilhouette = computed(
  () => silhouettes.value.find((s) => s.path === selectedSilhouettePath.value) ?? null,
);

const currentSilhouettePath = computed(() => editingSticker.value?.alb_fot_link1 || null);

async function ensureSilhouettesLoaded(): Promise<boolean> {
  if (silhouettesAlbum.value === albumCode.value) return true;
  if (loadingSilhouettes.value) return false;
  loadingSilhouettes.value = true;
  silhouettesError.value = "";
  const { silhouettes: data, error } = await albumStore.fetchAlbumSilhouettes(albumCode.value);
  loadingSilhouettes.value = false;
  if (!data) {
    silhouettesError.value = error || "We couldn't load the album silhouettes.";
    return false;
  }
  silhouettes.value = data;
  silhouettesAlbum.value = albumCode.value;
  return true;
}

function setSilhouetteMode(mode: SilhouetteMode) {
  silhouetteMode.value = mode;
  if (mode === "existing") {
    ensureSilhouettesLoaded();
  }
}

function selectSilhouette(entry: AlbumSilhouette) {
  selectedSilhouettePath.value = entry.path === selectedSilhouettePath.value ? null : entry.path;
  // Reusing an existing silhouette replaces any pending upload
  if (selectedSilhouettePath.value) clearSilhouette();
}

async function sharedSilhouetteCount(path: string): Promise<number> {
  const loaded = await ensureSilhouettesLoaded();
  if (!loaded) return 0; // can't tell — don't block the save
  return silhouettes.value.find((s) => s.path === path)?.count ?? 0;
}

// ─── Shared-silhouette overwrite warning ─────────────────────────────────────

const overwriteWarningOpen = ref(false);
const overwriteSharedCount = ref(0);
const overwriteConfirmed = ref(false);

function cancelOverwrite() {
  overwriteWarningOpen.value = false;
  overwriteSharedCount.value = 0;
}

function confirmOverwrite() {
  overwriteConfirmed.value = true;
  overwriteWarningOpen.value = false;
  submitForm();
}

// ─── Cropper modal (image / silhouette) ──────────────────────────────────────

type CropperField = "image" | "silhouette_image";
const cropperOpen = ref(false);
const cropperField = ref<CropperField | null>(null);
const cropperSource = ref<File | null>(null);

const cropperTitle = computed(() => {
  if (cropperField.value === "image") return "Adjust sticker image (6:7)";
  if (cropperField.value === "silhouette_image") return "Adjust silhouette (6:7)";
  return "Adjust image";
});

function pickFile(field: CropperField, event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0] ?? null;
  target.value = "";
  if (!file) return;
  cropperField.value = field;
  cropperSource.value = file;
  cropperOpen.value = true;
}

function handleCropConfirm(croppedFile: File) {
  if (cropperField.value === "image") {
    if (imagePreview.value) URL.revokeObjectURL(imagePreview.value);
    imageFile.value = croppedFile;
    imagePreview.value = URL.createObjectURL(croppedFile);
  } else if (cropperField.value === "silhouette_image") {
    if (silhouettePreview.value) URL.revokeObjectURL(silhouettePreview.value);
    silhouetteFile.value = croppedFile;
    silhouettePreview.value = URL.createObjectURL(croppedFile);
    // A new file replaces any existing-silhouette selection and needs re-confirmation
    selectedSilhouettePath.value = null;
    overwriteConfirmed.value = false;
  }
  closeCropper();
}

function closeCropper() {
  cropperOpen.value = false;
  cropperField.value = null;
  cropperSource.value = null;
}

function clearImage() {
  if (imagePreview.value) URL.revokeObjectURL(imagePreview.value);
  imagePreview.value = null;
  imageFile.value = null;
}

function clearSilhouette() {
  if (silhouettePreview.value) URL.revokeObjectURL(silhouettePreview.value);
  silhouettePreview.value = null;
  silhouetteFile.value = null;
  overwriteConfirmed.value = false;
}

// ─── Delete confirmation ─────────────────────────────────────────────────────

const stickerToDelete = ref<Sticker | null>(null);
const deleting = ref(false);
const deleteError = ref("");

function openDelete(sticker: Sticker) {
  stickerToDelete.value = sticker;
  deleteError.value = "";
}

function closeDelete() {
  if (deleting.value) return;
  stickerToDelete.value = null;
  deleteError.value = "";
}

async function confirmDelete() {
  if (!stickerToDelete.value || deleting.value) return;
  deleting.value = true;
  const { ok, error } = await albumStore.deletePageSticker(
    albumCode.value,
    pageNumber.value,
    stickerToDelete.value.alb_fot_code,
  );
  deleting.value = false;
  if (!ok) {
    deleteError.value = error || "We couldn't delete the sticker.";
    return;
  }
  stickerToDelete.value = null;
}

// ─── Packages modal ──────────────────────────────────────────────────────────

const packagesSticker = ref<Sticker | null>(null);
const addQuantity = ref("");
const packageError = ref("");
const emptyConfirmOpen = ref(false);

const activePackage = computed<PackageSummary | null>(() =>
  packagesSticker.value ? packageFor(packagesSticker.value) : null,
);

function openPackages(sticker: Sticker) {
  packagesSticker.value = sticker;
  addQuantity.value = "";
  packageError.value = "";
  emptyConfirmOpen.value = false;
}

function closePackages() {
  packagesSticker.value = null;
  addQuantity.value = "";
  packageError.value = "";
  emptyConfirmOpen.value = false;
}

async function submitAddPackages() {
  if (!packagesSticker.value || mutatingPackages.value) return;
  const qty = Number(addQuantity.value);
  if (!Number.isInteger(qty) || qty < 1 || qty > 10000) {
    packageError.value = "Quantity must be an integer between 1 and 10000.";
    return;
  }
  packageError.value = "";
  const result = await albumStore.createPackages(
    albumCode.value,
    packagesSticker.value.alb_fot_page,
    packagesSticker.value.alb_fot_code,
    qty,
  );
  if (!result.ok) {
    packageError.value = result.error || "Could not add packages.";
    return;
  }
  addQuantity.value = "";
}

function openEmptyConfirm() {
  emptyConfirmOpen.value = true;
}

function closeEmptyConfirm() {
  emptyConfirmOpen.value = false;
}

async function confirmEmptyPool() {
  if (!packagesSticker.value || mutatingPackages.value) return;
  packageError.value = "";
  const result = await albumStore.deletePackages(
    albumCode.value,
    packagesSticker.value.alb_fot_page,
    packagesSticker.value.alb_fot_code,
  );
  if (!result.ok) {
    packageError.value = result.error || "Could not empty pool.";
    emptyConfirmOpen.value = false;
    return;
  }
  emptyConfirmOpen.value = false;
}
</script>

<template>
  <div class="p-4 sm:p-6 md:p-8 max-w-6xl mx-auto">
    <div class="mb-6 flex items-center gap-3 flex-wrap">
      <button
        class="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
        :class="
          theme === 'dark'
            ? 'bg-white/10 text-stone-200 hover:bg-white/20'
            : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
        "
        @click="router.push({ name: 'admin-album-edit', params: { id: albumCode } })"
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
        Back to album
      </button>
      <div class="flex-1">
        <h1 class="text-2xl sm:text-3xl font-bold" :class="themeColors.heading">
          Page {{ pageNumber }} stickers
        </h1>
        <p class="text-sm" :class="themeColors.body">
          <span class="font-mono">#{{ albumCode }}</span>
        </p>
      </div>
      <button
        type="button"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        :class="
          theme === 'dark'
            ? 'bg-white/15 text-white hover:bg-white/25'
            : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
        "
        :disabled="pageIsFull"
        :title="pageIsFull ? `This page already reached the ${MAX_STICKERS_PER_PAGE} sticker limit.` : undefined"
        @click="openCreate"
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
        New sticker
      </button>
    </div>

    <p v-if="errorPageStickers" class="mb-4 text-sm text-red-500">{{ errorPageStickers }}</p>
    <p v-if="pageIsFull" class="mb-4 text-sm" :class="themeColors.body">
      This page reached the maximum of {{ MAX_STICKERS_PER_PAGE }} stickers.
    </p>

    <div
      v-if="loadingPageStickers && pageStickers.length === 0"
      class="flex flex-col items-center justify-center py-16 gap-4"
    >
      <div
        class="w-12 h-12 rounded-full border-4 border-t-transparent animate-spin"
        :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
      ></div>
      <p :class="themeColors.body">Loading stickers...</p>
    </div>

    <div v-else-if="sortedStickers.length === 0" class="text-center py-16">
      <p :class="themeColors.body">No stickers on this page yet.</p>
      <button
        class="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        :class="
          theme === 'dark'
            ? 'bg-white/15 text-white hover:bg-white/25'
            : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
        "
        @click="openCreate"
      >
        Create the first sticker
      </button>
    </div>

    <div
      v-else
      class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4"
    >
      <div
        v-for="sticker in sortedStickers"
        :key="String(sticker.pkid)"
        :class="[
          'rounded-xl border overflow-hidden flex flex-col',
          theme === 'dark' ? 'border-white/10 bg-white/5' : 'border-stone-200 bg-stone-50',
        ]"
      >
        <div class="relative" :style="{ aspectRatio: '6 / 7' }">
          <AuthImg
            v-if="sticker.full_image_url"
            :src="sticker.full_image_url"
            :alt="sticker.alb_fot_tit"
            class="absolute inset-0 w-full h-full object-cover"
          />
          <div
            v-else
            class="absolute inset-0 flex items-center justify-center text-xs"
            :class="theme === 'dark' ? 'bg-black/30 text-stone-500' : 'bg-white text-stone-400'"
          >
            No image
          </div>
          <span
            class="absolute top-2 left-2 inline-flex items-center justify-center min-w-[1.75rem] h-7 px-2 rounded-full text-xs font-semibold backdrop-blur-sm"
            :class="theme === 'dark' ? 'bg-black/60 text-stone-100' : 'bg-white/90 text-stone-700'"
          >
            #{{ sticker.alb_fot_posici }}
          </span>
        </div>
        <div class="p-2 flex flex-col gap-1.5 flex-1">
          <p class="text-sm font-semibold line-clamp-1" :class="themeColors.heading">
            {{ sticker.alb_fot_tit || "Untitled" }}
          </p>
          <p class="text-xs line-clamp-2 flex-1" :class="themeColors.body">
            {{ sticker.alb_fot_des || sticker.alb_fot_desc || "—" }}
          </p>
          <div
            :class="[
              'flex items-center justify-between gap-1 px-2 py-1 rounded-lg text-[10px] font-medium',
              theme === 'dark' ? 'bg-white/5 text-stone-300' : 'bg-stone-100 text-stone-700',
            ]"
          >
            <span class="font-semibold">{{ packageFor(sticker).total }}</span>
            <span :title="'Available'" class="text-green-500">
              {{ packageFor(sticker).available }}
            </span>
            <span :title="'Assigned'" class="text-amber-500">
              {{ packageFor(sticker).assigned }}
            </span>
            <span :title="'Opened'" class="text-sky-500">
              {{ packageFor(sticker).opened }}
            </span>
          </div>
          <div class="flex items-center gap-1.5 mt-1">
            <button
              type="button"
              class="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium transition-colors"
              :class="
                theme === 'dark'
                  ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                  : 'bg-stone-200 text-stone-800 hover:bg-stone-300'
              "
              @click="openEdit(sticker)"
            >
              Edit
            </button>
            <button
              type="button"
              class="inline-flex items-center justify-center w-7 h-7 rounded-lg transition-colors"
              :class="
                theme === 'dark'
                  ? 'bg-white/15 text-stone-100 hover:bg-white/25'
                  : 'bg-stone-200 text-stone-800 hover:bg-stone-300'
              "
              :aria-label="'Manage packages'"
              :title="'Manage packages'"
              @click="openPackages(sticker)"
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
                <path
                  d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"
                />
                <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                <line x1="12" y1="22.08" x2="12" y2="12" />
              </svg>
            </button>
            <button
              type="button"
              class="inline-flex items-center justify-center w-7 h-7 rounded-lg transition-colors"
              :class="
                theme === 'dark'
                  ? 'bg-red-500/20 text-red-200 hover:bg-red-500/30'
                  : 'bg-red-100 text-red-700 hover:bg-red-200'
              "
              :aria-label="'Delete sticker'"
              @click="openDelete(sticker)"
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

    <!-- Form modal (create/edit sticker) -->
    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="formOpen"
          class="fixed inset-0 z-[100] flex items-center justify-center p-4"
          @click.self="closeForm"
        >
          <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="closeForm"></div>
          <form
            class="relative w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh]"
            :class="theme === 'dark' ? 'bg-stone-900 text-stone-100' : 'bg-white text-stone-900'"
            @submit.prevent="submitForm"
          >
            <header
              class="px-5 py-4 border-b flex items-center justify-between"
              :class="themeColors.divider"
            >
              <h2 class="text-lg font-semibold" :class="themeColors.heading">
                {{
                  formMode === "create"
                    ? "New sticker"
                    : `Edit sticker #${editingSticker?.alb_fot_posici ?? ""}`
                }}
              </h2>
              <button
                type="button"
                class="p-2 rounded-full transition-colors"
                :class="
                  theme === 'dark'
                    ? 'bg-white/10 text-white hover:bg-white/20'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                "
                :aria-label="'Close'"
                @click="closeForm"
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

            <div class="overflow-y-auto p-5 space-y-4">
              <div
                v-if="formError"
                :class="[
                  'rounded-xl px-4 py-3 text-sm flex items-start gap-2',
                  theme === 'dark'
                    ? 'bg-red-500/15 text-red-200 border border-red-500/30'
                    : 'bg-red-50 text-red-700 border border-red-200',
                ]"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  class="w-4 h-4 flex-shrink-0 mt-0.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{{ formError }}</span>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <UiInput
                  v-model="form.position"
                  label="Position"
                  type="number"
                  :min="1"
                  :max="MAX_STICKERS_PER_PAGE"
                  required
                  :tone="tone"
                />
                <UiInput v-model="form.title" label="Title" required :tone="tone" />
              </div>
              <UiTextarea v-model="form.description" label="Description" :rows="3" :tone="tone" />

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div
                  :class="[
                    'rounded-xl border p-3 flex flex-col gap-3',
                    theme === 'dark'
                      ? 'border-white/10 bg-white/5'
                      : 'border-stone-200 bg-stone-50',
                  ]"
                >
                  <div class="flex items-center justify-between gap-2">
                    <p class="text-sm font-medium" :class="themeColors.heading">Image</p>
                    <span
                      class="text-xs font-mono px-2 py-0.5 rounded-full"
                      :class="
                        theme === 'dark'
                          ? 'bg-white/10 text-stone-200'
                          : 'bg-stone-200 text-stone-700'
                      "
                    >
                      6:7
                    </span>
                  </div>
                  <div
                    :class="[
                      'w-full rounded-lg overflow-hidden flex items-center justify-center',
                      theme === 'dark' ? 'bg-black/30' : 'bg-white',
                    ]"
                    :style="{ aspectRatio: '6 / 7' }"
                  >
                    <img
                      v-if="imagePreview"
                      :src="imagePreview"
                      alt="Sticker preview"
                      class="w-full h-full object-cover"
                    />
                    <AuthImg
                      v-else-if="formMode === 'edit' && editingSticker?.full_image_url"
                      :src="editingSticker.full_image_url"
                      alt="Current sticker"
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
                        @change="pickFile('image', $event)"
                      />
                      {{ imageFile ? "Change" : "Upload" }}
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
                      @click="clearImage"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                <div
                  :class="[
                    'rounded-xl border p-3 flex flex-col gap-3',
                    theme === 'dark'
                      ? 'border-white/10 bg-white/5'
                      : 'border-stone-200 bg-stone-50',
                  ]"
                >
                  <div class="flex items-center justify-between gap-2">
                    <p class="text-sm font-medium" :class="themeColors.heading">Silhouette</p>
                    <span
                      class="text-xs font-mono px-2 py-0.5 rounded-full"
                      :class="
                        theme === 'dark'
                          ? 'bg-white/10 text-stone-200'
                          : 'bg-stone-200 text-stone-700'
                      "
                    >
                      6:7
                    </span>
                  </div>
                  <div
                    :class="[
                      'grid grid-cols-2 gap-1 p-1 rounded-lg',
                      theme === 'dark' ? 'bg-black/30' : 'bg-stone-200/70',
                    ]"
                  >
                    <button
                      type="button"
                      class="px-2 py-1.5 rounded-md text-xs font-medium transition-colors"
                      :class="
                        silhouetteMode === 'upload'
                          ? theme === 'dark'
                            ? 'bg-white/15 text-white'
                            : 'bg-white text-stone-900 shadow-sm'
                          : theme === 'dark'
                            ? 'text-stone-400 hover:text-stone-200'
                            : 'text-stone-500 hover:text-stone-700'
                      "
                      @click="setSilhouetteMode('upload')"
                    >
                      Upload new
                    </button>
                    <button
                      type="button"
                      class="px-2 py-1.5 rounded-md text-xs font-medium transition-colors"
                      :class="
                        silhouetteMode === 'existing'
                          ? theme === 'dark'
                            ? 'bg-white/15 text-white'
                            : 'bg-white text-stone-900 shadow-sm'
                          : theme === 'dark'
                            ? 'text-stone-400 hover:text-stone-200'
                            : 'text-stone-500 hover:text-stone-700'
                      "
                      @click="setSilhouetteMode('existing')"
                    >
                      Use existing
                    </button>
                  </div>
                  <div
                    :class="[
                      'relative w-full rounded-lg overflow-hidden flex items-center justify-center',
                      theme === 'dark' ? 'bg-black/30' : 'bg-white',
                    ]"
                    :style="{ aspectRatio: '6 / 7' }"
                  >
                    <img
                      v-if="silhouettePreview"
                      :src="silhouettePreview"
                      alt="Silhouette preview"
                      class="w-full h-full object-cover"
                    />
                    <AuthImg
                      v-else-if="selectedSilhouette?.url"
                      :src="selectedSilhouette.url"
                      alt="Selected silhouette"
                      class="w-full h-full object-cover"
                    />
                    <AuthImg
                      v-else-if="formMode === 'edit' && editingSticker?.silhouette_image_url"
                      :src="editingSticker.silhouette_image_url"
                      alt="Current silhouette"
                      class="w-full h-full object-cover"
                    />
                    <span
                      v-else
                      class="text-xs"
                      :class="theme === 'dark' ? 'text-stone-500' : 'text-stone-400'"
                    >
                      No silhouette
                    </span>
                    <span
                      v-if="
                        silhouettePreview ||
                        selectedSilhouette ||
                        (formMode === 'edit' && editingSticker?.silhouette_image_url)
                      "
                      class="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold backdrop-blur-sm"
                      :class="
                        theme === 'dark'
                          ? 'bg-black/60 text-stone-100'
                          : 'bg-white/90 text-stone-700'
                      "
                    >
                      {{
                        silhouettePreview ? "New file" : selectedSilhouette ? "Reused" : "Current"
                      }}
                    </span>
                  </div>
                  <div v-if="silhouetteMode === 'upload'" class="flex items-center gap-2">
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
                        @change="pickFile('silhouette_image', $event)"
                      />
                      {{ silhouetteFile ? "Change" : "Upload" }}
                    </label>
                    <button
                      v-if="silhouetteFile"
                      type="button"
                      :class="[
                        'text-xs font-medium px-3 py-2 rounded-lg transition-colors',
                        theme === 'dark'
                          ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200',
                      ]"
                      @click="clearSilhouette"
                    >
                      Reset
                    </button>
                  </div>
                  <div v-else class="flex flex-col gap-2">
                    <div v-if="loadingSilhouettes" class="flex items-center justify-center py-6">
                      <div
                        class="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin"
                        :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
                      ></div>
                    </div>
                    <p v-else-if="silhouettesError" class="text-xs text-red-500">
                      {{ silhouettesError }}
                      <button
                        type="button"
                        class="underline font-medium"
                        @click="ensureSilhouettesLoaded"
                      >
                        Retry
                      </button>
                    </p>
                    <p
                      v-else-if="silhouettes.length === 0"
                      class="text-xs"
                      :class="themeColors.body"
                    >
                      This album has no silhouettes yet.
                    </p>
                    <div v-else class="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                      <button
                        v-for="entry in silhouettes"
                        :key="entry.path"
                        type="button"
                        class="relative rounded-lg overflow-hidden border-2 transition-colors"
                        :class="
                          entry.path === selectedSilhouettePath
                            ? 'border-[#167a76]'
                            : theme === 'dark'
                              ? 'border-transparent hover:border-white/30'
                              : 'border-transparent hover:border-stone-300'
                        "
                        :style="{ aspectRatio: '6 / 7' }"
                        :aria-label="'Select silhouette'"
                        @click="selectSilhouette(entry)"
                      >
                        <AuthImg
                          v-if="entry.url"
                          :src="entry.url"
                          alt="Album silhouette"
                          class="absolute inset-0 w-full h-full object-cover"
                        />
                        <span
                          v-else
                          class="absolute inset-0 flex items-center justify-center text-xs"
                          :class="
                            theme === 'dark'
                              ? 'bg-black/30 text-stone-500'
                              : 'bg-white text-stone-400'
                          "
                        >
                          ?
                        </span>
                        <span
                          v-if="entry.count > 1"
                          class="absolute top-1 right-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold backdrop-blur-sm"
                          :class="
                            theme === 'dark'
                              ? 'bg-black/60 text-stone-100'
                              : 'bg-white/90 text-stone-700'
                          "
                          :title="`Used by ${entry.count} stickers`"
                        >
                          ×{{ entry.count }}
                        </span>
                        <span
                          v-if="entry.path === currentSilhouettePath"
                          class="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#167a76] text-white"
                        >
                          In use
                        </span>
                        <span
                          v-if="entry.path === selectedSilhouettePath"
                          class="absolute inset-0 flex items-center justify-center bg-black/30"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            class="w-6 h-6 text-white drop-shadow"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="3"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          >
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        </span>
                      </button>
                    </div>
                    <button
                      v-if="selectedSilhouettePath"
                      type="button"
                      :class="[
                        'self-start text-xs font-medium px-3 py-1.5 rounded-lg transition-colors',
                        theme === 'dark'
                          ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200',
                      ]"
                      @click="selectedSilhouettePath = null"
                    >
                      Clear selection
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <footer
              class="px-5 py-4 border-t flex items-center justify-end gap-2"
              :class="themeColors.divider"
            >
              <button
                type="button"
                class="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                :class="
                  theme === 'dark'
                    ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                "
                :disabled="submitting"
                @click="closeForm"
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
                {{
                  submitting
                    ? "Saving..."
                    : formMode === "create"
                      ? "Create sticker"
                      : "Save changes"
                }}
              </button>
            </footer>
          </form>
        </div>
      </Transition>
    </Teleport>

    <!-- Cropper modal -->
    <ImageCropperModal
      :open="cropperOpen"
      :source="cropperSource"
      :aspect-ratio="STICKER_ASPECT"
      :title="cropperTitle"
      :file-name="cropperSource?.name"
      @confirm="handleCropConfirm"
      @cancel="closeCropper"
    />

    <!-- Manage packages modal -->
    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="packagesSticker"
          class="fixed inset-0 z-[100] flex items-center justify-center p-4"
          @click.self="closePackages"
        >
          <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="closePackages"></div>
          <div
            class="relative w-full max-w-lg rounded-2xl shadow-2xl flex flex-col max-h-[90vh]"
            :class="theme === 'dark' ? 'bg-stone-900 text-stone-100' : 'bg-white text-stone-900'"
          >
            <header
              class="px-5 py-4 border-b flex items-center justify-between"
              :class="themeColors.divider"
            >
              <div>
                <h2 class="text-lg font-semibold" :class="themeColors.heading">Manage packages</h2>
                <p class="text-xs" :class="themeColors.body">
                  Sticker #{{ packagesSticker.alb_fot_posici }} ·
                  {{ packagesSticker.alb_fot_tit || "Untitled" }}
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
                @click="closePackages"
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

            <div class="flex-1 overflow-y-auto p-5 grid gap-5">
              <div class="grid grid-cols-2 gap-3">
                <div
                  :class="[
                    'rounded-xl p-3 flex flex-col gap-1',
                    theme === 'dark' ? 'bg-white/10' : 'bg-stone-100',
                  ]"
                >
                  <span class="text-xs uppercase tracking-wide" :class="themeColors.body">
                    Total
                  </span>
                  <span class="text-2xl font-bold" :class="themeColors.heading">
                    {{ activePackage?.total ?? 0 }}
                  </span>
                </div>
                <div
                  :class="[
                    'rounded-xl p-3 flex flex-col gap-1',
                    theme === 'dark' ? 'bg-green-500/10' : 'bg-green-50',
                  ]"
                >
                  <span class="text-xs uppercase tracking-wide text-green-600">Available</span>
                  <span class="text-2xl font-bold text-green-600">
                    {{ activePackage?.available ?? 0 }}
                  </span>
                </div>
                <div
                  :class="[
                    'rounded-xl p-3 flex flex-col gap-1',
                    theme === 'dark' ? 'bg-amber-500/10' : 'bg-amber-50',
                  ]"
                >
                  <span class="text-xs uppercase tracking-wide text-amber-600">Assigned</span>
                  <span class="text-2xl font-bold text-amber-600">
                    {{ activePackage?.assigned ?? 0 }}
                  </span>
                </div>
                <div
                  :class="[
                    'rounded-xl p-3 flex flex-col gap-1',
                    theme === 'dark' ? 'bg-sky-500/10' : 'bg-sky-50',
                  ]"
                >
                  <span class="text-xs uppercase tracking-wide text-sky-600">Opened</span>
                  <span class="text-2xl font-bold text-sky-600">
                    {{ activePackage?.opened ?? 0 }}
                  </span>
                </div>
              </div>

              <form class="grid gap-3" @submit.prevent="submitAddPackages">
                <h3 class="text-sm font-semibold" :class="themeColors.heading">Add copies</h3>
                <UiInput
                  v-model="addQuantity"
                  type="number"
                  placeholder="Quantity (1-10000)"
                  :tone="tone"
                />
                <button
                  type="submit"
                  class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  :class="
                    theme === 'dark'
                      ? 'bg-white/15 text-white hover:bg-white/25'
                      : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
                  "
                  :disabled="mutatingPackages || !addQuantity"
                >
                  <span
                    v-if="mutatingPackages"
                    class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
                  ></span>
                  {{ mutatingPackages ? "Adding..." : `Add ${addQuantity} copies`.trim() }}
                </button>
              </form>

              <div class="border-t pt-4 grid gap-2" :class="themeColors.divider">
                <h3 class="text-sm font-semibold text-red-500">Empty pool</h3>
                <p class="text-xs" :class="themeColors.body">
                  Deletes every package of this sticker, including assigned and opened ones.
                </p>
                <button
                  type="button"
                  class="self-start inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40"
                  :class="
                    theme === 'dark'
                      ? 'bg-red-500/20 text-red-200 hover:bg-red-500/30'
                      : 'bg-red-100 text-red-700 hover:bg-red-200'
                  "
                  :disabled="mutatingPackages || (activePackage?.total ?? 0) === 0"
                  @click="openEmptyConfirm"
                >
                  Empty pool
                </button>
              </div>

              <p v-if="packageError" class="text-sm text-red-500">{{ packageError }}</p>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Empty pool confirmation -->
    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="emptyConfirmOpen"
          class="fixed inset-0 z-[110] flex items-center justify-center p-4"
          @click.self="closeEmptyConfirm"
        >
          <div
            class="absolute inset-0 bg-black/60 backdrop-blur-sm"
            @click="closeEmptyConfirm"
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
                <h2 class="text-lg font-semibold" :class="themeColors.heading">
                  Empty package pool
                </h2>
                <p class="text-sm" :class="themeColors.body">
                  This will delete all packages of this sticker, including opened ones. Continue?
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
                :disabled="mutatingPackages"
                @click="closeEmptyConfirm"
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
                :disabled="mutatingPackages"
                @click="confirmEmptyPool"
              >
                <span
                  v-if="mutatingPackages"
                  class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
                ></span>
                {{ mutatingPackages ? "Emptying..." : "Empty pool" }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Shared-silhouette overwrite warning -->
    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="overwriteWarningOpen"
          class="fixed inset-0 z-[110] flex items-center justify-center p-4"
          @click.self="cancelOverwrite"
        >
          <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="cancelOverwrite"></div>
          <div
            class="relative w-full max-w-md rounded-2xl shadow-2xl p-6"
            :class="theme === 'dark' ? 'bg-stone-900 text-stone-100' : 'bg-white text-stone-900'"
          >
            <div class="flex items-center gap-3 mb-4">
              <span
                class="inline-flex items-center justify-center w-10 h-10 rounded-full flex-shrink-0"
                :class="
                  theme === 'dark'
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'bg-amber-100 text-amber-700'
                "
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
                <h2 class="text-lg font-semibold" :class="themeColors.heading">
                  Shared silhouette
                </h2>
                <p class="text-sm" :class="themeColors.body">
                  This silhouette is used by
                  <span class="font-semibold">{{ overwriteSharedCount }} stickers</span>. Uploading
                  a new file will replace the silhouette for all of them. Continue?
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
                @click="cancelOverwrite"
              >
                Cancel
              </button>
              <button
                type="button"
                class="px-5 py-2 rounded-lg text-sm font-medium transition-colors"
                :class="
                  theme === 'dark'
                    ? 'bg-amber-500/80 text-white hover:bg-amber-500'
                    : 'bg-amber-600 text-white hover:bg-amber-700'
                "
                @click="confirmOverwrite"
              >
                Replace for all
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Delete confirmation -->
    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="stickerToDelete"
          class="fixed inset-0 z-[100] flex items-center justify-center p-4"
          @click.self="closeDelete"
        >
          <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="closeDelete"></div>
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
                <h2 class="text-lg font-semibold" :class="themeColors.heading">Delete sticker</h2>
                <p class="text-sm" :class="themeColors.body">
                  Sticker
                  <span class="font-semibold">#{{ stickerToDelete.alb_fot_posici }}</span> ({{
                    stickerToDelete.alb_fot_tit || "Untitled"
                  }}) will be removed permanently.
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
                @click="closeDelete"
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
                {{ deleting ? "Deleting..." : "Delete sticker" }}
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
