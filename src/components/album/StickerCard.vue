<script setup lang="ts">
import { computed, inject, ref, type Ref } from "vue";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import AuthImg from "@/components/ui/AuthImg.vue";

const props = withDefaults(
  defineProps<{
    src: string;
    fallback?: string;
    alt?: string;
    badge?: number | string;
    disabled?: boolean;
    removable?: boolean;
    removing?: boolean;
  }>(),
  {
    alt: "Sticker",
    disabled: false,
    removable: false,
    removing: false,
  },
);

const emit = defineEmits<{
  click: [];
  remove: [];
}>();

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));

function handleRemove(e: Event) {
  e.stopPropagation();
  if (!props.removing) {
    emit("remove");
  }
}
</script>

<template>
  <div class="relative">
    <div
      :class="[
        'aspect-4/5 w-full rounded-sm overflow-hidden transition-all',
        themeColors.albumCard,
        themeColors.albumCardHoverRing,
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
      ]"
      @click="!disabled && $emit('click')"
    >
      <AuthImg
        :src="props.src"
        :fallback="props.fallback"
        :alt="props.alt"
        class="w-full h-full object-cover"
      />
      <span
        v-if="badge && Number(badge) > 1"
        class="absolute bottom-1.5 left-1.5 bg-[#167a76] text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center shadow"
      >
        {{ badge }}
      </span>
    </div>
    <!-- Remove button (positioned outside the card) -->
    <button
      v-if="removable"
      :disabled="removing"
      class="cursor-pointer absolute -top-2 -right-2 z-10 w-7 h-7 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-md transition-colors disabled:opacity-50"
      @click="handleRemove"
    >
      <svg
        v-if="!removing"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 16 16"
        fill="currentColor"
        class="w-4 h-4"
      >
        <path
          d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708"
        />
      </svg>
      <div
        v-else
        class="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin"
      ></div>
    </button>
  </div>
</template>
