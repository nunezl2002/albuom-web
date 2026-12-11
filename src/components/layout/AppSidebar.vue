<script setup lang="ts">
import { computed, inject, type Ref, ref, watch } from "vue";
import { useRoute, useRouter, RouterLink } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { useSidebarStore } from "@/stores/sidebar";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import logoImg from "@/assets/logo.png";

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "dark"));
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const sidebarStore = useSidebarStore();

const handleLinkClick = () => {
  // En móvil, cerrar el menú al hacer clic en un link
  sidebarStore.close();
};

// Iconos SVG
const AlbumsIcon = {
  template: `
    <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
    </svg>
  `,
};

const RequestsIcon = {
  template: `
    <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M9 11l3 3L22 4"/>
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
    </svg>
  `,
};

interface MenuItem {
  name: string;
  path: string;
  icon: typeof AlbumsIcon;
  superadminOnly?: boolean;
}

const mainMenu: MenuItem[] = [
  { name: "My Albums", path: "/admin", icon: AlbumsIcon },
  { name: "Admin Requests", path: "/admin/requests", icon: RequestsIcon, superadminOnly: true },
];

const isActive = (path: string) => {
  return route.path === path;
};

const isLoadingProfile = computed(() => authStore.loadingProfile);
const userEmail = computed(() => authStore.profile?.email || authStore.user?.email || "");
const userName = computed(
  () => authStore.profile?.name || authStore.profile?.username || "Usuario",
);
const userAvatar = computed(() => authStore.profile?.avatar || null);
const avatarError = ref(false);
watch(userAvatar, () => {
  avatarError.value = false;
});
const showAvatar = computed(() => !!userAvatar.value && !avatarError.value);
const userInitials = computed(() => {
  const name = userName.value;
  if (!name || name === "Usuario") return "U";

  const parts = name
    .trim()
    .split(" ")
    .filter((p) => p.length > 0);
  if (parts.length >= 2 && parts[0]?.[0] && parts[1]?.[0]) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
});
</script>

<template>
  <!-- Botón flotante para abrir en móvil (solo visible cuando está cerrado) -->
  <Transition
    enter-active-class="transition-opacity duration-200"
    leave-active-class="transition-opacity duration-200"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <button
      v-if="!sidebarStore.isOpen"
      @click="sidebarStore.open()"
      class="fixed left-4 top-4 z-30 rounded-lg p-3 shadow-lg transition-all lg:hidden"
      :class="[
        themeColors.sidebar,
        themeColors.sidebarBorder,
        'border',
        theme === 'dark' ? 'hover:bg-white/10' : 'hover:bg-stone-100',
      ]"
      aria-label="Abrir menú"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="h-6 w-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <line x1="3" y1="12" x2="21" y2="12" />
        <line x1="3" y1="6" x2="21" y2="6" />
        <line x1="3" y1="18" x2="21" y2="18" />
      </svg>
    </button>
  </Transition>

  <!-- Be>
  <!-- Backdrop para móvil -->
  <Transition
    enter-active-class="transition-opacity duration-300"
    leave-active-class="transition-opacity duration-300"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div
      v-if="sidebarStore.isOpen"
      class="fixed inset-0 z-40 bg-black/50 lg:hidden"
      @click="sidebarStore.close()"
    ></div>
  </Transition>

  <!-- Sidebar -->
  <aside
    class="fixed inset-y-0 left-0 z-50 flex h-screen w-64 flex-col border-r transition-transform duration-300 lg:static lg:translate-x-0"
    :class="[
      themeColors.sidebar,
      themeColors.sidebarBorder,
      sidebarStore.isOpen ? 'translate-x-0' : '-translate-x-full',
    ]"
  >
    <!-- Header -->
    <div
      class="flex items-center justify-between border-b px-6 py-5"
      :class="themeColors.sidebarBorder"
    >
      <img :src="logoImg" alt="Albuom Logo" class="h-10 w-auto" />
    </div>

    <!-- Main Navigation -->
    <nav class="flex-1 overflow-y-auto px-3 py-4">
      <ul class="space-y-1">
        <li
          v-for="item in mainMenu"
          v-show="authStore.isAdmin && (!item.superadminOnly || authStore.isSuperadmin)"
          :key="item.path"
        >
          <RouterLink
            :to="item.path"
            class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all"
            :class="
              isActive(item.path)
                ? [themeColors.menuItemActive, themeColors.menuItemTextActive]
                : [
                    themeColors.menuItem,
                    themeColors.menuItemText,
                    theme === 'dark' ? 'hover:bg-white/5' : 'hover:bg-stone-100',
                  ]
            "
            @click="handleLinkClick"
          >
            <component :is="item.icon" />
            <span>{{ item.name }}</span>
          </RouterLink>
        </li>
      </ul>
    </nav>

    <!-- Footer Navigation (superadmins have no player UI to go back to) -->
    <div
      v-if="!authStore.isSuperadmin"
      class="border-t px-3 py-4"
      :class="themeColors.sidebarBorder"
    >
      <!-- Home button -->
      <div class="mb-3">
        <button
          @click="
            router.push('/');
            handleLinkClick();
          "
          :class="[
            'w-full font-bold rounded-full px-6 py-2 border-none transition-colors duration-200 text-base',
            'shadow-[2px_2px_8px_rgba(22,122,118,0.2),_0_2px_0_#fff_inset]',
            theme === 'dark'
              ? 'bg-white/10 text-white hover:bg-white/20'
              : 'bg-[#167a76] text-white hover:bg-[#125e5b]',
            'focus:outline-none',
          ]"
        >
          Home
        </button>
      </div>
    </div>

    <!-- User Section -->
    <div class="border-t" :class="themeColors.userSectionBorder">
      <div
        @click="router.push('/profile')"
        class="flex w-full items-center gap-3 px-4 py-4 cursor-pointer transition-colors duration-200"
        :class="[
          themeColors.userSection,
          theme === 'dark' ? 'hover:bg-white/5' : 'hover:bg-stone-100',
        ]"
      >
        <!-- Loading State -->
        <template v-if="isLoadingProfile">
          <div
            class="h-10 w-10 rounded-full animate-pulse"
            :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
          ></div>
          <div class="flex-1 space-y-2">
            <div
              class="h-3.5 w-24 rounded animate-pulse"
              :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
            ></div>
            <div
              class="h-3 w-32 rounded animate-pulse"
              :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
            ></div>
          </div>
        </template>

        <!-- Loaded State -->
        <template v-else>
          <!-- Avatar o Iniciales -->
          <div
            v-if="!showAvatar"
            class="h-10 w-10 rounded-full flex items-center justify-center text-sm font-semibold"
            :class="
              theme === 'dark'
                ? 'bg-purple-500/20 text-purple-300'
                : 'bg-purple-100 text-purple-700'
            "
          >
            {{ userInitials }}
          </div>
          <img
            v-else
            :src="userAvatar!"
            alt="User avatar"
            class="h-10 w-10 rounded-full object-cover"
            referrerpolicy="no-referrer"
            @error="avatarError = true"
          />
          <div class="flex-1 text-left">
            <div
              class="text-sm font-medium"
              :class="theme === 'dark' ? 'text-white' : 'text-stone-900'"
            >
              {{ userName }}
            </div>
            <div class="text-xs" :class="theme === 'dark' ? 'text-stone-300' : 'text-stone-600'">
              {{ userEmail }}
            </div>
          </div>
        </template>
      </div>
    </div>
  </aside>
</template>
