<script setup lang="ts">
import LandingPage from './LandingPage.vue';
import VerticalSidebar from "@/components/layout/VerticalSidebar.vue";
import AlbumList from '@/components/album/AlbumList.vue';
import VerticalMenu from '@/components/layout/VerticalMenu.vue';
import { useAuthStore } from '@/stores/auth';

const authStore = useAuthStore();
</script>

<template>
  <!-- Vertical Sidebar -->
  <LandingPage>
    <div :class="['flex flex-col lg:flex-row items-center', authStore.user ? 'justify-between' : 'justify-center']">
      <div v-if="authStore.user" class="lg:order-3 self-stretch w-full lg:w-auto">
        <VerticalMenu />
      </div>

      <div class="lg:order-1">
        <VerticalSidebar />
      </div>

      <!-- Main Content -->
      <div class="sm:px-6 sm:py-4 flex-1 max-w-[1200px] grid justify-center w-full lg:order-2">
        <AlbumList />
      </div>
    </div>
  </LandingPage>
</template>
