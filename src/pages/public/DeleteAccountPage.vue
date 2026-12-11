<template>
    <LandingPage>
        <div class="grid justify-center items-center">
            <div class="px-6 py-8 flex-1 max-w-[700px] grid justify-center w-full">
                <div :class="[
                    'w-full p-8 rounded-2xl shadow-lg border',
                    theme === 'dark' ? 'bg-white/5 border-white/10 text-white' : 'bg-white border-stone-200 text-stone-800'
                ]">
                    <h1 class="text-2xl font-bold mb-2 text-center">Delete Your Albuom Account</h1>
                    <p class="mb-8 text-center text-sm opacity-80">
                        We're sorry to see you go. Below you'll find the steps to request deletion of your account
                        and associated data.
                    </p>

                    <!-- Steps -->
                    <div class="mb-8">
                        <h2 class="text-lg font-semibold mb-4">How to Delete Your Account</h2>
                        <ol :class="[
                            'list-decimal list-inside space-y-3 text-sm leading-relaxed',
                            theme === 'dark' ? 'text-stone-300' : 'text-stone-600'
                        ]">
                            <li>
                                <strong>Log in</strong> to your Albuom account at
                                <a href="https://albuom.com/login" :class="linkClasses">albuom.com/login</a>.
                            </li>
                            <li>
                                Navigate to <strong>Settings</strong> from the sidebar menu.
                            </li>
                            <li>
                                Scroll down to the <strong>"Delete Account"</strong> section.
                            </li>
                            <li>
                                Click <strong>"Delete My Account"</strong> and confirm the action.
                            </li>
                            <li>
                                Your account and data will be scheduled for permanent deletion.
                            </li>
                        </ol>
                    </div>

                    <!-- Alternative method -->
                    <div class="mb-8">
                        <h2 class="text-lg font-semibold mb-3">Alternative: Request via Email</h2>
                        <p :class="['text-sm leading-relaxed', theme === 'dark' ? 'text-stone-300' : 'text-stone-600']">
                            If you are unable to access your account, you can request account deletion by sending an
                            email to
                            <a href="mailto:support@albuom.com" :class="linkClasses">support@albuom.com</a>
                            from the email address associated with your Albuom account. Please include
                            <strong>"Account Deletion Request"</strong> as the subject line. We will process your
                            request within 30 days.
                        </p>
                    </div>

                    <!-- Data deleted -->
                    <div class="mb-8">
                        <h2 class="text-lg font-semibold mb-3">Data That Will Be Deleted</h2>
                        <ul :class="[
                            'list-disc list-inside space-y-1 text-sm',
                            theme === 'dark' ? 'text-stone-300' : 'text-stone-600'
                        ]">
                            <li>Your profile information (name, email, profile photo)</li>
                            <li>Your sticker collections and album data</li>
                            <li>Your friends list and social interactions</li>
                            <li>Wall posts and cloud uploads</li>
                            <li>Authentication credentials</li>
                        </ul>
                    </div>

                    <!-- Data retained -->
                    <div class="mb-8">
                        <h2 class="text-lg font-semibold mb-3">Data That May Be Retained</h2>
                        <ul :class="[
                            'list-disc list-inside space-y-1 text-sm',
                            theme === 'dark' ? 'text-stone-300' : 'text-stone-600'
                        ]">
                            <li>
                                <strong>Anonymized analytics data</strong> — Aggregated, non-identifiable usage
                                data may be retained for service improvement.
                            </li>
                        </ul>
                    </div>

                    <!-- Retention period -->
                    <div :class="[
                        'p-4 rounded-xl text-sm',
                        theme === 'dark' ? 'bg-white/5' : 'bg-stone-50'
                    ]">
                        <h2 class="font-semibold mb-2">Retention Period</h2>
                        <p :class="theme === 'dark' ? 'text-stone-300' : 'text-stone-600'">
                            Once your deletion request is confirmed, your personal data will be permanently removed
                            from our servers within <strong>30 days</strong>. During this period, you can contact us
                            to cancel the deletion request and restore your account.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    </LandingPage>
</template>

<script setup lang="ts">
import { inject, type Ref, ref, computed } from "vue";
import type { ThemeMode } from "@/theme/colors";
import LandingPage from "./LandingPage.vue";

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));

const linkClasses = computed(() =>
    theme.value === "dark"
        ? "text-teal-400 hover:text-teal-300 underline"
        : "text-teal-700 hover:text-teal-600 underline",
);
</script>
