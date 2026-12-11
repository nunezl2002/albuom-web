import { defineStore } from 'pinia';
import { fetchLanguages, type AlbumLanguage } from '../api/languages';

export const useLanguageStore = defineStore('language', {
  state: () => ({
    languages: [] as AlbumLanguage[],
    loading: false,
    error: null as string | null,
  }),
  actions: {
    async loadLanguages() {
      this.loading = true;
      this.error = null;
      try {
        this.languages = await fetchLanguages();
      } catch (e: any) {
        this.error = e?.message || 'Error al cargar idiomas';
      } finally {
        this.loading = false;
      }
    },
  },
});
