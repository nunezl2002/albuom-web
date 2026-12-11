<script setup lang="ts">
import { computed, inject, ref, type Ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import UiButton from "@/components/ui/UiButton.vue";
import UiCard from "@/components/ui/UiCard.vue";
import { useAuthStore } from "@/stores/auth";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import { safeInternalPath } from "@/utils/redirect";

const MailIcon = {
  template: `
    <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <rect width="20" height="16" x="2" y="4" rx="2"/>
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
    </svg>
  `,
};

const CheckCircleIcon = {
  template: `
    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <path d="m9 12 2 2 4-4"/>
    </svg>
  `,
};

const RefreshIcon = {
  template: `
    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
      <path d="M21 3v5h-5"/>
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>
      <path d="M8 16H3v5"/>
    </svg>
  `,
};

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

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const authStore = useAuthStore();
const router = useRouter();
const route = useRoute();

const loadingResend = ref(false);
const loadingCheck = ref(false);
const resendCooldown = ref(0);
const resendMessage = ref<string | null>(null);
const checkMessage = ref<string | null>(null);

let cooldownTimer: ReturnType<typeof setInterval> | null = null;

const startCooldown = () => {
  resendCooldown.value = 60;
  cooldownTimer = setInterval(() => {
    resendCooldown.value--;
    if (resendCooldown.value <= 0 && cooldownTimer) {
      clearInterval(cooldownTimer);
      cooldownTimer = null;
    }
  }, 1000);
};

const handleResend = async () => {
  loadingResend.value = true;
  resendMessage.value = null;
  try {
    await authStore.resendVerificationEmail();
    resendMessage.value = "Correo reenviado. Revisa tu bandeja de entrada (y spam).";
    startCooldown();
  } catch {
    resendMessage.value = "No pudimos reenviar el correo. Intenta de nuevo.";
  } finally {
    loadingResend.value = false;
  }
};

const handleCheckVerification = async () => {
  loadingCheck.value = true;
  checkMessage.value = null;
  try {
    await authStore.reloadUser();
    if (authStore.user?.emailVerified) {
      router.push(safeInternalPath(route.query.redirect) ?? "/");
    } else {
      checkMessage.value = "Tu correo aún no ha sido verificado. Revisa tu email.";
    }
  } catch {
    checkMessage.value = "No pudimos verificar el estado. Intenta de nuevo.";
  } finally {
    loadingCheck.value = false;
  }
};

const handleLogout = async () => {
  await authStore.logout();
  router.push("/");
};

const toggleTheme = () => {
  if (theme) {
    theme.value = theme.value === "dark" ? "light" : "dark";
  }
};

const themeClasses = computed(() => getThemeColors(theme?.value || "dark"));
</script>

<template>
  <main class="relative min-h-screen" :class="themeClasses.main">
    <div
      class="pointer-events-none absolute inset-0"
      :class="themeClasses.backdrop"
      aria-hidden="true"
    ></div>

    <section
      class="relative mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-14"
    >
      <!-- Header -->
      <div class="mb-6 flex items-center justify-between">
        <p
          class="w-fit rounded-full px-3 py-1 text-xs uppercase tracking-[0.35em]"
          :class="themeClasses.badge"
        >
          Albuom
        </p>
        <UiButton
          variant="ghost"
          class="h-8 w-8 rounded-full p-0 text-base shadow-sm transition hover:shadow"
          :class="
            theme === 'dark'
              ? 'border-white/15 bg-white/5 text-white hover:bg-white/10 hover:border-white/30'
              : 'border-stone-300 bg-white text-stone-800 hover:bg-stone-100'
          "
          @click="toggleTheme"
        >
          <component :is="theme === 'dark' ? SunIcon : MoonIcon" />
        </UiButton>
      </div>

      <!-- Grid de dos columnas -->
      <div class="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <!-- Panel principal -->
        <UiCard :tone="theme" class="p-10">
          <!-- Ícono de correo -->
          <div
            class="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl"
            :class="theme === 'dark' ? 'bg-white/8 text-stone-200' : 'bg-stone-100 text-stone-600'"
          >
            <component :is="MailIcon" />
          </div>

          <p class="text-sm font-medium uppercase tracking-[0.25em]" :class="themeClasses.subtle">
            Verificación pendiente
          </p>
          <h2 class="mt-2 text-3xl font-semibold" :class="themeClasses.heading">
            Confirma tu correo
          </h2>
          <p class="mt-2 text-sm" :class="themeClasses.body">
            Hemos enviado un enlace de verificación a
            <span
              class="font-semibold"
              :class="theme === 'dark' ? 'text-stone-100' : 'text-stone-800'"
              >{{ authStore.user?.email }}</span
            >. Debes confirmar tu correo antes de acceder a Albuom.
          </p>

          <!-- Pasos -->
          <ol class="mt-6 space-y-3 text-sm" :class="themeClasses.subtle">
            <li class="flex items-start gap-3">
              <span
                class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                :class="
                  theme === 'dark' ? 'bg-white/10 text-stone-200' : 'bg-stone-200 text-stone-600'
                "
                >1</span
              >
              Abre el correo que enviamos a tu bandeja de entrada.
            </li>
            <li class="flex items-start gap-3">
              <span
                class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                :class="
                  theme === 'dark' ? 'bg-white/10 text-stone-200' : 'bg-stone-200 text-stone-600'
                "
                >2</span
              >
              Haz clic en el enlace "Verificar correo electrónico".
            </li>
            <li class="flex items-start gap-3">
              <span
                class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                :class="
                  theme === 'dark' ? 'bg-white/10 text-stone-200' : 'bg-stone-200 text-stone-600'
                "
                >3</span
              >
              Vuelve aquí y pulsa <strong>"Ya verifiqué mi correo"</strong>.
            </li>
          </ol>

          <!-- Mensajes de estado -->
          <div class="mt-6 space-y-2">
            <p
              v-if="resendMessage"
              class="rounded-md border px-3 py-2 text-sm"
              :class="
                resendMessage.includes('reenviado')
                  ? 'border-green-300/60 bg-green-50 text-green-700'
                  : 'border-red-300/60 bg-red-50 text-red-700'
              "
            >
              {{ resendMessage }}
            </p>
            <p
              v-if="checkMessage"
              class="rounded-md border border-amber-300/60 bg-amber-50 px-3 py-2 text-sm text-amber-700"
            >
              {{ checkMessage }}
            </p>
          </div>

          <!-- Acciones -->
          <div class="mt-8 space-y-3">
            <!-- Botón principal: ya verifiqué -->
            <UiButton
              variant="primary"
              fullWidth
              :disabled="loadingCheck"
              @click="handleCheckVerification"
            >
              <component :is="RefreshIcon" class="mr-2" />
              <span>{{ loadingCheck ? "Verificando..." : "Ya verifiqué mi correo" }}</span>
            </UiButton>

            <!-- Reenviar correo -->
            <UiButton
              variant="ghost"
              fullWidth
              :disabled="loadingResend || resendCooldown > 0"
              :class="
                theme === 'dark'
                  ? 'border-white/10 text-stone-300 hover:bg-white/5'
                  : 'border-stone-200 text-stone-600 hover:bg-stone-50'
              "
              @click="handleResend"
            >
              <span v-if="loadingResend">Enviando...</span>
              <span v-else-if="resendCooldown > 0">Reenviar en {{ resendCooldown }}s</span>
              <span v-else>Reenviar correo de verificación</span>
            </UiButton>

            <!-- Cerrar sesión -->
            <button
              class="w-full text-center text-xs transition"
              :class="
                theme === 'dark'
                  ? 'text-stone-500 hover:text-stone-300'
                  : 'text-stone-400 hover:text-stone-600'
              "
              @click="handleLogout"
            >
              Usar otra cuenta — Cerrar sesión
            </button>
          </div>
        </UiCard>

        <!-- Panel informativo -->
        <UiCard :tone="theme" class="p-10">
          <div class="flex items-center gap-3" :class="themeClasses.subtle">
            <span class="h-2 w-2 rounded-full" :class="themeClasses.listDot"></span>
            <p class="text-sm font-semibold">¿Por qué verificamos tu correo?</p>
          </div>
          <h3 class="mt-4 text-2xl font-semibold" :class="themeClasses.heading">
            Tu seguridad es lo primero
          </h3>
          <p class="mt-2 text-sm" :class="themeClasses.body">
            La verificación de correo garantiza que nadie más pueda registrarse con tu dirección y
            que siempre puedas recuperar tu cuenta.
          </p>
          <ul class="mt-6 space-y-4 text-sm" :class="themeClasses.subtle">
            <li class="flex items-start gap-3">
              <component
                :is="CheckCircleIcon"
                class="mt-0.5 shrink-0"
                :class="theme === 'dark' ? 'text-stone-300' : 'text-stone-500'"
              />
              Protege tu cuenta de accesos no autorizados.
            </li>
            <li class="flex items-start gap-3">
              <component
                :is="CheckCircleIcon"
                class="mt-0.5 shrink-0"
                :class="theme === 'dark' ? 'text-stone-300' : 'text-stone-500'"
              />
              Asegura que puedas recuperar tu contraseña en el futuro.
            </li>
            <li class="flex items-start gap-3">
              <component
                :is="CheckCircleIcon"
                class="mt-0.5 shrink-0"
                :class="theme === 'dark' ? 'text-stone-300' : 'text-stone-500'"
              />
              Evita el spam y mantiene la comunidad limpia.
            </li>
          </ul>

          <!-- Nota spam -->
          <div
            class="mt-8 rounded-2xl border p-4 text-sm"
            :class="
              theme === 'dark'
                ? 'border-white/10 bg-white/5 text-stone-200'
                : 'border-stone-200 bg-white text-stone-700'
            "
          >
            <p class="font-medium" :class="theme === 'dark' ? 'text-stone-100' : 'text-stone-800'">
              ¿No ves el correo?
            </p>
            <p class="mt-1" :class="themeClasses.body">
              Revisa tu carpeta de <strong>spam</strong> o <strong>correo no deseado</strong>.
              Asegúrate de que el correo es correcto antes de reenviar.
            </p>
          </div>
        </UiCard>
      </div>
    </section>
  </main>
</template>
