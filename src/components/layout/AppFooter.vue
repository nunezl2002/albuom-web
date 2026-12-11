<script setup lang="ts">
import { computed, inject, type Ref, ref } from "vue";
import { RouterLink } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { getThemeColors, type ThemeMode } from "@/theme/colors";

const authStore = useAuthStore();
const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));
</script>

<template>
  <footer
    :class="[themeColors.footer, themeColors.footerText, 'text-center', !authStore.user ? 'py-6' : 'py-2']"
  >
    <template v-if="!authStore.user">
      <div
        class="flex flex-col items-center gap-8 px-4 max-w-[900px] mx-auto md:flex-row md:justify-between md:items-start"
      >
        <div>
          <h3 class="mb-2 font-semibold">Contact Us</h3>
          <p class="my-0.5">Phone: +1 (801) 548-6660</p>
          <p class="my-0.5">
            Email:
            <a href="mailto:info@albuom.com" class="hover:underline">info@albuom.com</a>
          </p>
        </div>
        <div>
          <h3 class="mb-2 font-semibold">Follow us</h3>
          <div class="flex gap-4 mt-2">
            <a
              href="https://facebook.com"
              target="_blank"
              aria-label="Facebook"
              class="transition-colors hover:text-emerald-400"
            >
              <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
                <path
                  d="M22.675 0h-21.35C.6 0 0 .6 0 1.326v21.348C0 23.4.6 24 1.326 24h11.495v-9.294H9.691v-3.622h3.13V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.797.143v3.24l-1.918.001c-1.504 0-1.797.715-1.797 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116C23.4 24 24 23.4 24 22.674V1.326C24 .6 23.4 0 22.675 0z"
                />
              </svg>
            </a>
            <a
              href="https://twitter.com"
              target="_blank"
              aria-label="X"
              class="transition-colors hover:text-emerald-400"
            >
              <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
                <path
                  d="M17.643 6.857l-4.548 5.568 4.548 5.568h-2.048l-3.548-4.352-3.548 4.352H6.857l4.548-5.568-4.548-5.568h2.048l3.548 4.352 3.548-4.352z"
                />
              </svg>
            </a>
            <a
              href="https://wa.me/18015486669"
              target="_blank"
              aria-label="WhatsApp"
              class="transition-colors hover:text-emerald-400"
            >
              <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
                <path
                  d="M20.52 3.48A11.93 11.93 0 0 0 12 0C5.37 0 0 5.37 0 12c0 2.11.55 4.16 1.6 5.97L0 24l6.03-1.6A11.93 11.93 0 0 0 12 24c6.63 0 12-5.37 12-12 0-3.19-1.24-6.19-3.48-8.52zm-8.52 19.2c-1.85 0-3.66-.48-5.23-1.38l-.37-.21-3.58.95.96-3.49-.21-.36A9.93 9.93 0 0 1 2 12c0-5.52 4.48-10 10-10s10 4.48 10 10-4.48 10-10 10zm5.27-7.41c-.29-.15-1.71-.84-1.97-.93-.26-.09-.45-.13-.64.15-.19.28-.74.93-.91 1.12-.17.19-.33.21-.62.07-.29-.15-1.23-.45-2.34-1.43-.86-.77-1.44-1.72-1.61-2.01-.17-.29-.02-.45.13-.6.13-.13.29-.34.43-.51.14-.17.19-.29.29-.48.1-.19.05-.36-.02-.51-.07-.15-.64-1.54-.88-2.11-.23-.56-.47-.48-.64-.49-.17-.01-.36-.01-.55-.01-.19 0-.48.07-.73.34-.25.27-.96.94-.96 2.29s.98 2.67 1.12 2.85c.14.18 1.93 2.96 4.68 4.15.66.29 1.17.46 1.57.59.66.21 1.26.18 1.73.11.53-.08 1.71-.7 1.95-1.38.24-.68.24-1.27.17-1.38-.07-.11-.26-.18-.55-.33z"
                />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </template>
    <div :class="[!authStore.user ? 'mt-6' : '', 'text-sm', themeColors.footerCopyright]">
      <p>&copy; 2026 Albuom. All rights reserved.</p>
      <RouterLink
        v-if="!authStore.user"
        to="/privacy-policy"
        class="inline-block mt-1 hover:underline opacity-80 hover:opacity-100 transition-opacity"
      >
        Privacy Policy
      </RouterLink>
    </div>
  </footer>
</template>
