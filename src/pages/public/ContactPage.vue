<template>
    <LandingPage>
        <div class="grid justify-center items-center">
            <div class="px-6 py-4 flex-1 max-w-[600px] grid justify-center w-full">
                <div :class="[
                    'w-full p-8 rounded-2xl shadow-lg border',
                    theme === 'dark' ? 'bg-white/5 border-white/10 text-white' : 'bg-white border-stone-200 text-stone-800'
                ]">
                    <h1 class="text-2xl font-bold mb-2 text-center">Contacts Us</h1>
                    <p class="mb-6 text-center text-sm opacity-80">Do you have any questions or suggestions? Please fill
                        out the form and we will contact you shortly.</p>
                    <form class="flex flex-col gap-4">
                        <UiSelect v-model="form.typeOfRequest" :options="selectOptions" label="Type of Request"
                            :tone="theme" required />
                        <UiInput v-model="form.email" label="Email" type="email" required autocomplete="email"
                            placeholder="tu@correo.com" :tone="theme" />
                        <UiTextarea v-model="form.description" label="Message" placeholder="Escribe tu mensaje..."
                            :tone="theme" required />
                        <UiButton type="submit" variant="primary" fullWidth>
                            <span class="relative" v-if="!loading">Send Message</span>
                            <span class="relative" v-else>Ingresando...</span>
                        </UiButton>
                    </form>
                </div>
            </div>
        </div>
    </LandingPage>
</template>

<script setup lang="ts">
import { inject, type Ref, ref, reactive } from "vue";
import type { ThemeMode } from "@/theme/colors";
import LandingPage from './LandingPage.vue';
import UiInput from "@/components/ui/UiInput.vue";
import UiSelect from "@/components/ui/UiSelect.vue";
import UiButton from "@/components/ui/UiButton.vue";

import UiTextarea from "@/components/ui/UiTextarea.vue";

const theme = inject<Ref<ThemeMode>>('theme', ref<ThemeMode>('light'));
const loading = ref(false);
const form = reactive({
    email: "",
    typeOfRequest: "",
    description: "",
});

const selectOptions = [
    { label: "Suggest a new album", value: "album" },
    { label: "Suggestions", value: "suggestions" },
    { label: "About the Company", value: "company" },
    { label: "Technical problems", value: "technical" },
    { label: "Others", value: "others" },
];
</script>
