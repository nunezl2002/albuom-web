<template>
    <div :class="['min-h-screen', themeColors.main]" class="grid grid-rows-[auto_1fr_auto] w-full">
        <nav class="flex items-center justify-between px-4 md:px-8 py-[14px] shadow-sm sticky top-0 z-99" :class="themeColors.card">
            <div class="flex items-center gap-3">
                <img src="/src/assets/logo.png" alt="Logo" class="h-10 w-auto cursor-pointer"
                    @click="$router.push('/')" />
            </div>
            <!-- Desktop menu -->
            <div class="hidden md:flex items-center gap-4">
                <!-- Contact: always visible -->
                <button :class="[
                    'font-medium rounded-full px-6 py-2 border transition-colors duration-200 text-base',
                    'shadow-none',
                    theme === 'dark'
                        ? 'border-white/20 text-white bg-transparent hover:bg-white/10 hover:text-white hover:border-white/40'
                        : 'border-[#167a76] text-[#167a76] bg-transparent hover:bg-[#167a76] hover:text-white',
                    'focus:outline-none'
                ]" style="box-shadow: none;" @click="$router.push('/contact')">
                    Contact
                </button>

                <!-- Authenticated admin: go to dashboard -->
                <button v-if="isAuthenticated && isAdmin" :class="[
                    'font-bold rounded-full px-6 py-2 border-none transition-colors duration-200 text-base',
                    'shadow-[2px_2px_8px_rgba(22,122,118,0.2),_0_2px_0_#fff_inset]',
                    theme === 'dark'
                        ? 'bg-white/10 text-white hover:bg-white/20'
                        : 'bg-[#167a76] text-white hover:bg-[#125e5b]',
                    'focus:outline-none'
                ]" @click="$router.push('/admin')">
                    My Dashboard
                </button>

                <!-- Not authenticated: login + signup -->
                <template v-if="!isAuthenticated">
                <button :class="[
                    'font-bold rounded-full px-6 py-2 border-none transition-colors duration-200 text-base',
                    'shadow-[2px_2px_8px_rgba(22,122,118,0.2),_0_2px_0_#fff_inset]',
                    theme === 'dark'
                        ? 'bg-white/10 text-white hover:bg-white/20'
                        : 'bg-[#167a76] text-white hover:bg-[#125e5b]',
                    'focus:outline-none'
                ]" @click="$router.push('/login')">
                    LOG IN
                </button>

                <button :class="[
                    'font-bold rounded-full px-6 py-2 border-none transition-colors duration-200 text-base',
                    'shadow-[2px_2px_8px_rgba(22,122,118,0.2),_0_2px_0_#fff_inset]',
                    theme === 'dark'
                        ? 'bg-white/10 text-white hover:bg-white/20'
                        : 'bg-[#167a76] text-white hover:bg-[#125e5b]',
                    'focus:outline-none'
                ]" @click="$router.push('/signup')">
                    SIGN UP
                </button>
                </template>

                <UiButton variant="ghost" class="h-8 w-8 rounded-full p-0 text-base shadow-sm transition hover:shadow"
                    :class="theme === 'dark'
                        ? 'border-white/15 bg-white/5 text-white hover:bg-white/10 hover:border-white/30'
                        : 'border-stone-300 bg-white text-stone-800 hover:bg-stone-100'" @click="toggleTheme">
                    <component :is="theme === 'dark' ? SunIcon : MoonIcon" />
                </UiButton>
            </div>
            <!-- Mobile menu button -->
            <div class="md:hidden flex items-center">
                <UiButton variant="ghost"
                    class="h-10 w-10 flex items-center justify-center rounded-full p-0 text-base shadow-sm transition hover:shadow"
                    :class="theme === 'dark' ? 'border-white/15 bg-white/5 text-white hover:bg-white/10 hover:border-white/30' : 'border-stone-300 bg-white text-stone-800 hover:bg-stone-100'"
                    @click="mobileMenuOpen = !mobileMenuOpen">
                    <svg v-if="!mobileMenuOpen" xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none"
                        viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                            d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                    <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24"
                        stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                            d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </UiButton>
            </div>
            <!-- Mobile menu -->
            <transition name="fade">
                <div v-if="mobileMenuOpen" class="fixed inset-0 z-50 bg-black/60 flex flex-col items-end md:hidden">
                    <div
                        :class="['w-3/4 max-w-xs h-full shadow-lg p-6 flex flex-col gap-4 relative', theme === 'dark' ? 'text-white dark:bg-[#18181b]' : 'text-stone-800 bg-[#fff]']">
                        <!-- Close button top right -->
                        <button
                            class="absolute top-4 right-4 z-10 rounded-full p-2 bg-transparent hover:bg-black/10 dark:hover:bg-white/10 transition"
                            @click="mobileMenuOpen = false"
                            aria-label="Close menu"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                        <div class="flex flex-col gap-4 h-full pt-12">
                            <!-- Authenticated admin: go to dashboard -->
                            <button v-if="isAuthenticated && isAdmin" :class="[
                                'font-bold rounded-full px-6 py-2 border-none transition-colors duration-200 text-base',
                                'shadow-[2px_2px_8px_rgba(22,122,118,0.2),_0_2px_0_#fff_inset]',
                                theme === 'dark'
                                    ? 'bg-white/10 text-white hover:bg-white/20'
                                    : 'bg-[#167a76] text-white hover:bg-[#125e5b]',
                                'focus:outline-none'
                            ]" @click="$router.push('/admin'); mobileMenuOpen = false">
                                My Dashboard
                            </button>

                            <!-- Contact: always visible -->
                            <button :class="[
                                'font-medium rounded-full px-6 py-2 border transition-colors duration-200 text-base',
                                'shadow-none',
                                theme === 'dark'
                                    ? 'border-white/20 text-white bg-transparent hover:bg-white/10 hover:text-white hover:border-white/40'
                                    : 'border-[#167a76] text-[#167a76] bg-transparent hover:bg-[#167a76] hover:text-white',
                                'focus:outline-none'
                            ]" style="box-shadow: none;" @click="$router.push('/contact'); mobileMenuOpen = false">
                                Contact
                            </button>

                            <!-- Not authenticated: login + signup -->
                            <template v-if="!isAuthenticated">
                            <button :class="[
                                'font-bold rounded-full px-6 py-2 border-none transition-colors duration-200 text-base',
                                'shadow-[2px_2px_8px_rgba(22,122,118,0.2),_0_2px_0_#fff_inset]',
                                theme === 'dark'
                                    ? 'bg-white/10 text-white hover:bg-white/20'
                                    : 'bg-[#167a76] text-white hover:bg-[#125e5b]',
                                'focus:outline-none'
                            ]" @click="$router.push('/login'); mobileMenuOpen = false">
                                LOG IN
                            </button>
                            <button :class="[
                                'font-bold rounded-full px-6 py-2 border-none transition-colors duration-200 text-base',
                                'shadow-[2px_2px_8px_rgba(22,122,118,0.2),_0_2px_0_#fff_inset]',
                                theme === 'dark'
                                    ? 'bg-white/10 text-white hover:bg-white/20'
                                    : 'bg-[#167a76] text-white hover:bg-[#125e5b]',
                                'focus:outline-none'
                            ]" @click="$router.push('/signup'); mobileMenuOpen = false">
                                SIGN UP
                            </button>
                            </template>
                            <div class="flex-1"></div>
                            <!-- Theme toggle -->
                            <div class="flex justify-center pb-2">
                                <UiButton variant="ghost"
                                    class="h-8 w-8 rounded-full p-0 text-base shadow-sm transition hover:shadow"
                                    :class="theme === 'dark' ? 'border-white/15 bg-white/5 text-white hover:bg-white/10 hover:border-white/30' : 'border-stone-300 bg-white text-stone-800 hover:bg-stone-100'"
                                    @click="toggleTheme">
                                    <component :is="theme === 'dark' ? SunIcon : MoonIcon" />
                                </UiButton>
                            </div>
                        </div>
                    </div>
                </div>
            </transition>
        </nav>
        <slot />
        <footer>
            <AppFooter />
        </footer>
    </div>
</template>

<script setup lang="ts">
import { inject, computed, type Ref, ref } from "vue";
import AppFooter from '@/components/layout/AppFooter.vue';
import type { ThemeMode } from "@/theme/colors";
import { getThemeColors } from "@/theme/colors";
import UiButton from "@/components/ui/UiButton.vue";
import { useAuthStore } from "@/stores/auth";

const authStore = useAuthStore();
const isAuthenticated = computed(() => !!authStore.user && authStore.user.emailVerified);
// Album management is admin-only, so the dashboard entry button shows only for admins.
const isAdmin = computed(() => authStore.isAdmin);

const mobileMenuOpen = ref(false);
const SunIcon = {
    template: `
    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2m0 14v2m9-9h-2M5 12H3m14.95 6.95-1.4-1.4M6.45 6.45 5.05 5.05m12.9 0-1.4 1.4M6.45 17.55l-1.4 1.4" />
    </svg>
  `,
};

const MoonIcon = {
    template: `
    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" stroke-linejoin="round" />
    </svg>
  `,
};

const theme = inject<Ref<ThemeMode>>('theme', ref<ThemeMode>('light'));
const themeColors = computed(() => getThemeColors(theme?.value || "dark"));

const toggleTheme = () => {
    if (theme) {
        theme.value = theme.value === "dark" ? "light" : "dark";
    }
};
</script>
