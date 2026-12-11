<script setup lang="ts">
import { computed, inject, ref, watch, type Ref } from "vue";
import { Cropper, type CropperResult } from "vue-advanced-cropper";
import "vue-advanced-cropper/dist/style.css";
import { getThemeColors, type ThemeMode } from "@/theme/colors";

const props = defineProps<{
  open: boolean;
  source: File | null;
  aspectRatio: number;
  title?: string;
  fileName?: string;
  maxOutputSize?: number;
  outputFormat?: "image/png" | "image/jpeg" | "image/webp";
  outputQuality?: number;
}>();

const emit = defineEmits<{
  (e: "confirm", file: File): void;
  (e: "cancel"): void;
}>();

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));

const imageSrc = ref<string | null>(null);
const cropperRef = ref<InstanceType<typeof Cropper> | null>(null);
const processing = ref(false);

const stencilRatio = computed(() => ({
  aspectRatio: props.aspectRatio,
}));

watch(
  () => props.source,
  (file) => {
    if (imageSrc.value) URL.revokeObjectURL(imageSrc.value);
    imageSrc.value = file ? URL.createObjectURL(file) : null;
  },
  { immediate: true },
);

watch(
  () => props.open,
  (open) => {
    if (!open && imageSrc.value) {
      URL.revokeObjectURL(imageSrc.value);
      imageSrc.value = null;
    }
  },
);

function cancel() {
  emit("cancel");
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function buildCanvasFromCoordinates(
  result: CropperResult,
): Promise<HTMLCanvasElement | null> {
  if (!imageSrc.value || !result.coordinates) return null;
  const img = await loadImage(imageSrc.value);
  const { left, top, width, height } = result.coordinates;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(
    img,
    Math.max(0, Math.round(left)),
    Math.max(0, Math.round(top)),
    Math.round(width),
    Math.round(height),
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return canvas;
}

function resizeCanvasIfNeeded(canvas: HTMLCanvasElement, max: number): HTMLCanvasElement {
  if (canvas.width <= max && canvas.height <= max) return canvas;
  const scale = max / Math.max(canvas.width, canvas.height);
  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(canvas.width * scale));
  out.height = Math.max(1, Math.round(canvas.height * scale));
  const ctx = out.getContext("2d");
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(canvas, 0, 0, out.width, out.height);
  return out;
}

async function confirm() {
  if (!cropperRef.value || processing.value) return;
  processing.value = true;
  try {
    const result = cropperRef.value.getResult() as CropperResult;
    let canvas: HTMLCanvasElement | null | undefined = result.canvas;
    if (!canvas) {
      canvas = await buildCanvasFromCoordinates(result);
    }
    if (!canvas) return;
    if (props.maxOutputSize && props.maxOutputSize > 0) {
      canvas = resizeCanvasIfNeeded(canvas, props.maxOutputSize);
    }
    const format = props.outputFormat || "image/png";
    const quality = typeof props.outputQuality === "number" ? props.outputQuality : 1;
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas!.toBlob(resolve, format, quality),
    );
    if (!blob) return;
    const baseName = (props.fileName || "image").replace(/\.[^.]+$/, "");
    const ext = format === "image/jpeg" ? "jpg" : format === "image/webp" ? "webp" : "png";
    const file = new File([blob], `${baseName}.${ext}`, { type: format });
    emit("confirm", file);
  } finally {
    processing.value = false;
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="open"
        class="fixed inset-0 z-[110] flex items-center justify-center p-4"
        @click.self="cancel"
      >
        <div class="absolute inset-0 bg-black/70 backdrop-blur-sm" @click="cancel"></div>
        <div
          class="relative w-full max-w-3xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh]"
          :class="theme === 'dark' ? 'bg-stone-900 text-stone-100' : 'bg-white text-stone-900'"
        >
          <header
            class="px-5 py-4 border-b flex items-center justify-between"
            :class="themeColors.divider"
          >
            <div>
              <h2 class="text-lg font-semibold" :class="themeColors.heading">
                {{ title || "Adjust image" }}
              </h2>
              <p class="text-xs" :class="themeColors.body">
                Drag and zoom to fit the required aspect ratio.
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
              :aria-label="'Close'"
              @click="cancel"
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

          <div class="flex-1 overflow-hidden p-4">
            <div
              :class="[
                'w-full h-[55vh] rounded-xl overflow-hidden',
                theme === 'dark' ? 'bg-black/40' : 'bg-stone-100',
              ]"
            >
              <Cropper
                v-if="imageSrc"
                ref="cropperRef"
                class="w-full h-full"
                :src="imageSrc"
                :stencil-props="stencilRatio"
                image-restriction="fit-area"
              />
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
              :disabled="processing"
              @click="cancel"
            >
              Cancel
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-colors"
              :class="
                theme === 'dark'
                  ? 'bg-white/15 text-white hover:bg-white/25'
                  : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
              "
              :disabled="processing || !imageSrc"
              @click="confirm"
            >
              <span
                v-if="processing"
                class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
              ></span>
              {{ processing ? "Processing..." : "Apply" }}
            </button>
          </footer>
        </div>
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
