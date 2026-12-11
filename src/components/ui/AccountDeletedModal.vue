<script setup lang="ts">
import { inject, computed, type Ref, ref } from "vue";
import { getThemeColors, type ThemeMode } from "@/theme/colors";

defineEmits<{ dismiss: [] }>();

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "dark"));
</script>

<template>
  <div class="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 px-4">
    <div
      class="w-full max-w-md rounded-2xl border p-8 text-center shadow-2xl"
      :class="[themeColors.card, themeColors.sidebarBorder]"
    >
      <!-- Icon -->
      <div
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
          <path d="M3 6h18" />
          <path
            d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"
          />
          <line x1="10" y1="11" x2="10" y2="17" />
          <line x1="14" y1="11" x2="14" y2="17" />
        </svg>
      </div>

      <h2
        class="mb-2 text-xl font-bold"
        :class="theme === 'dark' ? 'text-white' : 'text-stone-900'"
      >
        Account Deleted
      </h2>
      <p
        class="mb-8 text-sm leading-relaxed"
        :class="theme === 'dark' ? 'text-stone-300' : 'text-stone-600'"
      >
        This account has been deleted. You have been signed out.
      </p>

      <button
        @click="$emit('dismiss')"
        :class="[
          'w-full font-bold rounded-full px-6 py-3 border-none transition-colors duration-200 text-base',
          'shadow-[2px_2px_8px_rgba(22,122,118,0.2),_0_2px_0_#fff_inset]',
          theme === 'dark'
            ? 'bg-white/10 text-white hover:bg-white/20'
            : 'bg-[#167a76] text-white hover:bg-[#125e5b]',
          'focus:outline-none',
        ]"
      >
        Go to Login
      </button>
    </div>
  </div>
</template>
