<script setup lang="ts">
import { computed, inject, onMounted, ref, type Ref } from "vue";
import { storeToRefs } from "pinia";
import { useNotificationsStore, timeAgo } from "@/stores/notifications";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import LandingPage from "@/pages/public/LandingPage.vue";
import VerticalMenu from "@/components/layout/VerticalMenu.vue";

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));

const notificationsStore = useNotificationsStore();
const { notifications, pagination, loading, error, newNotifications, oldNotifications } =
  storeToRefs(notificationsStore);

const currentPage = ref(1);

const defaultAvatar =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='%23999'%3E%3Cpath d='M11 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0'/%3E%3Cpath fill-rule='evenodd' d='M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8m8-7a7 7 0 0 0-5.468 11.37C3.242 11.226 4.805 10 8 10s4.757 1.225 5.468 2.37A7 7 0 0 0 8 1'/%3E%3C/svg%3E";

function goToPage(page: number) {
  currentPage.value = page;
  notificationsStore.fetchNotifications(page);
}

onMounted(() => {
  notificationsStore.fetchNotifications();
});
</script>

<template>
  <LandingPage>
    <div class="flex flex-col lg:flex-row items-stretch justify-between min-h-[60vh]">
      <div class="lg:order-2 self-stretch w-full lg:w-auto">
        <VerticalMenu />
      </div>

      <div class="flex-1 w-full lg:order-1 p-4 sm:p-6 md:p-8">
        <!-- Header -->
        <div class="flex items-center justify-center gap-2 mb-6">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            class="w-7 h-7"
            :class="themeColors.heading"
            viewBox="0 0 16 16"
          >
            <path
              d="M8 16a2 2 0 0 0 2-2H6a2 2 0 0 0 2 2M8 1.918l-.797.161A4 4 0 0 0 4 6c0 .628-.134 2.197-.459 3.742-.16.767-.376 1.566-.663 2.258h10.244c-.287-.692-.502-1.49-.663-2.258C12.134 8.197 12 6.628 12 6a4 4 0 0 0-3.203-3.92zM14.22 12c.223.447.481.801.78 1H1c.299-.199.557-.553.78-1C2.68 10.2 3 6.88 3 6c0-2.42 1.72-4.44 4.005-4.901a1 1 0 1 1 1.99 0A5 5 0 0 1 13 6c0 .88.32 4.2 1.22 6"
            />
          </svg>
          <h1 :class="[themeColors.heading, 'text-2xl sm:text-3xl font-bold']">Notifications</h1>
        </div>

        <div class="w-full sm:w-[80%] lg:w-[60%] mx-auto">
          <!-- Loading -->
          <div v-if="loading" class="flex flex-col items-center justify-center py-16 gap-4">
            <div
              class="w-12 h-12 rounded-full border-4 border-t-transparent animate-spin"
              :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
            ></div>
            <p :class="themeColors.body">Loading notifications...</p>
          </div>

          <!-- Error -->
          <div v-else-if="error" class="text-center py-16">
            <p class="text-red-500 text-lg">{{ error }}</p>
            <button
              class="mt-4 px-6 py-2 rounded-full font-medium transition-colors"
              :class="
                theme === 'dark'
                  ? 'bg-white/10 text-white hover:bg-white/20'
                  : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
              "
              @click="notificationsStore.fetchNotifications(currentPage)"
            >
              Retry
            </button>
          </div>

          <!-- Empty -->
          <div v-else-if="notifications.length === 0" class="text-center py-16">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="currentColor"
              class="w-16 h-16 mx-auto mb-4 opacity-30"
              :class="themeColors.body"
              viewBox="0 0 16 16"
            >
              <path
                d="M8 16a2 2 0 0 0 2-2H6a2 2 0 0 0 2 2M8 1.918l-.797.161A4 4 0 0 0 4 6c0 .628-.134 2.197-.459 3.742-.16.767-.376 1.566-.663 2.258h10.244c-.287-.692-.502-1.49-.663-2.258C12.134 8.197 12 6.628 12 6a4 4 0 0 0-3.203-3.92zM14.22 12c.223.447.481.801.78 1H1c.299-.199.557-.553.78-1C2.68 10.2 3 6.88 3 6c0-2.42 1.72-4.44 4.005-4.901a1 1 0 1 1 1.99 0A5 5 0 0 1 13 6c0 .88.32 4.2 1.22 6"
              />
            </svg>
            <p :class="[themeColors.body, 'text-lg']">No notifications yet.</p>
          </div>

          <!-- Notifications -->
          <div v-else class="flex flex-col gap-6">
            <!-- New notifications -->
            <div v-if="newNotifications.length > 0">
              <h2 :class="[themeColors.heading, 'text-lg font-bold mb-3']">New notifications</h2>
              <div class="flex flex-col gap-3">
                <div
                  v-for="notif in newNotifications"
                  :key="notif.id"
                  class="flex items-start gap-4 p-4 rounded-xl"
                  :class="
                    theme === 'dark'
                      ? 'bg-[#0d5956]/20 border border-[#167a76]/30'
                      : 'bg-[#167a76]/5 border border-[#167a76]/15'
                  "
                >
                  <img
                    :src="defaultAvatar"
                    alt=""
                    class="w-12 h-12 rounded-full object-cover shrink-0"
                  />
                  <div class="flex-1 min-w-0">
                    <p :class="[themeColors.heading, 'font-medium leading-snug']">
                      {{ notif.message }}
                    </p>
                    <p :class="[themeColors.body, 'text-sm opacity-60 mt-1']">
                      {{ timeAgo(notif.created_at) }}
                    </p>
                  </div>
                  <!-- Unread dot -->
                  <span class="shrink-0 mt-2 w-2.5 h-2.5 rounded-full bg-[#167a76]"></span>
                </div>
              </div>
            </div>

            <!-- Old notifications -->
            <div v-if="oldNotifications.length > 0">
              <h2 :class="[themeColors.heading, 'text-lg font-bold mb-3']">Old notifications</h2>
              <div class="flex flex-col gap-3">
                <div
                  v-for="notif in oldNotifications"
                  :key="notif.id"
                  class="flex items-start gap-4 p-4 rounded-xl"
                  :class="
                    theme === 'dark'
                      ? 'bg-white/5'
                      : 'bg-stone-200/70'
                  "
                >
                  <img
                    :src="defaultAvatar"
                    alt=""
                    class="w-12 h-12 rounded-full object-cover shrink-0"
                  />
                  <div class="flex-1 min-w-0">
                    <p :class="[themeColors.heading, 'font-medium leading-snug']">
                      {{ notif.message }}
                    </p>
                    <p :class="[themeColors.body, 'text-sm opacity-60 mt-1']">
                      {{ timeAgo(notif.created_at) }}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <!-- Pagination -->
            <div
              v-if="pagination && pagination.last_page > 1"
              class="flex items-center justify-center gap-2 mt-2"
            >
              <button
                :disabled="currentPage <= 1"
                class="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-40"
                :class="
                  theme === 'dark'
                    ? 'bg-white/10 text-white hover:bg-white/20'
                    : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                "
                @click="goToPage(currentPage - 1)"
              >
                Previous
              </button>
              <span :class="[themeColors.body, 'text-sm']">
                {{ currentPage }} / {{ pagination.last_page }}
              </span>
              <button
                :disabled="currentPage >= pagination.last_page"
                class="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-40"
                :class="
                  theme === 'dark'
                    ? 'bg-white/10 text-white hover:bg-white/20'
                    : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                "
                @click="goToPage(currentPage + 1)"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </LandingPage>
</template>
