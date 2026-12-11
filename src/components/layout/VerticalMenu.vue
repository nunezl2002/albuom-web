<script setup lang="ts">
import { computed, inject, type Ref, ref } from "vue";
import { useRoute } from "vue-router";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import { useAlbumStore, albumControl, canEarnStickers, canFillAlbum } from "@/stores/album";

const route = useRoute();
const albumStore = useAlbumStore();

const albumId = computed(() => route.params.id as string | undefined);
const hasAlbumContext = computed(() => !!albumId.value);

// Album state machine: only enable interaction entries the current state allows.
// The router preloads `selectedAlbum` for /album/:id/* routes; until it matches the URL
// the control is unknown (0) and entries stay disabled, then re-hydrate once it loads.
const albumState = computed(() =>
  albumStore.selectedAlbum?.alb_cli_code === albumId.value ? albumStore.selectedAlbum : null,
);
const control = computed(() => albumControl(albumState.value));
const stickersEnabled = computed(() => canEarnStickers(control.value));
const interactionEnabled = computed(() => canFillAlbum(control.value));
const stickersDisabledTitle = "Questions are not available for this album right now";
const interactionDisabledTitle = "This album is read-only right now";

const notificationsLink = computed(() =>
  hasAlbumContext.value ? `/album/${albumId.value}/notifications` : "/notifications",
);
const profileLink = "/profile";
const friendsLink = computed(() =>
  hasAlbumContext.value ? `/album/${albumId.value}/friends` : "/friends",
);
const stickersLink = computed(() => `/album/${albumId.value}/stickers`);
const wallLink = computed(() => `/album/${albumId.value}/wall`);
const cloudLink = computed(() => `/album/${albumId.value}/cloud`);
const homeLink = computed(() =>
  hasAlbumContext.value ? `/album/${albumId.value}` : "/",
);

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));
</script>

<template>
  <div :class="[themeColors.verticalSidebar, 'h-full flex flex-col']">
    <ul
      :class="[
        themeColors.verticalSidebarText,
        'flex flex-row lg:flex-col flex-1 items-center justify-between lg:justify-start px-2 py-2 lg:py-4 gap-2 w-screen lg:w-full overflow-x-scroll',
      ]"
    >
      <li :class="['p-2 cursor-pointer', themeColors.verticalSidebarAccent]">
        <router-link :to="notificationsLink">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            class="bi bi-bell w-8 h-8"
            viewBox="0 0 16 16"
          >
            <path
              d="M8 16a2 2 0 0 0 2-2H6a2 2 0 0 0 2 2M8 1.918l-.797.161A4 4 0 0 0 4 6c0 .628-.134 2.197-.459 3.742-.16.767-.376 1.566-.663 2.258h10.244c-.287-.692-.502-1.49-.663-2.258C12.134 8.197 12 6.628 12 6a4 4 0 0 0-3.203-3.92zM14.22 12c.223.447.481.801.78 1H1c.299-.199.557-.553.78-1C2.68 10.2 3 6.88 3 6c0-2.42 1.72-4.44 4.005-4.901a1 1 0 1 1 1.99 0A5 5 0 0 1 13 6c0 .88.32 4.2 1.22 6"
            />
          </svg>
        </router-link>
      </li>
      <div class="flex gap-2 lg:flex-col">
        <li
          :class="[
            'px-4 py-2 cursor-pointer flex flex-col items-center justify-end text-sm rounded-md',
            themeColors.verticalSidebarHover,
          ]"
        >
          <router-link :to="profileLink" class="flex flex-col items-center gap-1">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="currentColor"
              class="bi bi-person-fill w-8 h-8"
              viewBox="0 0 16 16"
            >
              <path d="M3 14s-1 0-1-1 1-4 6-4 6 3 6 4-1 1-1 1zm5-6a3 3 0 1 0 0-6 3 3 0 0 0 0 6" />
            </svg>
            Profile
          </router-link>
        </li>
        <li
          :class="[
            'px-3 py-2 cursor-pointer flex flex-col items-center justify-end text-sm rounded-md aspect-square',
            themeColors.verticalSidebarHover,
          ]"
        >
          <router-link :to="friendsLink" class="flex flex-col items-center gap-1">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="currentColor"
              class="bi bi-people-fill w-7 h-7"
              viewBox="0 0 16 16"
            >
              <path
                d="M7 14s-1 0-1-1 1-4 5-4 5 3 5 4-1 1-1 1zm4-6a3 3 0 1 0 0-6 3 3 0 0 0 0 6m-5.784 6A2.24 2.24 0 0 1 5 13c0-1.355.68-2.75 1.936-3.72A6.3 6.3 0 0 0 5 9c-4 0-5 3-5 4s1 1 1 1zM4.5 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5"
              />
            </svg>
            Friends
          </router-link>
        </li>
        <template v-if="hasAlbumContext">
          <li
            :class="[
              'px-2 py-2 flex flex-col items-center justify-end text-sm text-center rounded-md aspect-square',
              stickersEnabled
                ? ['cursor-pointer', themeColors.verticalSidebarHover]
                : 'opacity-40 cursor-not-allowed',
            ]"
            :title="stickersEnabled ? undefined : stickersDisabledTitle"
          >
            <component
              :is="stickersEnabled ? 'router-link' : 'span'"
              :to="stickersEnabled ? stickersLink : undefined"
              class="flex flex-col items-center gap-1"
              :class="stickersEnabled ? '' : 'pointer-events-none'"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="currentColor"
                class="bi bi-plus w-9 h-9"
                viewBox="0 0 16 16"
              >
                <path
                  d="M8 4a.5.5 0 0 1 .5.5v3h3a.5.5 0 0 1 0 1h-3v3a.5.5 0 0 1-1 0v-3h-3a.5.5 0 0 1 0-1h3v-3A.5.5 0 0 1 8 4"
                />
              </svg>
              Stickers
            </component>
          </li>
          <li
            :class="[
              'px-4 py-2 flex flex-col items-center justify-end text-sm text-center gap-2 rounded-md aspect-square',
              interactionEnabled
                ? ['cursor-pointer', themeColors.verticalSidebarHover]
                : 'opacity-40 cursor-not-allowed',
            ]"
            :title="interactionEnabled ? undefined : interactionDisabledTitle"
          >
            <component
              :is="interactionEnabled ? 'router-link' : 'span'"
              :to="interactionEnabled ? wallLink : undefined"
              class="flex flex-col items-center gap-1"
              :class="interactionEnabled ? '' : 'pointer-events-none'"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="currentColor"
                class="bi bi-bricks w-7 h-7"
                viewBox="0 0 16 16"
              >
                <path
                  d="M0 .5A.5.5 0 0 1 .5 0h15a.5.5 0 0 1 .5.5v3a.5.5 0 0 1-.5.5H14v2h1.5a.5.5 0 0 1 .5.5v3a.5.5 0 0 1-.5.5H14v2h1.5a.5.5 0 0 1 .5.5v3a.5.5 0 0 1-.5.5H.5a.5.5 0 0 1-.5-.5v-3a.5.5 0 0 1 .5-.5H2v-2H.5a.5.5 0 0 1-.5-.5v-3A.5.5 0 0 1 .5 6H2V4H.5a.5.5 0 0 1-.5-.5zM3 4v2h4.5V4zm5.5 0v2H13V4zM3 10v2h4.5v-2zm5.5 0v2H13v-2zM1 1v2h3.5V1zm4.5 0v2h5V1zm6 0v2H15V1zM1 7v2h3.5V7zm4.5 0v2h5V7zm6 0v2H15V7zM1 13v2h3.5v-2zm4.5 0v2h5v-2zm6 0v2H15v-2z"
                />
              </svg>
              Wall
            </component>
          </li>
          <li
            :class="[
              'px-4 py-2 flex flex-col items-center justify-end text-sm text-center rounded-md aspect-square',
              interactionEnabled
                ? ['cursor-pointer', themeColors.verticalSidebarHover]
                : 'opacity-40 cursor-not-allowed',
            ]"
            :title="interactionEnabled ? undefined : interactionDisabledTitle"
          >
            <component
              :is="interactionEnabled ? 'router-link' : 'span'"
              :to="interactionEnabled ? cloudLink : undefined"
              class="flex flex-col items-center gap-1"
              :class="interactionEnabled ? '' : 'pointer-events-none'"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="currentColor"
                class="bi bi-clouds-fill w-8 h-8"
                viewBox="0 0 16 16"
              >
                <path d="M11.473 9a4.5 4.5 0 0 0-8.72-.99A3 3 0 0 0 3 14h8.5a2.5 2.5 0 1 0-.027-5" />
                <path
                  d="M14.544 9.772a3.5 3.5 0 0 0-2.225-1.676 5.5 5.5 0 0 0-6.337-4.002 4.002 4.002 0 0 1 7.392.91 2.5 2.5 0 0 1 1.17 4.769z"
                />
              </svg>
              Cloud
            </component>
          </li>
        </template>
      </div>

      <li class="p-2 cursor-pointer lg:mt-auto flex flex-col items-center text-sm text-center">
        <router-link
          :to="homeLink"
          class="flex flex-col items-center"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            class="bi bi-house-fill w-9 h-9"
            viewBox="0 0 16 16"
          >
            <path
              d="M8.707 1.5a1 1 0 0 0-1.414 0L.646 8.146a.5.5 0 0 0 .708.708L8 2.207l6.646 6.647a.5.5 0 0 0 .708-.708L13 5.793V2.5a.5.5 0 0 0-.5-.5h-1a.5.5 0 0 0-.5.5v1.293z"
            />
            <path d="m8 3.293 6 6V13.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 13.5V9.293z" />
          </svg>
        </router-link>
      </li>
    </ul>
  </div>
</template>
