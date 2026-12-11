<script setup lang="ts">
import { computed, provide, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "./stores/auth";
import type { ThemeMode } from "./theme/colors";
import SessionExpiredModal from "@/components/ui/SessionExpiredModal.vue";
import AccountDeletedModal from "@/components/ui/AccountDeletedModal.vue";

const router = useRouter();
const authStore = useAuthStore();
const isReady = computed(() => authStore.ready);

const handleSessionDismiss = () => {
  authStore.sessionInvalidated = false;
  router.push("/login");
};

const handleAccountDeletedDismiss = () => {
  authStore.accountDeleted = false;
  router.push("/login");
};

// Theme management
const themeKey = "albuom:theme";
const savedTheme = (typeof localStorage !== "undefined" && localStorage.getItem(themeKey)) || "dark";
const theme = ref<ThemeMode>(savedTheme === "light" ? "light" : "dark");

watch(
  () => theme.value,
  (value) => {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(themeKey, value);
      }
    } catch (error) {
      console.warn("No se pudo persistir el tema", error);
    }
  },
  { immediate: true }
);

// Provide theme to all child components
provide("theme", theme);
</script>

<template>
  <div>
    <div v-if="!isReady" class="flex min-h-screen items-center justify-center text-stone-500">
      Cargando sesión...
    </div>
    <router-view v-else />
    <SessionExpiredModal v-if="authStore.sessionInvalidated" @dismiss="handleSessionDismiss" />
    <AccountDeletedModal v-if="authStore.accountDeleted" @dismiss="handleAccountDeletedDismiss" />
  </div>
</template>
