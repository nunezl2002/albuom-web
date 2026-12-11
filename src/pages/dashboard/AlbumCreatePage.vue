<script setup lang="ts">
import { computed, inject, onMounted, type Ref, ref } from "vue";
import { storeToRefs } from "pinia";
import { useRouter } from "vue-router";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import { useAlbumStore } from "@/stores/album";
import { useCategoryStore } from "@/stores/category";
import { useLanguageStore } from "@/stores/language";
import UiCheckbox from "@/components/ui/UiCheckbox.vue";
import UiInput from "@/components/ui/UiInput.vue";
import UiSelect from "@/components/ui/UiSelect.vue";

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));
const tone = computed<"dark" | "light">(() => (theme?.value === "dark" ? "dark" : "light"));

const router = useRouter();
const albumStore = useAlbumStore();
const categoryStore = useCategoryStore();
const { categories } = storeToRefs(categoryStore);
const languageStore = useLanguageStore();
const { languages } = storeToRefs(languageStore);

const form = ref({
  name: "",
  category: "",
  start_date: "",
  end_date: "",
  language: "1",
});

const submitting = ref(false);
const submitError = ref("");

// User limit: off = unlimited access (max_users not sent)
const limitUsers = ref(false);
const maxUsers = ref("");

function validMaxUsers(): boolean {
  const n = Number(maxUsers.value);
  return Number.isInteger(n) && n >= 1;
}

const categoryOptions = computed(() =>
  categories.value.map((c) => ({ label: c.name, value: String(c.id) })),
);

const languageOptions = computed(() =>
  languages.value.map((l) => ({
    label: l.name ?? l.lang ?? `Language ${l.code}`,
    value: String(l.code),
  })),
);

async function handleSubmit() {
  if (submitting.value) return;
  submitError.value = "";
  if (limitUsers.value && !validMaxUsers()) {
    submitError.value = "The user limit must be an integer of at least 1.";
    return;
  }
  submitting.value = true;
  const { album, error } = await albumStore.createMyAlbum({
    name: form.value.name,
    category: form.value.category,
    start_date: form.value.start_date,
    end_date: form.value.end_date,
    language: form.value.language,
    max_users: limitUsers.value ? maxUsers.value.trim() : undefined,
  });
  submitting.value = false;
  if (!album) {
    submitError.value = error || "We couldn't create the album. Please try again.";
    return;
  }
  router.push({
    name: "admin-album-edit",
    params: { id: String(album.alb_cli_code) },
  });
}

onMounted(() => {
  if (!categories.value.length) categoryStore.loadCategories();
  if (!languages.value.length) languageStore.loadLanguages();
});
</script>

<template>
  <div class="p-4 sm:p-6 md:p-8 max-w-3xl mx-auto">
    <div class="mb-6 flex items-center gap-3">
      <button
        class="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
        :class="
          theme === 'dark'
            ? 'bg-white/10 text-stone-200 hover:bg-white/20'
            : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
        "
        @click="router.push({ name: 'admin' })"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M15 18l-6-6 6-6" />
        </svg>
        Back
      </button>
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold" :class="themeColors.heading">New album</h1>
        <p class="text-sm" :class="themeColors.body">
          Set the basics. You can add images, password and other assets afterwards.
        </p>
      </div>
    </div>

    <form class="space-y-6" @submit.prevent="handleSubmit">
      <section :class="['rounded-2xl p-4 sm:p-6 border', themeColors.albumCard]">
        <h2 class="text-lg font-semibold mb-4" :class="themeColors.heading">Details</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <UiInput
            v-model="form.name"
            label="Name"
            placeholder="Album name"
            required
            :tone="tone"
          />
          <UiSelect
            v-model="form.category"
            label="Category"
            :options="categoryOptions"
            required
            :tone="tone"
          />
          <UiInput v-model="form.start_date" label="Start date" type="date" required :tone="tone" />
          <UiInput v-model="form.end_date" label="End date" type="date" required :tone="tone" />
          <UiSelect
            v-model="form.language"
            label="Language"
            :options="languageOptions"
            required
            :tone="tone"
          />
        </div>

        <div class="mt-4 pt-4 border-t space-y-3" :class="themeColors.divider">
          <UiCheckbox v-model="limitUsers" label="Limit access" :tone="tone" />
          <p class="text-xs" :class="themeColors.body">
            Cap how many users can add this album to their collection. Leave it off for unlimited
            access.
          </p>
          <div v-if="limitUsers" class="max-w-xs">
            <UiInput
              v-model="maxUsers"
              label="Max users"
              type="number"
              placeholder="e.g. 100"
              required
              :tone="tone"
            />
          </div>
        </div>
      </section>

      <p v-if="submitError" class="text-sm text-red-500">{{ submitError }}</p>

      <div class="flex items-center justify-end gap-3">
        <button
          type="button"
          class="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          :class="
            theme === 'dark'
              ? 'bg-white/10 text-stone-200 hover:bg-white/20'
              : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
          "
          :disabled="submitting"
          @click="router.push({ name: 'admin' })"
        >
          Cancel
        </button>
        <button
          type="submit"
          class="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-colors"
          :class="
            theme === 'dark'
              ? 'bg-white/15 text-white hover:bg-white/25'
              : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
          "
          :disabled="submitting"
        >
          <span
            v-if="submitting"
            class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
          ></span>
          {{ submitting ? "Creating..." : "Create album" }}
        </button>
      </div>
    </form>
  </div>
</template>
