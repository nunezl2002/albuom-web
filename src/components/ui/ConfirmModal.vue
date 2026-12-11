<script setup lang="ts">
import { computed, inject, ref, type Ref } from "vue";
import { getThemeColors, type ThemeMode } from "@/theme/colors";

const props = withDefaults(
  defineProps<{
    title: string;
    message?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    loading?: boolean;
    danger?: boolean;
  }>(),
  {
    confirmLabel: "Confirm",
    cancelLabel: "Cancel",
    loading: false,
    danger: false,
  },
);

const emit = defineEmits<{ confirm: []; cancel: [] }>();

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "dark"));

function onCancel() {
  if (!props.loading) emit("cancel");
}
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 px-4"
      @click.self="onCancel"
    >
      <div
        class="w-full max-w-md rounded-2xl border p-8 text-center shadow-2xl"
        :class="[themeColors.card, themeColors.sidebarBorder]"
      >
        <!-- Icon -->
        <div
          v-if="danger"
          class="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full"
          :class="theme === 'dark' ? 'bg-red-500/15' : 'bg-red-50'"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-8 w-8"
            :class="theme === 'dark' ? 'text-red-400' : 'text-red-500'"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"
            />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>

        <h2
          class="mb-2 text-xl font-bold"
          :class="theme === 'dark' ? 'text-white' : 'text-stone-900'"
        >
          {{ title }}
        </h2>
        <p
          class="mb-8 text-sm leading-relaxed"
          :class="theme === 'dark' ? 'text-stone-300' : 'text-stone-600'"
        >
          <slot>{{ message }}</slot>
        </p>

        <div class="flex flex-col gap-3 sm:flex-row-reverse">
          <button
            type="button"
            :disabled="loading"
            @click="emit('confirm')"
            :class="[
              'flex-1 font-bold rounded-full px-6 py-3 transition-colors duration-200 text-base focus:outline-none disabled:opacity-60',
              danger
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-[#167a76] text-white hover:bg-[#125e5b]',
            ]"
          >
            {{ loading ? "Please wait..." : confirmLabel }}
          </button>
          <button
            type="button"
            :disabled="loading"
            @click="onCancel"
            :class="[
              'flex-1 font-medium rounded-full px-6 py-3 transition-colors duration-200 text-base focus:outline-none disabled:opacity-60',
              theme === 'dark'
                ? 'bg-white/10 text-white hover:bg-white/20'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200',
            ]"
          >
            {{ cancelLabel }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
