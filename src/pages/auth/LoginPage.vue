<script setup lang="ts">
import { computed, inject, reactive, type Ref, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import UiBadge from "@/components/ui/UiBadge.vue";
import UiButton from "@/components/ui/UiButton.vue";
import UiCard from "@/components/ui/UiCard.vue";
import UiCheckbox from "@/components/ui/UiCheckbox.vue";
import UiInput from "@/components/ui/UiInput.vue";
import { useAuthStore } from "@/stores/auth";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import { safeInternalPath } from "@/utils/redirect";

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
const form = reactive({
  email: "",
  password: "",
  remember: true,
});

const authStore = useAuthStore();
const router = useRouter();
const route = useRoute();
const loading = ref(false);
const errorMessage = ref<string | null>(null);

const redirectTarget = computed(() => safeInternalPath(route.query.redirect));

const handleSubmit = async () => {
  loading.value = true;
  errorMessage.value = null;
  try {
    await authStore.login(form.email, form.password, form.remember);
    router.push(redirectTarget.value ?? "/");
  } catch (error) {
    const message = error instanceof Error ? error.message : "No pudimos iniciar sesion";
    errorMessage.value = message;
  } finally {
    loading.value = false;
  }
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
        <UiCard :tone="theme" class="p-10">
          <div class="flex items-start justify-between gap-4">
            <div>
              <p
                class="text-sm font-medium uppercase tracking-[0.25em]"
                :class="themeClasses.subtle"
              >
                Seguridad
              </p>
              <h2 class="mt-2 text-3xl font-semibold" :class="themeClasses.heading">
                Accede a tu cuenta
              </h2>
              <p class="mt-2 text-sm" :class="themeClasses.body">
                Entra a Albuom para crear y publicar albumes privados, lanzar dinamicas y guardar
                tus recuerdos con quienes elijas.
              </p>
            </div>
          </div>

          <form class="mt-8 space-y-5" @submit.prevent="handleSubmit">
            <p
              v-if="errorMessage"
              class="rounded-md border border-red-300/60 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {{ errorMessage }}
            </p>
            <UiInput
              v-model="form.email"
              label="Correo electronico"
              type="email"
              required
              autocomplete="email"
              placeholder="tu@correo.com"
              :tone="theme"
            />
            <div class="space-y-2">
              <div class="flex items-center justify-between text-sm" :class="themeClasses.subtle">
                <label for="password">Contrasena</label>
                <router-link
                  to="/forgot-password"
                  class="transition"
                  :class="
                    theme === 'dark'
                      ? 'text-stone-200 hover:text-white'
                      : 'text-stone-700 hover:text-stone-900'
                  "
                >
                  Olvidaste tu clave?
                </router-link>
              </div>
              <UiInput
                id="password"
                v-model="form.password"
                type="password"
                required
                autocomplete="current-password"
                placeholder="••••••••"
                :tone="theme"
              />
            </div>

            <div class="flex items-center justify-between text-sm" :class="themeClasses.subtle">
              <UiCheckbox v-model="form.remember" label="Recordarme" :tone="theme" />
              <UiBadge tone="muted" :theme="theme">Protegido</UiBadge>
            </div>

            <UiButton type="submit" variant="primary" fullWidth>
              <span class="relative" v-if="!loading">Entrar</span>
              <span class="relative" v-else>Ingresando...</span>
            </UiButton>

            <p class="text-center text-sm" :class="themeClasses.subtle">
              ¿No tienes cuenta?
              <router-link
                :to="{
                  path: '/signup',
                  query: redirectTarget ? { redirect: redirectTarget } : undefined,
                }"
                class="font-medium transition"
                :class="
                  theme === 'dark'
                    ? 'text-stone-200 hover:text-white'
                    : 'text-stone-700 hover:text-stone-900'
                "
              >
                Regístrate
              </router-link>
            </p>
          </form>
        </UiCard>

        <UiCard :tone="theme" class="p-10">
          <div class="flex items-center gap-3" :class="themeClasses.subtle">
            <span class="h-2 w-2 rounded-full" :class="themeClasses.listDot"></span>
            <p class="text-sm font-semibold">Albuom para tus recuerdos</p>
          </div>
          <h3 class="mt-4 text-2xl font-semibold" :class="themeClasses.heading">
            Crea y publica albumes privados
          </h3>
          <p class="mt-2 text-sm" :class="themeClasses.body">
            Administra tus fotos, define quien puede verlas y arma dinamicas para que tu comunidad
            gane stickers y participe en tus recuerdos.
          </p>
          <ul class="mt-6 space-y-4 text-sm" :class="themeClasses.subtle">
            <li class="flex items-start gap-3">
              <span class="mt-1 h-2.5 w-2.5 rounded-full" :class="themeClasses.listDot"></span>
              Albumes privados y enlaces protegidos solo para tus invitados.
            </li>
            <li class="flex items-start gap-3">
              <span class="mt-1 h-2.5 w-2.5 rounded-full" :class="themeClasses.listDot"></span>
              Dinamicas para ganar stickers y mantener a tu gente activa.
            </li>
            <li class="flex items-start gap-3">
              <span class="mt-1 h-2.5 w-2.5 rounded-full" :class="themeClasses.listDot"></span>
              Recuerdos organizados con roles y permisos para tu equipo.
            </li>
          </ul>
          <div
            class="mt-8 rounded-2xl border p-4 text-sm"
            :class="
              theme === 'dark'
                ? 'border-white/10 bg-white/5 text-stone-200'
                : 'border-stone-200 bg-white text-stone-700'
            "
          >
            Albumes cifrados y compartibles, listos para publicar tus recuerdos como quieras.
          </div>
        </UiCard>
      </div>
    </section>
  </main>
</template>
