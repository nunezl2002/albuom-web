<script setup lang="ts">
import { computed, inject, type Ref, ref } from "vue";
import { RouterView } from "vue-router";
import AppSidebar from "@/components/layout/AppSidebar.vue";
import LandingPage from "@/pages/public/LandingPage.vue";
import VerticalMenu from "@/components/layout/VerticalMenu.vue";
import { useAuthStore } from "@/stores/auth";
import { getThemeColors, type ThemeMode } from "@/theme/colors";

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "dark"));

// Album management is admin-only, so only admins get the dashboard sidebar. Regular users
// reach shared pages here (e.g. profile) and should see the same menu as home instead.
const authStore = useAuthStore();
const isAdmin = computed(() => authStore.isAdmin);
</script>

<template>
  <!-- Admin: dashboard layout with the management sidebar -->
  <div v-if="isAdmin" class="flex h-screen" :class="themeColors.main">
    <AppSidebar />

    <div class="flex flex-1 flex-col overflow-hidden">
      <main class="flex-1 overflow-y-auto">
        <RouterView />
      </main>
    </div>
  </div>

  <!-- Non-admin: same chrome and menu as home -->
  <LandingPage v-else>
    <div class="flex flex-col lg:flex-row items-start justify-between">
      <div class="lg:order-2 self-stretch w-full lg:w-auto">
        <VerticalMenu />
      </div>

      <div class="sm:px-6 sm:py-4 flex-1 max-w-[1200px] w-full lg:order-1">
        <RouterView />
      </div>
    </div>
  </LandingPage>
</template>
