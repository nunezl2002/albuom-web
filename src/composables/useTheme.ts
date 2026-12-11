import { inject, computed, type Ref, ref } from "vue";
import { getThemeColors, type ThemeMode } from "../theme/colors";

/**
 * Composable para acceder al tema y colores en cualquier componente
 */
export function useTheme() {
  const theme = inject<Ref<ThemeMode>>('theme', ref<ThemeMode>('light'));
  const themeValue = computed(() => theme?.value || "dark");
  const themeColors = computed(() => getThemeColors(themeValue.value));

  const toggleTheme = () => {
    if (theme) {
      theme.value = theme.value === "dark" ? "light" : "dark";
    }
  };

  return {
    theme: themeValue,
    themeColors,
    toggleTheme,
  };
}
