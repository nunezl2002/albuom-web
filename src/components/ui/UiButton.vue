<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    variant?: "primary" | "ghost";
    type?: "button" | "submit" | "reset";
    fullWidth?: boolean;
  }>(),
  {
    variant: "primary",
    type: "button",
    fullWidth: false,
  }
);

const classes = computed(() => {
  const base =
    "relative inline-flex items-center justify-center overflow-hidden rounded-2xl px-4 py-3 text-base font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";
  const variants: Record<typeof props.variant, string> = {
    primary:
      "bg-gradient-to-r from-stone-200 via-stone-300 to-stone-200 text-stone-950 shadow-md shadow-black/3 border border-stone-300 hover:brightness-105 focus-visible:outline-stone-300",
    ghost:
      "border border-stone-300/70 bg-white text-stone-800 hover:border-stone-500 hover:bg-stone-100 focus-visible:outline-stone-500",
  };

  return [base, variants[props.variant], props.fullWidth ? "w-full" : ""].join(" ");
});
</script>

<template>
  <button :type="props.type" :class="classes">
    <span class="relative inline-flex items-center gap-2">
      <slot />
    </span>
  </button>
</template>
