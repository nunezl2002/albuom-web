<script setup lang="ts">
type ThemeMode = 'light' | 'dark';

const props = withDefaults(
  defineProps<{
    tone?: "neutral" | "muted" | "light";
    theme: ThemeMode
  }>(),
  { tone: "neutral", theme: "dark" }
);

const tones: Record<typeof props.tone, string> = {
  neutral: props.theme === "dark"
    ? "border border-white/10 bg-white/5 text-stone-100"
    : "border border-stone-200 bg-stone-100 text-stone-800",
  muted: props.theme === "dark"
    ? "border border-white/5 bg-white/10 text-stone-50"
    : "border border-stone-200 bg-white text-stone-700",
  light: "border border-stone-200 bg-white text-stone-800",
};
</script>

<template>
  <span class="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold" :class="tones[props.tone]">
    <slot />
  </span>
</template>
