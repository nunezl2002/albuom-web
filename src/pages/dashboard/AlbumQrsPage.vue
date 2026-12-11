<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, type Ref, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { useRoute, useRouter } from "vue-router";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import { useAlbumStore } from "@/stores/album";
import { useQrStore, type AlbumQr, type QrPrizeType, type QrStatus } from "@/stores/qr";
import { downloadQrPng, generateQrDataUrl, qrUrlForToken } from "@/utils/qr";
import AuthImg from "@/components/ui/AuthImg.vue";
import QrImage from "@/components/qr/QrImage.vue";
import UiInput from "@/components/ui/UiInput.vue";
import UiSelect from "@/components/ui/UiSelect.vue";

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));

const route = useRoute();
const router = useRouter();
const albumStore = useAlbumStore();
const qrStore = useQrStore();

const { myAlbumDetail, albumPages, loadingAlbumPages, pageStickers, loadingPageStickers } =
  storeToRefs(albumStore);
const { qrs, qrsPagination, loadingQrs, errorQrs, creatingQrs } = storeToRefs(qrStore);

const albumCode = computed(() => route.params.id as string);
const currentPage = ref(1);
const statusFilter = ref<QrStatus>("available");

const lastPage = computed(() => qrsPagination.value?.last_page ?? 1);
const total = computed(() => qrsPagination.value?.total ?? 0);
const fromItem = computed(() => qrsPagination.value?.from ?? 0);
const toItem = computed(() => qrsPagination.value?.to ?? 0);

async function loadQrs(page: number) {
  currentPage.value = page;
  await qrStore.fetchAlbumQrs(albumCode.value, statusFilter.value, page);
}

function setFilter(status: QrStatus) {
  if (statusFilter.value === status) return;
  statusFilter.value = status;
  loadQrs(1);
}

async function ensureAlbumLoaded() {
  if (!myAlbumDetail.value || myAlbumDetail.value.alb_cli_code !== albumCode.value) {
    await albumStore.fetchMyAlbumDetail(albumCode.value);
  }
}

async function init() {
  await ensureAlbumLoaded();
  if (myAlbumDetail.value) {
    await loadQrs(1);
  }
}

onMounted(init);

watch(albumCode, async (newCode, oldCode) => {
  if (newCode && newCode !== oldCode) await init();
});

function goBack() {
  router.push({ name: "admin-album-edit", params: { id: albumCode.value } });
}

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ─── Copy URL ────────────────────────────────────────────────────────────────

const copiedPkid = ref<number | null>(null);
let copiedTimer: ReturnType<typeof setTimeout> | null = null;

async function copyUrl(qr: AlbumQr) {
  try {
    await navigator.clipboard.writeText(qrUrlForToken(qr.token));
    copiedPkid.value = qr.pkid;
    if (copiedTimer) clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => (copiedPkid.value = null), 1500);
  } catch {
    // clipboard unavailable (unlikely in modern browsers); nothing to show
  }
}

onBeforeUnmount(() => {
  if (copiedTimer) clearTimeout(copiedTimer);
});

// ─── Create modal ────────────────────────────────────────────────────────────

const showCreateModal = ref(false);
const createError = ref("");
const quantity = ref("1");
const prizeType = ref<string>("random");
const selectedPage = ref("");
const selectedStickerCode = ref("");

const prizeTypeOptions = [
  { label: "Random sticker", value: "random" },
  { label: "Specific sticker", value: "specific" },
];

const pageOptions = computed(() =>
  albumPages.value.map((p) => ({
    label: `Page ${p.alb_fot_page}`,
    value: String(p.alb_fot_page),
  })),
);

const stickerOptions = computed(() =>
  [...pageStickers.value]
    .sort((a, b) => Number(a.alb_fot_posici) - Number(b.alb_fot_posici))
    .map((s) => ({
      label: `#${s.alb_fot_posici} — ${s.alb_fot_tit || "Untitled"}`,
      value: String(s.alb_fot_code),
    })),
);

const selectedSticker = computed(() =>
  pageStickers.value.find((s) => String(s.alb_fot_code) === selectedStickerCode.value),
);

async function openCreateModal() {
  createError.value = "";
  quantity.value = "1";
  prizeType.value = "random";
  selectedPage.value = "";
  selectedStickerCode.value = "";
  showCreateModal.value = true;
  if (albumPages.value.length === 0) {
    await albumStore.fetchAlbumPages(albumCode.value);
  }
}

function closeCreateModal() {
  if (creatingQrs.value) return;
  showCreateModal.value = false;
  createError.value = "";
}

watch(selectedPage, async (page) => {
  selectedStickerCode.value = "";
  if (page) {
    await albumStore.fetchPageStickers(albumCode.value, page);
  }
});

async function submitCreate() {
  if (creatingQrs.value) return;
  createError.value = "";

  const qty = Number(quantity.value);
  if (!Number.isInteger(qty) || qty < 1 || qty > 1000) {
    createError.value = "Quantity must be a whole number between 1 and 1000.";
    return;
  }

  const payload: Parameters<typeof qrStore.createAlbumQrs>[1] = {
    quantity: qty,
    prize_type: prizeType.value as QrPrizeType,
  };
  if (prizeType.value === "specific") {
    const sticker = selectedSticker.value;
    if (!sticker) {
      createError.value = "Select the prize sticker.";
      return;
    }
    payload.page = Number(sticker.alb_fot_page);
    payload.position = Number(sticker.alb_fot_posici);
    payload.sticker_code = Number(sticker.alb_fot_code);
  }

  const { ok, qrs: created, error } = await qrStore.createAlbumQrs(albumCode.value, payload);
  if (!ok) {
    createError.value = error || "We couldn't create the QR codes.";
    return;
  }
  showCreateModal.value = false;
  createdQrs.value = created ?? [];
  statusFilter.value = "available";
  await loadQrs(1);
}

// ─── Created QRs modal (download / print) ────────────────────────────────────

const createdQrs = ref<AlbumQr[] | null>(null);
const downloadingAll = ref(false);
const downloadProgress = ref(0);
const printError = ref("");

function closeCreatedModal() {
  if (downloadingAll.value) return;
  createdQrs.value = null;
  printError.value = "";
}

async function downloadAll() {
  if (!createdQrs.value?.length || downloadingAll.value) return;
  downloadingAll.value = true;
  downloadProgress.value = 0;
  try {
    for (const qr of createdQrs.value) {
      await downloadQrPng(qr.token);
      downloadProgress.value += 1;
      // Small pause so the browser doesn't collapse rapid consecutive downloads
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  } finally {
    downloadingAll.value = false;
  }
}

async function printAll() {
  if (!createdQrs.value?.length) return;
  printError.value = "";
  const items = await Promise.all(
    createdQrs.value.map(async (qr) => ({
      dataUrl: await generateQrDataUrl(qrUrlForToken(qr.token), 512),
      url: qrUrlForToken(qr.token),
    })),
  );
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    printError.value = "The print window was blocked by the browser. Allow pop-ups and try again.";
    return;
  }
  const cells = items
    .map(
      (item) => `
        <div class="qr-cell">
          <img src="${item.dataUrl}" alt="QR code" />
          <p>${item.url}</p>
        </div>`,
    )
    .join("");
  printWindow.document.write(`<!doctype html>
    <html>
      <head>
        <title>QR codes</title>
        <style>
          body { font-family: sans-serif; margin: 16px; }
          .qr-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
          .qr-cell { text-align: center; break-inside: avoid; page-break-inside: avoid; }
          .qr-cell img { width: 100%; max-width: 220px; }
          .qr-cell p { font-size: 9px; word-break: break-all; margin: 4px 0 0; }
        </style>
      </head>
      <body>
        <div class="qr-grid">${cells}</div>
      </body>
    </html>`);
  printWindow.document.close();
  printWindow.focus();
  // Give the window a beat to render the data URLs before opening the print dialog
  setTimeout(() => printWindow.print(), 300);
}

// ─── Delete confirmation ─────────────────────────────────────────────────────

const qrToDelete = ref<AlbumQr | null>(null);
const deleting = ref(false);
const deleteError = ref("");

function openDeleteModal(qr: AlbumQr) {
  qrToDelete.value = qr;
  deleteError.value = "";
}

function closeDeleteModal() {
  if (deleting.value) return;
  qrToDelete.value = null;
  deleteError.value = "";
}

async function confirmDelete() {
  if (!qrToDelete.value || deleting.value) return;
  deleting.value = true;
  deleteError.value = "";
  const { ok, error } = await qrStore.deleteAlbumQr(albumCode.value, qrToDelete.value.pkid);
  deleting.value = false;
  if (!ok) {
    deleteError.value = error || "We couldn't delete the QR code.";
    return;
  }
  qrToDelete.value = null;
  if (qrs.value.length === 0 && currentPage.value > 1) {
    await loadQrs(currentPage.value - 1);
  }
}

// ─── Keyboard ────────────────────────────────────────────────────────────────

function handleKeydown(e: KeyboardEvent) {
  if (e.key === "Escape") {
    if (qrToDelete.value && !deleting.value) closeDeleteModal();
    else if (createdQrs.value && !downloadingAll.value) closeCreatedModal();
    else if (showCreateModal.value && !creatingQrs.value) closeCreateModal();
  }
}

onMounted(() => window.addEventListener("keydown", handleKeydown));
onBeforeUnmount(() => window.removeEventListener("keydown", handleKeydown));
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
        <h1 class="text-2xl sm:text-3xl font-bold" :class="themeColors.heading">QR codes</h1>
        <p class="text-sm" :class="themeColors.body">
          <span v-if="myAlbumDetail">
            {{ myAlbumDetail.alb_cli_name }} ·
            <span class="font-semibold" :class="themeColors.heading">{{ total }}</span>
            {{ total === 1 ? "QR code" : "QR codes" }}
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
        @click="openCreateModal"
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
        Create QRs
      </button>
    </div>

    <div
      class="mb-4 inline-flex rounded-lg p-1"
      :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-100'"
    >
      <button
        v-for="option in [
          { label: 'Available', value: 'available' as QrStatus },
          { label: 'Redeemed', value: 'redeemed' as QrStatus },
        ]"
        :key="option.value"
        type="button"
        class="px-4 py-1.5 rounded-md text-sm font-medium transition-colors"
        :class="
          statusFilter === option.value
            ? theme === 'dark'
              ? 'bg-white/20 text-white'
              : 'bg-white text-stone-900 shadow-sm'
            : theme === 'dark'
              ? 'text-stone-400 hover:text-stone-200'
              : 'text-stone-500 hover:text-stone-700'
        "
        @click="setFilter(option.value)"
      >
        {{ option.label }}
      </button>
    </div>

    <p v-if="errorQrs" class="mb-4 text-sm text-red-500">{{ errorQrs }}</p>

    <div
      v-if="loadingQrs && qrs.length === 0"
      class="flex flex-col items-center justify-center py-16 gap-4"
    >
      <div
        class="w-12 h-12 rounded-full border-4 border-t-transparent animate-spin"
        :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
      ></div>
      <p :class="themeColors.body">Loading QR codes...</p>
    </div>

    <div
      v-else-if="!loadingQrs && qrs.length === 0"
      :class="['text-sm py-12 text-center', themeColors.body]"
    >
      {{
        statusFilter === "available"
          ? "No available QR codes yet. Create some to get started."
          : "No redeemed QR codes yet."
      }}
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
                <th class="px-4 py-3 font-semibold w-20">QR</th>
                <th class="px-4 py-3 font-semibold">Prize</th>
                <th class="px-4 py-3 font-semibold w-28">Status</th>
                <th class="px-4 py-3 font-semibold w-44">
                  {{ statusFilter === "redeemed" ? "Redeemed by" : "Created" }}
                </th>
                <th class="px-4 py-3 font-semibold w-36 text-right">Actions</th>
              </tr>
            </thead>
            <tbody
              :class="theme === 'dark' ? 'divide-y divide-white/10' : 'divide-y divide-stone-200'"
            >
              <tr
                v-for="qr in qrs"
                :key="qr.pkid"
                :class="theme === 'dark' ? 'hover:bg-white/5' : 'hover:bg-stone-50'"
              >
                <td class="px-4 py-3 align-top">
                  <QrImage :token="qr.token" :size="56" />
                </td>
                <td class="px-4 py-3 align-top">
                  <div v-if="qr.prize_type === 'random'">
                    <span
                      class="text-xs font-semibold uppercase tracking-wide px-2 py-1 rounded-full"
                      :class="
                        theme === 'dark'
                          ? 'bg-indigo-500/20 text-indigo-200'
                          : 'bg-indigo-100 text-indigo-700'
                      "
                    >
                      Random
                    </span>
                  </div>
                  <div v-else class="flex items-center gap-3 min-w-0">
                    <div
                      v-if="qr.sticker"
                      class="flex-shrink-0 w-10 h-12 rounded overflow-hidden border"
                      :class="
                        theme === 'dark'
                          ? 'border-white/10 bg-black/30'
                          : 'border-stone-200 bg-stone-50'
                      "
                    >
                      <AuthImg
                        :src="qr.sticker.full_image_url"
                        alt="Prize sticker"
                        class="w-full h-full object-cover"
                      />
                    </div>
                    <div class="min-w-0">
                      <p class="truncate font-medium" :class="themeColors.heading">
                        {{ qr.sticker ? qr.sticker.alb_fot_tit || "Untitled" : "Sticker deleted" }}
                      </p>
                      <p class="text-xs" :class="themeColors.body">
                        Page {{ qr.sticker_page }} · Pos {{ qr.sticker_position }}
                      </p>
                    </div>
                  </div>
                </td>
                <td class="px-4 py-3 align-top">
                  <span
                    class="text-xs font-semibold uppercase tracking-wide px-2 py-1 rounded-full"
                    :class="
                      qr.redeemed_at
                        ? theme === 'dark'
                          ? 'bg-stone-500/20 text-stone-300'
                          : 'bg-stone-200 text-stone-600'
                        : theme === 'dark'
                          ? 'bg-emerald-500/20 text-emerald-200'
                          : 'bg-emerald-100 text-emerald-700'
                    "
                  >
                    {{ qr.redeemed_at ? "Redeemed" : "Available" }}
                  </span>
                </td>
                <td class="px-4 py-3 align-top">
                  <template v-if="qr.redeemed_at">
                    <p class="font-medium" :class="themeColors.heading">
                      {{ qr.redeemer?.username ?? "—" }}
                    </p>
                    <p class="text-xs" :class="themeColors.body">
                      {{ formatDate(qr.redeemed_at) }}
                    </p>
                  </template>
                  <p v-else class="text-xs" :class="themeColors.body">
                    {{ formatDate(qr.created_at) }}
                  </p>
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
                      aria-label="Download QR"
                      title="Download PNG"
                      @click="downloadQrPng(qr.token)"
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
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      class="inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors"
                      :class="
                        copiedPkid === qr.pkid
                          ? theme === 'dark'
                            ? 'bg-emerald-500/20 text-emerald-200'
                            : 'bg-emerald-100 text-emerald-700'
                          : theme === 'dark'
                            ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                            : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                      "
                      aria-label="Copy URL"
                      :title="copiedPkid === qr.pkid ? 'Copied!' : 'Copy URL'"
                      @click="copyUrl(qr)"
                    >
                      <svg
                        v-if="copiedPkid === qr.pkid"
                        xmlns="http://www.w3.org/2000/svg"
                        class="w-4 h-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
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
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                    </button>
                    <button
                      v-if="!qr.redeemed_at"
                      type="button"
                      class="inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors"
                      :class="
                        theme === 'dark'
                          ? 'bg-red-500/20 text-red-200 hover:bg-red-500/30'
                          : 'bg-red-100 text-red-700 hover:bg-red-200'
                      "
                      aria-label="Delete QR"
                      title="Delete"
                      @click="openDeleteModal(qr)"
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
            :disabled="currentPage <= 1 || loadingQrs"
            @click="loadQrs(currentPage - 1)"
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
            :disabled="currentPage >= lastPage || loadingQrs"
            @click="loadQrs(currentPage + 1)"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- Create QRs modal -->
    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="showCreateModal"
          class="fixed inset-0 z-[100] flex items-center justify-center p-4"
          @click.self="closeCreateModal"
        >
          <div
            class="absolute inset-0 bg-black/60 backdrop-blur-sm"
            @click="closeCreateModal"
          ></div>
          <div
            class="relative w-full max-w-md rounded-2xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto"
            :class="theme === 'dark' ? 'bg-stone-900 text-stone-100' : 'bg-white text-stone-900'"
          >
            <h2 class="text-lg font-semibold mb-1" :class="themeColors.heading">Create QR codes</h2>
            <p class="text-sm mb-4" :class="themeColors.body">
              Each QR is single-use: the first collector who scans it wins the prize.
            </p>

            <form class="space-y-4" @submit.prevent="submitCreate">
              <p v-if="createError" class="rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-500">
                {{ createError }}
              </p>

              <UiInput
                v-model="quantity"
                label="Quantity (1–1000)"
                type="number"
                required
                :tone="theme"
              />

              <UiSelect
                v-model="prizeType"
                label="Prize type"
                :options="prizeTypeOptions"
                :tone="theme"
              />

              <template v-if="prizeType === 'specific'">
                <div
                  v-if="loadingAlbumPages"
                  class="flex items-center gap-2 text-sm"
                  :class="themeColors.body"
                >
                  <span
                    class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
                  ></span>
                  Loading pages...
                </div>
                <UiSelect
                  v-else
                  v-model="selectedPage"
                  label="Album page"
                  :options="pageOptions"
                  :tone="theme"
                />

                <template v-if="selectedPage">
                  <div
                    v-if="loadingPageStickers"
                    class="flex items-center gap-2 text-sm"
                    :class="themeColors.body"
                  >
                    <span
                      class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
                    ></span>
                    Loading stickers...
                  </div>
                  <template v-else>
                    <p v-if="stickerOptions.length === 0" class="text-sm" :class="themeColors.body">
                      This page has no stickers yet.
                    </p>
                    <UiSelect
                      v-else
                      v-model="selectedStickerCode"
                      label="Prize sticker"
                      :options="stickerOptions"
                      :tone="theme"
                    />
                  </template>
                </template>

                <div v-if="selectedSticker" class="flex items-center gap-3">
                  <div
                    class="w-12 h-14 rounded overflow-hidden border flex-shrink-0"
                    :class="
                      theme === 'dark'
                        ? 'border-white/10 bg-black/30'
                        : 'border-stone-200 bg-stone-50'
                    "
                  >
                    <AuthImg
                      :src="selectedSticker.full_image_url"
                      alt="Selected sticker"
                      class="w-full h-full object-cover"
                    />
                  </div>
                  <p class="text-sm" :class="themeColors.body">
                    {{ selectedSticker.alb_fot_tit || "Untitled" }} · Page
                    {{ selectedSticker.alb_fot_page }} · Pos {{ selectedSticker.alb_fot_posici }}
                  </p>
                </div>
              </template>

              <div class="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  class="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                  :class="
                    theme === 'dark'
                      ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  "
                  :disabled="creatingQrs"
                  @click="closeCreateModal"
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
                  :disabled="creatingQrs"
                >
                  <span
                    v-if="creatingQrs"
                    class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
                  ></span>
                  {{ creatingQrs ? "Creating..." : "Create" }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Created QRs modal -->
    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="createdQrs"
          class="fixed inset-0 z-[100] flex items-center justify-center p-4"
          @click.self="closeCreatedModal"
        >
          <div
            class="absolute inset-0 bg-black/60 backdrop-blur-sm"
            @click="closeCreatedModal"
          ></div>
          <div
            class="relative w-full max-w-lg rounded-2xl shadow-2xl p-6 max-h-[90vh] flex flex-col"
            :class="theme === 'dark' ? 'bg-stone-900 text-stone-100' : 'bg-white text-stone-900'"
          >
            <h2 class="text-lg font-semibold mb-1" :class="themeColors.heading">
              {{ createdQrs.length }} {{ createdQrs.length === 1 ? "QR code" : "QR codes" }} created
            </h2>
            <p class="text-sm mb-4" :class="themeColors.body">
              Download or print them now — you can also find them later in the Available list.
            </p>

            <p
              v-if="printError"
              class="mb-3 rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-500"
            >
              {{ printError }}
            </p>

            <div class="flex items-center gap-2 mb-4">
              <button
                type="button"
                class="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                :class="
                  theme === 'dark'
                    ? 'bg-white/15 text-white hover:bg-white/25'
                    : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
                "
                :disabled="downloadingAll"
                @click="downloadAll"
              >
                <span
                  v-if="downloadingAll"
                  class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
                ></span>
                {{
                  downloadingAll
                    ? `Downloading ${downloadProgress}/${createdQrs.length}...`
                    : "Download all"
                }}
              </button>
              <button
                type="button"
                class="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                :class="
                  theme === 'dark'
                    ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                "
                :disabled="downloadingAll"
                @click="printAll"
              >
                Print all
              </button>
            </div>

            <div
              class="flex-1 overflow-y-auto rounded-xl border divide-y"
              :class="
                theme === 'dark'
                  ? 'border-white/10 divide-white/10'
                  : 'border-stone-200 divide-stone-200'
              "
            >
              <div
                v-for="qr in createdQrs"
                :key="qr.pkid"
                class="flex items-center gap-3 px-3 py-2"
              >
                <QrImage :token="qr.token" :size="48" />
                <p class="flex-1 min-w-0 truncate font-mono text-xs" :class="themeColors.body">
                  {{ qr.token }}
                </p>
                <button
                  type="button"
                  class="inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors flex-shrink-0"
                  :class="
                    theme === 'dark'
                      ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  "
                  aria-label="Download QR"
                  title="Download PNG"
                  @click="downloadQrPng(qr.token)"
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
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                </button>
              </div>
            </div>

            <div class="flex justify-end pt-4">
              <button
                type="button"
                class="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                :class="
                  theme === 'dark'
                    ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                "
                :disabled="downloadingAll"
                @click="closeCreatedModal"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Delete confirmation modal -->
    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="qrToDelete"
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
                <h2 class="text-lg font-semibold" :class="themeColors.heading">Delete QR code</h2>
                <p class="text-sm" :class="themeColors.body">
                  This QR will stop working permanently.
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
                {{ deleting ? "Deleting..." : "Delete QR" }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
/* Vue <Transition name="fade"> requires these classes; not expressible with Tailwind utilities */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
