<script setup lang="ts">
import { computed } from "vue";
type ThemeMode = 'light' | 'dark';

const props = withDefaults(
    defineProps<{
        modelValue: string;
        label?: string;
        id?: string;
        options: Array<{ label: string; value: string }>;
        required?: boolean;
        tone: ThemeMode;
    }>(),
    {
        required: false,
        tone: "dark",
    }
);

const emit = defineEmits<{ (e: "update:modelValue", value: string): void }>();

const selectId = computed(() => props.id ?? props.label?.toLowerCase().replace(/\s+/g, "-") ?? "select");

const baseClasses = computed(() =>
    props.tone === "dark"
        ? "w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-base text-slate-50 outline-none transition focus:border-stone-300/70 focus:bg-slate-900/60"
        : "w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 text-base text-stone-900 outline-none transition focus:border-stone-500 focus:bg-stone-50"
);
</script>

<template>
    <div class="space-y-2">
        <label v-if="props.label" class="text-sm" :class="props.tone === 'dark' ? 'text-slate-200' : 'text-stone-700'"
            :for="selectId">
            {{ props.label }}
        </label>
        <select :id="selectId" :value="props.modelValue" :required="props.required" :class="baseClasses"
            @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)">
            <option value="" disabled selected hidden>Selecciona una opción...</option>
            <option v-for="option in props.options" :key="option.value" :value="option.value">
                {{ option.label }}
            </option>
        </select>
    </div>
</template>
