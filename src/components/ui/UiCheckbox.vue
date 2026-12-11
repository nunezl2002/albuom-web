<script setup lang="ts">
const props = withDefaults(
  defineProps<{ modelValue: boolean; label?: string; tone?: "dark" | "light" }>(),
  { tone: "dark" }
);
const emit = defineEmits<{ (e: "update:modelValue", value: boolean): void }>();
</script>

<template>
  <label
    class="flex cursor-pointer items-center gap-2 text-sm"
    :class="props.tone === 'dark' ? 'text-slate-200' : 'text-stone-700'"
  >
    <input
      class="h-4 w-4 rounded focus:ring-2"
      :class="
        props.tone === 'dark'
          ? 'border-white/20 bg-slate-900/70 text-stone-200 focus:ring-stone-400'
          : 'border-stone-300 bg-white text-stone-700 focus:ring-stone-400'
      "
      type="checkbox"
      :checked="props.modelValue"
      @change="emit('update:modelValue', ($event.target as HTMLInputElement).checked)"
    />
    <span>{{ props.label }}</span>
  </label>
</template>
