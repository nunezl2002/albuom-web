<script setup lang="ts">
import { computed, inject, reactive, type Ref, ref } from "vue";
import { useRouter } from "vue-router";
import UiButton from "@/components/ui/UiButton.vue";
import UiCard from "@/components/ui/UiCard.vue";
import UiInput from "@/components/ui/UiInput.vue";
import { useAuthStore } from "@/stores/auth";
import { getThemeColors, type ThemeMode } from "@/theme/colors";

const MailIcon = {
  template: `
    <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <rect width="20" height="16" x="2" y="4" rx="2"/>
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
    </svg>
  `,
};

const ArrowLeftIcon = {
  template: `
    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="m12 19-7-7 7-7"/>
      <path d="M19 12H5"/>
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

const form = reactive({ email: "" });
const loading = ref(false);
const errorMessage = ref<string | null>(null);
const emailSent = ref(false);

const handleSubmit = async () => {
  loading.value = true;
  errorMessage.value = null;
  try {
    await authStore.forgotPassword(form.email.trim());
    emailSent.value = true;
  } catch (error: unknown) {
    const firebaseErrors: Record<string, string> = {
      "auth/user-not-found": "No existe una cuenta con ese correo electrónico.",
      "auth/invalid-email": "El formato del correo no es válido.",
      "auth/too-many-requests": "Demasiados intentos. Espera unos minutos e intenta de nuevo.",
      "auth/network-request-failed": "Error de red. Verifica tu conexión.",
    };
    const code = (error as { code?: string }).code ?? "";
    errorMessage.value =
      firebaseErrors[code] ?? "No pudimos enviar el correo. Intenta de nuevo.";
  } finally {
    loading.value = false;
  }
};

const handleResend = async () => {
  emailSent.value = false;
  errorMessage.value = null;
};

const toggleTheme = () => {
  if (theme) theme.value = theme.value === "dark" ? "light" : "dark";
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

    <section class="relative mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-14">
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

      <div class="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <!-- Formulario / Confirmación -->
        <UiCard :tone="theme" class="p-10">

          <!-- Estado: correo enviado -->
          <template v-if="emailSent">
            <div
              class="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl"
              :class="theme === 'dark' ? 'bg-white/8 text-stone-200' : 'bg-stone-100 text-stone-600'"
            >
              <component :is="MailIcon" />
            </div>

            <p class="text-sm font-medium uppercase tracking-[0.25em]" :class="themeClasses.subtle">
              Correo enviado
            </p>
            <h2 class="mt-2 text-3xl font-semibold" :class="themeClasses.heading">
              Revisa tu bandeja
            </h2>
            <p class="mt-3 text-sm" :class="themeClasses.body">
              Enviamos un enlace para restablecer tu contraseña a
              <span
                class="font-semibold"
                :class="theme === 'dark' ? 'text-stone-100' : 'text-stone-800'"
              >{{ form.email }}</span>.
              El enlace expira en 1 hora.
            </p>

            <ol class="mt-6 space-y-3 text-sm" :class="themeClasses.subtle">
              <li class="flex items-start gap-3">
                <span
                  class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  :class="theme === 'dark' ? 'bg-white/10 text-stone-200' : 'bg-stone-200 text-stone-600'"
                >1</span>
                Abre el correo de Albuom en tu bandeja de entrada.
              </li>
              <li class="flex items-start gap-3">
                <span
                  class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  :class="theme === 'dark' ? 'bg-white/10 text-stone-200' : 'bg-stone-200 text-stone-600'"
                >2</span>
                Haz clic en <strong>"Restablecer contraseña"</strong>.
              </li>
              <li class="flex items-start gap-3">
                <span
                  class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  :class="theme === 'dark' ? 'bg-white/10 text-stone-200' : 'bg-stone-200 text-stone-600'"
                >3</span>
                Elige tu nueva contraseña e inicia sesión.
              </li>
            </ol>

            <div class="mt-8 space-y-3">
              <UiButton variant="primary" fullWidth @click="router.push('/login')">
                Volver a iniciar sesión
              </UiButton>
              <button
                class="w-full text-center text-xs transition"
                :class="theme === 'dark' ? 'text-stone-500 hover:text-stone-300' : 'text-stone-400 hover:text-stone-600'"
                @click="handleResend"
              >
                ¿No llegó el correo? Intentar con otro correo
              </button>
            </div>
          </template>

          <!-- Estado: formulario -->
          <template v-else>
            <p class="text-sm font-medium uppercase tracking-[0.25em]" :class="themeClasses.subtle">
              Recuperar acceso
            </p>
            <h2 class="mt-2 text-3xl font-semibold" :class="themeClasses.heading">
              ¿Olvidaste tu contraseña?
            </h2>
            <p class="mt-2 text-sm" :class="themeClasses.body">
              Ingresa tu correo y te enviaremos un enlace para que puedas crear una nueva contraseña.
            </p>

            <form class="mt-8 space-y-5" @submit.prevent="handleSubmit">
              <p
                v-if="errorMessage"
                class="rounded-md border border-red-300/60 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {{ errorMessage }}
              </p>

              <UiInput
                v-model="form.email"
                label="Correo electrónico"
                type="email"
                required
                autocomplete="email"
                placeholder="tu@correo.com"
                :tone="theme"
              />

              <div class="space-y-3 pt-1">
                <UiButton
                  type="submit"
                  variant="primary"
                  fullWidth
                  :disabled="loading || !form.email.trim()"
                >
                  <span v-if="!loading">Enviar enlace de recuperación</span>
                  <span v-else>Enviando...</span>
                </UiButton>

                <router-link
                  to="/login"
                  class="flex items-center justify-center gap-2 text-sm transition"
                  :class="theme === 'dark' ? 'text-stone-400 hover:text-stone-200' : 'text-stone-500 hover:text-stone-700'"
                >
                  <component :is="ArrowLeftIcon" />
                  Volver a iniciar sesión
                </router-link>
              </div>
            </form>
          </template>
        </UiCard>

        <!-- Panel informativo -->
        <UiCard :tone="theme" class="p-10">
          <div class="flex items-center gap-3" :class="themeClasses.subtle">
            <span class="h-2 w-2 rounded-full" :class="themeClasses.listDot"></span>
            <p class="text-sm font-semibold">Recuperación segura</p>
          </div>
          <h3 class="mt-4 text-2xl font-semibold" :class="themeClasses.heading">
            Recupera el acceso a tu cuenta
          </h3>
          <p class="mt-2 text-sm" :class="themeClasses.body">
            El enlace de recuperación es de un solo uso y expira en 1 hora para proteger tu cuenta.
          </p>
          <ul class="mt-6 space-y-4 text-sm" :class="themeClasses.subtle">
            <li class="flex items-start gap-3">
              <span class="mt-1 h-2.5 w-2.5 rounded-full" :class="themeClasses.listDot"></span>
              El enlace solo funciona una vez y caduca a la hora.
            </li>
            <li class="flex items-start gap-3">
              <span class="mt-1 h-2.5 w-2.5 rounded-full" :class="themeClasses.listDot"></span>
              Si no ves el correo, revisa tu carpeta de <strong>spam</strong>.
            </li>
            <li class="flex items-start gap-3">
              <span class="mt-1 h-2.5 w-2.5 rounded-full" :class="themeClasses.listDot"></span>
              Asegúrate de usar el correo con el que creaste tu cuenta.
            </li>
          </ul>

          <div
            class="mt-8 rounded-2xl border p-4 text-sm"
            :class="theme === 'dark' ? 'border-white/10 bg-white/5 text-stone-200' : 'border-stone-200 bg-white text-stone-700'"
          >
            <p class="font-medium" :class="theme === 'dark' ? 'text-stone-100' : 'text-stone-800'">
              ¿No tienes cuenta?
            </p>
            <p class="mt-1" :class="themeClasses.body">
              <router-link
                to="/signup"
                class="font-medium underline-offset-2 transition hover:underline"
                :class="theme === 'dark' ? 'text-stone-200 hover:text-white' : 'text-stone-700 hover:text-stone-900'"
              >Regístrate gratis</router-link>
              y empieza a crear tus álbumes privados.
            </p>
          </div>
        </UiCard>
      </div>
    </section>
  </main>
</template>
