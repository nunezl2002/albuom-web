<template>
  <!-- Desktop: menú vertical de categorías -->
  <aside
    :class="[themeColors.verticalMenuBg, 'hidden lg:grid justify-center gap-4 p-2 rounded-full m-8 w-16']"
  >
    <button
      v-for="(category, idx) in categories"
      :key="category.id"
      :class="[
        'relative flex items-center justify-center w-12 h-12 rounded-full cursor-pointer transition-colors',
        themeColors.verticalMenuText,
        themeColors.verticalMenuHover,
        activeIndex === idx ? [themeColors.verticalMenuActive, themeColors.verticalMenuActiveText] : '',
      ]"
      @click="setActive(idx)"
    >
      <component
        v-if="getIconComponent(category.icon_key)"
        :is="getIconComponent(category.icon_key)"
        class="h-6 w-6 relative z-10"
      />
      <span
        v-if="activeIndex === idx"
        :class="[
          themeColors.verticalMenuActive,
          themeColors.verticalMenuActiveText,
          'absolute left-0 top-0 h-full font-medium text-base flex items-center pl-16 pr-6 rounded-full whitespace-nowrap uppercase',
        ]"
      >
        {{ category.name }}
      </span>
    </button>
  </aside>

  <!-- Mobile: menú horizontal de categorías -->
  <nav
    :class="[themeColors.verticalMenuBg, 'lg:hidden flex justify-center gap-1 p-2 rounded-full mt-8 w-full overflow-x-auto']"
  >
    <button
      v-for="(category, idx) in categories"
      :key="category.id"
      :class="[
        'relative flex flex-col items-center justify-center w-12 h-12 rounded-full cursor-pointer transition-colors',
        themeColors.verticalMenuText,
        themeColors.verticalMenuHover,
        activeIndex === idx ? [themeColors.verticalMenuActive, themeColors.verticalMenuActiveText] : '',
      ]"
      @click="setActive(idx)"
    >
      <component
        v-if="getIconComponent(category.icon_key)"
        :is="getIconComponent(category.icon_key)"
        class="h-6 w-6 relative z-10 mb-1"
      />
    </button>
  </nav>
</template>

<script setup lang="ts">
import { ref, computed, inject, onMounted, type Ref } from "vue";
import { storeToRefs } from "pinia";
import { useCategoryStore } from "@/stores/category";
import { useAlbumStore } from "@/stores/album";
import { getThemeColors, type ThemeMode } from "@/theme/colors";

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));

const icons = import.meta.glob<{ default: any }>("@/assets/icon/*.vue", { eager: true });

const getIconComponent = (iconKey: string) => {
  const match = Object.entries(icons).find(([key]) => key.endsWith(`/${iconKey}.vue`));
  return match?.[1]?.default;
};

const categoryStore = useCategoryStore();
const { categories, activeCategoryId } = storeToRefs(categoryStore);
const albumStore = useAlbumStore();

const activeIndex = computed(() => {
  if (activeCategoryId.value == null) return 0;
  const idx = categories.value.findIndex((c) => c.id === activeCategoryId.value);
  return idx === -1 ? 0 : idx;
});

const setActive = (idx: number) => {
  const categoryId = categories.value[idx]?.id ?? 0;
  categoryStore.setActiveCategory(categoryId);
  albumStore.fetchAlbumsByCategory(categoryId);
};

onMounted(() => {
  const loadInitial = () => {
    const defaultCategoryId = categories.value[0]?.id ?? 0;
    categoryStore.setActiveCategory(defaultCategoryId);
    albumStore.fetchAlbumsByCategory(defaultCategoryId);
  };
  if (!categories.value.length) {
    categoryStore.loadCategories().then(loadInitial);
  } else {
    loadInitial();
  }
});
</script>
