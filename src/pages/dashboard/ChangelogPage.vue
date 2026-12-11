<script setup lang="ts">
import { computed, inject, type Ref, ref } from "vue";
import { getThemeColors, type ThemeMode } from "@/theme/colors";

const theme = inject<Ref<ThemeMode>>('theme', ref<ThemeMode>('light'));
const themeColors = computed(() => getThemeColors(theme?.value || "dark"));
</script>

<template>
  <div class="p-8">
    <h1 class="text-3xl font-bold" :class="themeColors.heading">Changelog</h1>
    <p class="mt-4" :class="themeColors.body">
      Historial de cambios y actualizaciones de la aplicación.
    </p>
  </div>
</template>
