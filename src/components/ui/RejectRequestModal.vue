<script setup lang="ts">
import { computed, inject, ref, type Ref } from "vue";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import UiTextarea from "@/components/ui/UiTextarea.vue";

const props = withDefaults(
  defineProps<{
    loading?: boolean;
    error?: string | null;
  }>(),
  {
    loading: false,
    error: null,
  },
);

const emit = defineEmits<{ confirm: [reason: string]; cancel: [] }>();

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "dark"));

const reason = ref("");

function onCancel() {
  if (!props.loading) emit("cancel");
}
function onConfirm() {
  emit("confirm", reason.value);
}
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 px-4"
      @click.self="onCancel"
    >
      <div
        class="w-full max-w-md rounded-2xl border p-8 shadow-2xl"
        :class="[themeColors.card, themeColors.sidebarBorder]"
      >
        <h2
          class="mb-2 text-xl font-bold"
          :class="theme === 'dark' ? 'text-white' : 'text-stone-900'"
        >
          Reject this request?
        </h2>
        <p class="mb-4 text-sm" :class="theme === 'dark' ? 'text-stone-300' : 'text-stone-600'">
          Optionally explain why. This will be sent to the user as a notification.
        </p>

        <UiTextarea v-model="reason" label="Reason (optional)" :rows="3" :tone="theme" />

        <p
          v-if="error"
          class="mt-3 text-sm"
          :class="theme === 'dark' ? 'text-red-400' : 'text-red-600'"
        >
          {{ error }}
        </p>

        <div class="mt-6 flex flex-col gap-3 sm:flex-row-reverse">
          <button
            type="button"
            :disabled="loading"
            @click="onConfirm"
            class="flex-1 font-bold rounded-full px-6 py-3 text-base text-white transition-colors duration-200 bg-red-600 hover:bg-red-700 disabled:opacity-60 focus:outline-none"
          >
            {{ loading ? "Please wait..." : "Reject request" }}
          </button>
          <button
            type="button"
            :disabled="loading"
            @click="onCancel"
            class="flex-1 font-medium rounded-full px-6 py-3 text-base transition-colors duration-200 disabled:opacity-60 focus:outline-none"
            :class="
              theme === 'dark'
                ? 'bg-white/10 text-white hover:bg-white/20'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            "
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
