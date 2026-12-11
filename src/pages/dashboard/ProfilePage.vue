<script setup lang="ts">
import { computed, inject, reactive, ref, type Ref, watch } from "vue";
import { useRouter } from "vue-router";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import { useAuthStore } from "@/stores/auth";
import { countryNameFromCode } from "@/utils/country";
import UiInput from "@/components/ui/UiInput.vue";
import UiButton from "@/components/ui/UiButton.vue";
import UiCard from "@/components/ui/UiCard.vue";
import UiTextarea from "@/components/ui/UiTextarea.vue";
import ConfirmModal from "@/components/ui/ConfirmModal.vue";
import { useAdminRequestsStore } from "@/stores/adminRequests";

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "dark"));
const authStore = useAuthStore();
const adminRequestsStore = useAdminRequestsStore();
const router = useRouter();

const form = reactive({
  name: "",
  username: "",
  email: "",
  phone: "",
});

// Inicializar el formulario cuando el perfil esté disponible
watch(
  () => authStore.profile,
  (profile) => {
    if (profile) {
      form.name = profile.name || "";
      form.username = profile.username || "";
      form.email = profile.email || "";
      form.phone = profile.phone || "";
    }
  },
  { immediate: true },
);

const isLoadingProfile = computed(() => authStore.loadingProfile);

// Request Admin Role
const REASON_MAX = 500;
const requestReason = ref("");
const requestSubmitting = computed(() => adminRequestsStore.submitting);
const requestSubmitError = computed(() => adminRequestsStore.submitError);
const requestSuccessMessage = ref<string | null>(null);
const myRequest = computed(() => adminRequestsStore.myRequest);
const loadingMyRequest = computed(() => adminRequestsStore.loadingMyRequest);

watch(
  () => authStore.profile,
  (profile) => {
    if (profile && !authStore.isAdmin) {
      adminRequestsStore.fetchMyRequest();
    }
  },
  { immediate: true },
);

// If the latest fetched request is "approved", the backend already promoted the user to
// Album3 — refresh the profile so isAdmin flips without requiring the user to log out again.
watch(
  () => adminRequestsStore.myRequest?.status,
  (status) => {
    if (status === "approved") {
      authStore.fetchProfile();
    }
  },
);

const submitAdminRequest = async () => {
  requestSuccessMessage.value = null;
  const { ok } = await adminRequestsStore.submitRequest(requestReason.value);
  if (ok) {
    requestReason.value = "";
    requestSuccessMessage.value = "Your request has been submitted.";
    setTimeout(() => {
      requestSuccessMessage.value = null;
    }, 3000);
  }
};

// Country is managed automatically by the backend (resolved by IP on the first
// authenticated request) and is immutable, so it is shown read-only here.
const countryName = computed(() => countryNameFromCode(authStore.profile?.country));

const avatarFile = ref<File | null>(null);
const avatarPreview = ref<string | null>(null);
const loading = ref(false);
const errorMessage = ref<string | null>(null);
const successMessage = ref<string | null>(null);
const uploadingAvatar = ref(false);

// Account deletion
const showDeleteConfirm = ref(false);
const deleting = ref(false);
const deleteError = ref<string | null>(null);

const confirmDelete = async () => {
  deleting.value = true;
  deleteError.value = null;
  try {
    await authStore.deleteAccount();
    // Account deleted and session cleared — leave the authenticated area.
    showDeleteConfirm.value = false;
    router.push("/login");
  } catch (error) {
    // On failure the session is kept; show a clear message.
    deleteError.value = error instanceof Error ? error.message : "Could not delete account.";
    showDeleteConfirm.value = false;
  } finally {
    deleting.value = false;
  }
};

const avatarError = ref(false);

const userAvatar = computed(() => avatarPreview.value || authStore.profile?.avatar || null);

// Reset the error flag whenever the avatar source changes so a new/valid URL
// gets another chance to load.
watch(userAvatar, () => {
  avatarError.value = false;
});

const showAvatar = computed(() => !!userAvatar.value && !avatarError.value);

const userInitials = computed(() => {
  const name = authStore.profile?.name || authStore.profile?.username || "U";
  const parts = name
    .trim()
    .split(" ")
    .filter((p) => p.length > 0);
  if (parts.length >= 2 && parts[0]?.[0] && parts[1]?.[0]) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
});

const handleAvatarChange = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];

  if (file) {
    avatarFile.value = file;
    const reader = new FileReader();
    reader.onload = (e) => {
      avatarPreview.value = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  }
};

const uploadAvatar = async () => {
  if (!avatarFile.value) return;

  try {
    uploadingAvatar.value = true;
    errorMessage.value = null;

    await authStore.updateProfilePhoto(avatarFile.value);

    successMessage.value = "Foto actualizada correctamente";
    avatarFile.value = null;

    setTimeout(() => {
      successMessage.value = null;
    }, 3000);
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : "Error al actualizar la foto";
  } finally {
    uploadingAvatar.value = false;
  }
};

const handleSubmit = async () => {
  loading.value = true;
  errorMessage.value = null;
  successMessage.value = null;

  try {
    await authStore.updateProfile({
      name: form.name,
      username: form.username,
      email: form.email,
      phone: form.phone,
    });

    successMessage.value = "Perfil actualizado correctamente";

    setTimeout(() => {
      successMessage.value = null;
    }, 3000);
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : "Error al actualizar el perfil";
  } finally {
    loading.value = false;
  }
};

const handleCancel = () => {
  router.back();
};

const loggingOut = ref(false);

const handleLogout = async () => {
  loggingOut.value = true;
  try {
    await authStore.logout();
    router.push("/");
  } finally {
    loggingOut.value = false;
  }
};

const toggleTheme = () => {
  if (theme) {
    theme.value = theme.value === "dark" ? "light" : "dark";
  }
};
</script>

<template>
  <div class="min-h-screen p-4 md:p-8">
    <div class="mx-auto max-w-4xl">
      <!-- Header -->
      <div class="mb-8">
        <button
          @click="handleCancel"
          class="mb-4 flex items-center gap-2 text-sm font-medium transition-colors"
          :class="
            theme === 'dark'
              ? 'text-stone-400 hover:text-white'
              : 'text-stone-600 hover:text-stone-900'
          "
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Volver
        </button>
        <h1 class="text-3xl font-bold" :class="themeColors.heading">Mi Perfil</h1>
        <p class="mt-2" :class="themeColors.body">
          Gestiona tu información personal y foto de perfil
        </p>
      </div>

      <!-- Messages -->
      <div
        v-if="successMessage"
        class="mb-6 rounded-lg p-4"
        :class="theme === 'dark' ? 'bg-green-500/10 text-green-400' : 'bg-green-50 text-green-700'"
      >
        {{ successMessage }}
      </div>

      <div
        v-if="errorMessage"
        class="mb-6 rounded-lg p-4"
        :class="theme === 'dark' ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-700'"
      >
        {{ errorMessage }}
      </div>

      <div class="grid gap-6 lg:grid-cols-3">
        <!-- Loading State -->
        <template v-if="isLoadingProfile">
          <!-- Avatar Section Skeleton -->
          <div class="lg:col-span-1">
            <UiCard :tone="theme">
              <div class="flex flex-col items-center gap-4 p-6">
                <div
                  class="h-32 w-32 rounded-full animate-pulse"
                  :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
                ></div>
                <div class="w-full space-y-2">
                  <div
                    class="h-4 w-24 mx-auto rounded animate-pulse"
                    :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
                  ></div>
                  <div
                    class="h-3 w-32 mx-auto rounded animate-pulse"
                    :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
                  ></div>
                </div>
              </div>
            </UiCard>

            <!-- Theme Section Skeleton -->
            <UiCard :tone="theme" class="mt-6">
              <div class="p-6">
                <div
                  class="h-5 w-24 rounded animate-pulse mb-4"
                  :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
                ></div>
                <div class="flex items-center justify-between">
                  <div class="space-y-2 flex-1">
                    <div
                      class="h-4 w-16 rounded animate-pulse"
                      :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
                    ></div>
                    <div
                      class="h-3 w-24 rounded animate-pulse"
                      :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
                    ></div>
                  </div>
                  <div
                    class="h-10 w-20 rounded-full animate-pulse"
                    :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
                  ></div>
                </div>
              </div>
            </UiCard>
          </div>

          <!-- Form Section Skeleton -->
          <div class="lg:col-span-2">
            <UiCard :tone="theme">
              <div class="space-y-6 p-6">
                <div class="grid gap-6 md:grid-cols-2">
                  <div class="space-y-2">
                    <div
                      class="h-4 w-32 rounded animate-pulse"
                      :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
                    ></div>
                    <div
                      class="h-10 w-full rounded animate-pulse"
                      :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
                    ></div>
                  </div>
                  <div class="space-y-2">
                    <div
                      class="h-4 w-32 rounded animate-pulse"
                      :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
                    ></div>
                    <div
                      class="h-10 w-full rounded animate-pulse"
                      :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
                    ></div>
                  </div>
                </div>
                <div class="space-y-2">
                  <div
                    class="h-4 w-32 rounded animate-pulse"
                    :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
                  ></div>
                  <div
                    class="h-10 w-full rounded animate-pulse"
                    :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
                  ></div>
                </div>
                <div class="space-y-2">
                  <div
                    class="h-4 w-32 rounded animate-pulse"
                    :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
                  ></div>
                  <div
                    class="h-10 w-full rounded animate-pulse"
                    :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
                  ></div>
                </div>
              </div>
            </UiCard>
          </div>
        </template>

        <!-- Loaded State -->
        <template v-else>
          <!-- Avatar Section -->
          <div class="lg:col-span-1">
            <UiCard :tone="theme">
              <div class="flex flex-col items-center gap-4 p-6">
                <div class="relative">
                  <!-- Avatar Display -->
                  <div
                    v-if="!showAvatar"
                    class="h-32 w-32 rounded-full flex items-center justify-center text-3xl font-semibold"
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
                    alt="Avatar"
                    class="h-32 w-32 rounded-full object-cover"
                    referrerpolicy="no-referrer"
                    @error="avatarError = true"
                  />

                  <!-- Upload Button Overlay -->
                  <label
                    class="absolute inset-0 flex cursor-pointer items-center justify-center rounded-full bg-black/50 opacity-0 transition-opacity hover:opacity-100"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      class="h-8 w-8 text-white"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                    >
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                    <input
                      type="file"
                      accept="image/*"
                      class="hidden"
                      @change="handleAvatarChange"
                    />
                  </label>
                </div>

                <div class="text-center">
                  <p class="text-sm font-medium" :class="themeColors.heading">Foto de perfil</p>
                  <p class="mt-1 text-xs" :class="themeColors.body">JPG, PNG o GIF (Máx. 5MB)</p>
                </div>

                <UiButton
                  v-if="avatarFile"
                  type="button"
                  :disabled="uploadingAvatar"
                  @click="uploadAvatar"
                  class="w-full"
                >
                  {{ uploadingAvatar ? "Subiendo..." : "Guardar foto" }}
                </UiButton>
              </div>
            </UiCard>

            <!-- Theme Section -->
            <UiCard :tone="theme" class="mt-6">
              <div class="p-6">
                <h3 class="text-lg font-semibold mb-4" :class="themeColors.heading">Apariencia</h3>
                <div class="flex items-center justify-between">
                  <div>
                    <p class="text-sm font-medium" :class="themeColors.heading">Tema</p>
                    <p class="text-xs mt-1" :class="themeColors.body">
                      {{ theme === "dark" ? "Modo oscuro" : "Modo claro" }}
                    </p>
                  </div>
                  <button
                    type="button"
                    @click="toggleTheme"
                    class="relative inline-flex h-10 w-20 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
                    :class="theme === 'dark' ? 'bg-purple-600' : 'bg-stone-300'"
                  >
                    <span class="sr-only">Cambiar tema</span>
                    <span
                      class="inline-flex h-8 w-8 transform items-center justify-center rounded-full bg-white shadow-lg transition-transform duration-200"
                      :class="theme === 'dark' ? 'translate-x-11' : 'translate-x-1'"
                    >
                      <!-- Moon Icon (Dark Mode) -->
                      <svg
                        v-if="theme === 'dark'"
                        xmlns="http://www.w3.org/2000/svg"
                        class="h-5 w-5 text-purple-600"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                      >
                        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
                      </svg>
                      <!-- Sun Icon (Light Mode) -->
                      <svg
                        v-else
                        xmlns="http://www.w3.org/2000/svg"
                        class="h-5 w-5 text-yellow-600"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                      >
                        <circle cx="12" cy="12" r="4" />
                        <path
                          d="M12 3v2m0 14v2m9-9h-2M5 12H3m14.95 6.95-1.4-1.4M6.45 6.45 5.05 5.05m12.9 0-1.4 1.4M6.45 17.55l-1.4 1.4"
                        />
                      </svg>
                    </span>
                  </button>
                </div>
              </div>
            </UiCard>

            <!-- Session Section -->
            <UiCard :tone="theme" class="mt-6">
              <div class="p-6">
                <h3 class="text-lg font-semibold mb-4" :class="themeColors.heading">Session</h3>
                <p class="text-xs mb-4" :class="themeColors.body">
                  Sign out of your account on this device.
                </p>
                <button
                  type="button"
                  class="flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-40"
                  :class="
                    theme === 'dark'
                      ? 'bg-white/10 text-white hover:bg-white/20'
                      : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
                  "
                  :disabled="loggingOut"
                  @click="handleLogout"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    class="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  {{ loggingOut ? "Signing out..." : "Sign out" }}
                </button>
              </div>
            </UiCard>
          </div>

          <!-- Form Section -->
          <div class="lg:col-span-2">
            <UiCard :tone="theme">
              <form @submit.prevent="handleSubmit" class="space-y-6 p-6">
                <div class="grid gap-6 md:grid-cols-2">
                  <div>
                    <label class="mb-2 block text-sm font-medium" :class="themeColors.heading">
                      Nombre completo
                    </label>
                    <UiInput
                      v-model="form.name"
                      type="text"
                      placeholder="Ej: Juan Pérez"
                      :tone="theme"
                    />
                  </div>

                  <div>
                    <label class="mb-2 block text-sm font-medium" :class="themeColors.heading">
                      Nombre de usuario
                    </label>
                    <UiInput
                      v-model="form.username"
                      type="text"
                      placeholder="Ej: juanperez"
                      :tone="theme"
                    />
                  </div>
                </div>

                <div>
                  <label class="mb-2 block text-sm font-medium" :class="themeColors.heading">
                    Correo electrónico
                  </label>
                  <UiInput
                    v-model="form.email"
                    type="email"
                    placeholder="ejemplo@correo.com"
                    :tone="theme"
                  />
                </div>

                <div>
                  <label class="mb-2 block text-sm font-medium" :class="themeColors.heading">
                    Teléfono
                  </label>
                  <UiInput
                    v-model="form.phone"
                    type="tel"
                    placeholder="Ej: +57 300 123 4567"
                    :tone="theme"
                  />
                </div>

                <div>
                  <label class="mb-2 block text-sm font-medium" :class="themeColors.heading">
                    Country
                  </label>
                  <div
                    class="rounded-lg border px-3 py-2 text-sm"
                    :class="
                      theme === 'dark'
                        ? 'border-white/10 bg-white/5 text-stone-300'
                        : 'border-stone-200 bg-stone-50 text-stone-600'
                    "
                  >
                    {{ countryName || "Not set" }}
                  </div>
                </div>

                <div class="flex flex-col gap-3 sm:flex-row sm:justify-end">
                  <UiButton
                    type="button"
                    variant="ghost"
                    @click="handleCancel"
                    class="w-full sm:w-auto"
                  >
                    Cancelar
                  </UiButton>
                  <UiButton type="submit" :disabled="loading" class="w-full sm:w-auto">
                    {{ loading ? "Guardando..." : "Guardar cambios" }}
                  </UiButton>
                </div>
              </form>
            </UiCard>
          </div>
        </template>
      </div>

      <!-- Request Admin Role -->
      <UiCard v-if="!authStore.isAdmin && !isLoadingProfile" :tone="theme" class="mt-6">
        <div class="p-6">
          <h2 class="text-lg font-semibold" :class="themeColors.heading">Request Admin Role</h2>

          <div
            v-if="loadingMyRequest"
            class="mt-4 h-4 w-40 rounded animate-pulse"
            :class="theme === 'dark' ? 'bg-white/10' : 'bg-stone-200'"
          ></div>

          <template v-else>
            <!-- Never requested, or previously rejected: show the form -->
            <template v-if="!myRequest || myRequest.status === 'rejected'">
              <p class="mt-2 text-sm" :class="themeColors.body">
                Request admin access to create and manage your own albums.
              </p>

              <div
                v-if="myRequest?.status === 'rejected'"
                class="mt-4 rounded-lg p-3 text-sm"
                :class="theme === 'dark' ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-700'"
              >
                Your previous request was rejected.
                <span v-if="myRequest.rejection_reason"
                  >Reason: {{ myRequest.rejection_reason }}</span
                >
              </div>

              <div class="mt-4">
                <UiTextarea
                  v-model="requestReason"
                  label="Reason (optional)"
                  placeholder="Why do you need admin access?"
                  :rows="3"
                  :tone="theme"
                />
                <p class="mt-1 text-xs text-right" :class="themeColors.body">
                  {{ requestReason.length }}/{{ REASON_MAX }}
                </p>
              </div>

              <p
                v-if="requestSubmitError"
                class="mt-2 text-sm"
                :class="theme === 'dark' ? 'text-red-400' : 'text-red-700'"
              >
                {{ requestSubmitError }}
              </p>
              <p
                v-if="requestSuccessMessage"
                class="mt-2 text-sm"
                :class="theme === 'dark' ? 'text-green-400' : 'text-green-700'"
              >
                {{ requestSuccessMessage }}
              </p>

              <UiButton
                type="button"
                :disabled="requestSubmitting || requestReason.length > REASON_MAX"
                class="mt-4"
                @click="submitAdminRequest"
              >
                {{
                  requestSubmitting
                    ? "Submitting..."
                    : myRequest?.status === "rejected"
                      ? "Submit new request"
                      : "Request Admin Role"
                }}
              </UiButton>
            </template>

            <!-- Pending: status only, no form -->
            <template v-else-if="myRequest.status === 'pending'">
              <p class="mt-2 text-sm" :class="themeColors.body">
                Your request is pending review by the superadministrator.
              </p>
              <span
                class="mt-3 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                :class="
                  theme === 'dark'
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'bg-amber-100 text-amber-800'
                "
              >
                Pending
              </span>
            </template>

            <!-- Approved: transitional, self-heals via the watcher above -->
            <template v-else-if="myRequest.status === 'approved'">
              <p class="mt-2 text-sm" :class="themeColors.body">
                Your request was approved. Refreshing your access...
              </p>
            </template>
          </template>
        </div>
      </UiCard>

      <!-- Danger Zone -->
      <UiCard v-if="!isLoadingProfile" :tone="theme" class="mt-6 border-red-500/30">
        <div class="p-6">
          <h2
            class="text-lg font-semibold"
            :class="theme === 'dark' ? 'text-red-400' : 'text-red-600'"
          >
            Delete Account
          </h2>
          <p class="mt-2 text-sm leading-relaxed" :class="themeColors.body">
            This action is permanent and cannot be undone. All your data — albums, stickers, friends
            and uploads — will be removed, and your email address cannot be used to register again.
          </p>

          <p
            v-if="deleteError"
            class="mt-4 rounded-lg p-3 text-sm"
            :class="theme === 'dark' ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-700'"
          >
            {{ deleteError }}
          </p>

          <button
            type="button"
            class="mt-6 rounded-full bg-red-600 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-red-700 focus:outline-none"
            @click="showDeleteConfirm = true"
          >
            Delete My Account
          </button>
        </div>
      </UiCard>
    </div>

    <ConfirmModal
      v-if="showDeleteConfirm"
      danger
      title="Delete your account?"
      confirm-label="Delete My Account"
      cancel-label="Cancel"
      :loading="deleting"
      @confirm="confirmDelete"
      @cancel="showDeleteConfirm = false"
    >
      This will permanently delete your account and all associated data. This action
      <strong>cannot be undone</strong>, and your email address <strong>cannot be reused</strong> to
      register again.
    </ConfirmModal>
  </div>
</template>
