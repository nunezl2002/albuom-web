import { defineStore } from 'pinia';
import { fetchCategories } from '../api/categories';

export const useCategoryStore = defineStore('category', {
  state: () => ({
    categories: [] as Array<{ id: number; name: string; icon_key: string }>,
    activeCategoryId: null as number | null,
    loading: false,
    error: null as string | null,
  }),
  actions: {
    async loadCategories() {
      this.loading = true;
      this.error = null;
      try {
        this.categories = await fetchCategories();
      } catch (e: any) {
        this.error = e?.message || 'Error al cargar categorías';
      } finally {
        this.loading = false;
      }
    },
    setActiveCategory(id: number) {
      this.activeCategoryId = id;
    },
  },
});
