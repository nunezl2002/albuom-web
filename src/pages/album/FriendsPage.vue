<script setup lang="ts">
import { computed, inject, onMounted, onBeforeUnmount, ref, type Ref } from "vue";
import { storeToRefs } from "pinia";
import {
  useFriendsStore,
  getFriendshipRole,
  type Friend,
  type SearchUser,
} from "@/stores/friends";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import LandingPage from "@/pages/public/LandingPage.vue";
import VerticalMenu from "@/components/layout/VerticalMenu.vue";

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));

const friendsStore = useFriendsStore();
const {
  friends,
  pagination,
  loading,
  error,
  searchResults,
  searchLoading,
  sendingRequest,
  sentRequests,
  cancellingRequest,
} = storeToRefs(friendsStore);

const currentPage = ref(1);
const searchQuery = ref("");
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

const isSearching = computed(() => searchQuery.value.trim().length > 0);

function goToPage(page: number) {
  currentPage.value = page;
  friendsStore.fetchFriends(page);
}

function displayName(user: Friend | SearchUser): string {
  return user.name || user.username || user.email;
}

const defaultAvatar =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='%23999'%3E%3Cpath d='M11 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0'/%3E%3Cpath fill-rule='evenodd' d='M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8m8-7a7 7 0 0 0-5.468 11.37C3.242 11.226 4.805 10 8 10s4.757 1.225 5.468 2.37A7 7 0 0 0 8 1'/%3E%3C/svg%3E";

/** Convert country code (e.g. "CO", "ES") to flag emoji */
function countryFlag(code: string | null): string {
  if (!code || code.length !== 2) return "";
  const upper = code.toUpperCase();
  return String.fromCodePoint(
    ...upper.split("").map((c) => 0x1f1e6 + c.charCodeAt(0) - 65),
  );
}

interface RoleBadge {
  label: string;
  classes: string;
}

function roleBadge(friend: Friend): RoleBadge {
  const role = getFriendshipRole(friend);
  switch (role) {
    case "friend":
      return { label: "Friend", classes: "bg-emerald-500/20 text-emerald-400" };
    case "sender":
      return { label: "Request Sent", classes: "bg-amber-500/20 text-amber-400" };
    case "receiver":
      return { label: "Pending", classes: "bg-blue-500/20 text-blue-400" };
    default:
      return { label: "User", classes: "bg-stone-500/20 text-stone-400" };
  }
}

function onSearchInput() {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    if (searchQuery.value.trim()) {
      friendsStore.searchUsers(searchQuery.value);
    } else {
      friendsStore.searchResults = [];
    }
  }, 400);
}

function clearSearch() {
  searchQuery.value = "";
  friendsStore.searchResults = [];
  friendsStore.sentRequests.clear();
  friendsStore.fetchFriends(currentPage.value);
}

async function handleSendRequest(user: SearchUser) {
  await friendsStore.sendFriendRequest(user.pkid);
}

async function handleCancelRequest(friend: Friend) {
  await friendsStore.cancelFriendRequest(friend.pkid);
}

function userHasFriendship(user: SearchUser): boolean {
  if (sentRequests.value.has(user.pkid)) return true;
  if (!user.friendship) return false;
  // Status 3 = cancelled, allow re-sending
  return user.friendship.fot_fri_cot !== 3;
}

function userStatusLabel(user: SearchUser): string {
  if (sentRequests.value.has(user.pkid)) return "Request Sent";
  if (user.friendship) return "Already connected";
  return "";
}

onMounted(() => {
  friendsStore.fetchFriends();
});

onBeforeUnmount(() => {
  if (debounceTimer) clearTimeout(debounceTimer);
});
</script>

<template>
  <LandingPage>
    <div class="flex flex-col lg:flex-row items-stretch justify-between min-h-[60vh]">
      <div class="lg:order-2 self-stretch w-full lg:w-auto">
        <VerticalMenu />
      </div>

      <div class="flex-1 w-full lg:order-1 p-4 sm:p-6 md:p-8">
        <h1 :class="[themeColors.heading, 'text-2xl sm:text-3xl font-bold text-center mb-6']">
          Friends
        </h1>

        <div class="w-full sm:w-[80%] lg:w-[60%] mx-auto">
          <!-- Search bar -->
          <div
            class="flex items-center gap-3 px-5 py-3 rounded-full mb-5"
            :class="theme === 'dark' ? 'bg-[#0d5956]' : 'bg-[#0d5956]'"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="currentColor"
              class="w-5 h-5 shrink-0 text-white/70"
              viewBox="0 0 16 16"
            >
              <path
                d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001q.044.06.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1 1 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0"
              />
            </svg>
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Search friends"
              class="flex-1 bg-transparent outline-none text-white placeholder-white/50 text-sm"
              @input="onSearchInput"
            />
            <button
              v-if="isSearching"
              class="cursor-pointer w-6 h-6 rounded-full flex items-center justify-center text-white/70 hover:text-white transition-colors"
              @click="clearSearch"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 16 16"
                fill="currentColor"
                class="w-4 h-4"
              >
                <path
                  d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708"
                />
              </svg>
            </button>
          </div>

          <!-- Search loading -->
          <div
            v-if="isSearching && searchLoading"
            class="flex items-center justify-center py-12"
          >
            <div
              class="w-8 h-8 rounded-full border-4 border-t-transparent animate-spin"
              :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
            ></div>
          </div>

          <!-- Search results -->
          <div
            v-else-if="isSearching && !searchLoading"
            class="flex flex-col gap-3"
          >
            <div
              v-if="searchResults.length === 0"
              class="text-center py-12"
            >
              <p :class="[themeColors.body, 'text-sm']">No users found.</p>
            </div>

            <div
              v-for="user in searchResults"
              :key="user.pkid"
              class="flex items-center gap-4 px-4 py-3 rounded-xl transition-colors"
              :class="
                theme === 'dark'
                  ? 'bg-white/5'
                  : 'bg-stone-200/70'
              "
            >
              <img
                :src="user.avatar || defaultAvatar"
                :alt="displayName(user)"
                class="w-12 h-12 rounded-full object-cover shrink-0"
                referrerpolicy="no-referrer"
                @error="($event.target as HTMLImageElement).src = defaultAvatar"
              />
              <div class="flex-1 min-w-0">
                <p :class="[themeColors.heading, 'font-semibold truncate']">
                  {{ displayName(user) }}
                  <span v-if="user.picture" class="ml-1">{{
                    countryFlag(user.picture)
                  }}</span>
                </p>
                <p :class="[themeColors.body, 'text-sm truncate opacity-70']">
                  {{ user.email }}
                </p>
              </div>

              <!-- Already connected or sent -->
              <span
                v-if="userHasFriendship(user)"
                class="shrink-0 text-xs font-medium px-3 py-1.5 rounded-full bg-stone-500/20 text-stone-400"
              >
                {{ userStatusLabel(user) }}
              </span>

              <!-- Send request button -->
              <button
                v-else
                :disabled="sendingRequest.has(user.pkid)"
                class="cursor-pointer shrink-0 p-2 rounded-full text-white transition-colors disabled:opacity-50"
                :class="
                  theme === 'dark'
                    ? 'bg-white/15 hover:bg-white/25'
                    : 'bg-[#167a76] hover:bg-[#125e5b]'
                "
                @click="handleSendRequest(user)"
              >
                <svg
                  v-if="!sendingRequest.has(user.pkid)"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="currentColor"
                  class="w-5 h-5"
                  viewBox="0 0 16 16"
                >
                  <path
                    d="M6 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6m2-3a2 2 0 1 1-4 0 2 2 0 0 1 4 0m4 8c0 1-1 1-1 1H1s-1 0-1-1 1-4 6-4 6 3 6 4m-1-.004c-.001-.246-.154-.986-.832-1.664C9.516 10.68 8.289 10 6 10s-3.516.68-4.168 1.332c-.678.678-.83 1.418-.832 1.664z"
                  />
                  <path
                    fill-rule="evenodd"
                    d="M13.5 5a.5.5 0 0 1 .5.5V7h1.5a.5.5 0 0 1 0 1H14v1.5a.5.5 0 0 1-1 0V8h-1.5a.5.5 0 0 1 0-1H13V5.5a.5.5 0 0 1 .5-.5"
                  />
                </svg>
                <div
                  v-else
                  class="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin"
                ></div>
              </button>
            </div>
          </div>

          <!-- Friends list (when not searching) -->
          <template v-else>
            <!-- Loading -->
            <div v-if="loading" class="flex flex-col items-center justify-center py-16 gap-4">
              <div
                class="w-12 h-12 rounded-full border-4 border-t-transparent animate-spin"
                :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
              ></div>
              <p :class="themeColors.body">Loading friends...</p>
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
                @click="friendsStore.fetchFriends(currentPage)"
              >
                Retry
              </button>
            </div>

            <!-- Empty -->
            <div v-else-if="friends.length === 0" class="text-center py-16">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="currentColor"
                class="w-16 h-16 mx-auto mb-4 opacity-30"
                :class="themeColors.body"
                viewBox="0 0 16 16"
              >
                <path d="M15 14s1 0 1-1-1-4-5-4-5 3-5 4 1 1 1 1zm-7.978-1L7 12.996c.001-.264.167-1.03.76-1.72C8.312 10.629 9.282 10 11 10c1.717 0 2.687.63 3.24 1.276.593.69.758 1.457.76 1.72l-.008.002-.014.002zM11 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4m3-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0M6.936 9.28a6 6 0 0 0-1.23-.247A7 7 0 0 0 5 9c-4 0-5 3-5 4s1 1 1 1h4.216A2.24 2.24 0 0 1 5 13c0-1.01.377-2.042 1.09-2.904.243-.294.526-.569.846-.816M4.92 10A5.5 5.5 0 0 0 4 13H1c0-.26.164-1.03.76-1.724.545-.636 1.492-1.256 3.16-1.275ZM1.5 5.5a3 3 0 1 1 6 0 3 3 0 0 1-6 0m3-2a2 2 0 1 0 0 4 2 2 0 0 0 0-4" />
              </svg>
              <p :class="[themeColors.body, 'text-lg']">No friends yet.</p>
            </div>

            <!-- Friends list -->
            <div v-else class="flex flex-col gap-3">
              <div
                v-for="friend in friends"
                :key="friend.pkid"
                class="flex items-center gap-4 px-4 py-3 rounded-xl transition-colors"
                :class="
                  theme === 'dark'
                    ? 'bg-white/5 hover:bg-white/10'
                    : 'bg-stone-200/70 hover:bg-stone-200'
                "
              >
                <img
                  :src="friend.avatar || defaultAvatar"
                  :alt="displayName(friend)"
                  class="w-12 h-12 rounded-full object-cover shrink-0"
                  referrerpolicy="no-referrer"
                  @error="($event.target as HTMLImageElement).src = defaultAvatar"
                />
                <div class="flex-1 min-w-0">
                  <p :class="[themeColors.heading, 'font-semibold truncate']">
                    {{ displayName(friend) }}
                    <span v-if="friend.picture" class="ml-1">{{
                      countryFlag(friend.picture)
                    }}</span>
                  </p>
                </div>

                <!-- Status badge -->
                <span
                  class="shrink-0 text-xs font-semibold px-2 py-1 rounded-full"
                  :class="roleBadge(friend).classes"
                >
                  {{ roleBadge(friend).label }}
                </span>

                <!-- Cancel request button (for sent requests) -->
                <button
                  v-if="getFriendshipRole(friend) === 'sender'"
                  :disabled="cancellingRequest.has(friend.pkid)"
                  class="cursor-pointer shrink-0 p-2 rounded-full transition-colors disabled:opacity-50"
                  :class="
                    theme === 'dark'
                      ? 'text-red-400 hover:bg-white/10'
                      : 'text-red-500 hover:bg-red-50'
                  "
                  title="Cancel request"
                  @click="handleCancelRequest(friend)"
                >
                  <svg
                    v-if="!cancellingRequest.has(friend.pkid)"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 16 16"
                    fill="currentColor"
                    class="w-5 h-5"
                  >
                    <path
                      d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708"
                    />
                  </svg>
                  <div
                    v-else
                    class="w-5 h-5 rounded-full border-2 border-red-400 border-t-transparent animate-spin"
                  ></div>
                </button>
              </div>

              <!-- Pagination -->
              <div
                v-if="pagination && pagination.last_page > 1"
                class="flex items-center justify-center gap-2 mt-4"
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
          </template>
        </div>
      </div>
    </div>
  </LandingPage>
</template>
