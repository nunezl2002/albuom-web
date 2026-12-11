<script setup lang="ts">
import { ref, watchEffect } from "vue";
import { generateQrDataUrl, qrUrlForToken } from "@/utils/qr";

const props = withDefaults(
  defineProps<{
    token: string;
    /** Rendered size in CSS pixels (generated at 2x for retina). */
    size?: number;
  }>(),
  { size: 64 },
);

const dataUrl = ref<string | null>(null);

watchEffect(async () => {
  const token = props.token;
  const url = await generateQrDataUrl(qrUrlForToken(token), props.size * 2);
  // Guard against a stale async result if the token prop changed mid-generation
  if (token === props.token) {
    dataUrl.value = url;
  }
});
</script>

<template>
  <div
    class="shrink-0 overflow-hidden rounded-md bg-white"
    :style="{ width: `${size}px`, height: `${size}px` }"
  >
    <img
      v-if="dataUrl"
      :src="dataUrl"
      :width="size"
      :height="size"
      alt="QR code"
      class="h-full w-full"
    />
    <div v-else class="h-full w-full animate-pulse bg-stone-200"></div>
  </div>
</template>
