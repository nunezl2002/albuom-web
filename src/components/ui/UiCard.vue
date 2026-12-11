<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{ padded?: boolean; class?: string; tone?: "dark" | "light" }>(),
  { tone: "dark" }
);

const classes = computed(() => [
  props.tone === "dark"
    ? "rounded-3xl border border-black/7 bg-white/[0.03] shadow-lg shadow-black/2 backdrop-blur"
    : "rounded-3xl border border-stone-200 bg-white shadow-lg shadow-stone-200/70 ring-1 ring-stone-200/60",
  props.padded !== false ? "p-8" : "",
  props.class ?? "",
]);
</script>

<template>
  <div :class="classes">
    <slot />
  </div>
</template>
