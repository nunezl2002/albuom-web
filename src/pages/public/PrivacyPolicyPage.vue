<template>
  <LandingPage>
    <div class="grid justify-center items-center">
      <div class="px-6 py-4 flex-1 max-w-[800px] w-full">
        <div
          :class="[
            'w-full p-8 rounded-2xl shadow-lg border',
            theme === 'dark'
              ? 'bg-white/5 border-white/10 text-white'
              : 'bg-white border-stone-200 text-stone-800',
          ]"
        >
          <h1 class="text-2xl font-bold mb-6 text-center">Privacy Policy</h1>
          <p class="text-xs text-center opacity-60 mb-6">Last updated: April 6, 2026</p>

          <div class="flex flex-col gap-6 text-sm leading-relaxed opacity-90">
            <!-- Introduction -->
            <section>
              <p>
                Welcome to Albuom. This Privacy Policy explains how Albuom ("we," "us," or "our")
                collects, uses, discloses, and protects your personal information when you use our
                website, iOS app, and Android app (collectively, the "Services"). By accessing or
                using our Services, you agree to the terms of this Privacy Policy.
              </p>
            </section>

            <!-- Information We Collect -->
            <section>
              <h2 class="text-lg font-semibold mb-2">1. Information We Collect</h2>

              <h3 class="font-semibold mt-3 mb-1">1.1 Account Information</h3>
              <p>
                When you create an account, we collect your name, username, email address, and
                password. Your password is securely managed through Firebase Authentication and is
                never stored in plain text.
              </p>

              <h3 class="font-semibold mt-3 mb-1">1.2 Profile Information</h3>
              <p>
                You may optionally provide additional information such as a phone number and profile
                photo. Profile photos are uploaded to our servers and associated with your account.
              </p>

              <h3 class="font-semibold mt-3 mb-1">1.3 Album & Sticker Data</h3>
              <p>
                When you use our Services, we collect data related to your album collections,
                sticker inventory, sticker positions, cloud packages, and awards. This data is
                essential to providing the core functionality of the platform.
              </p>

              <h3 class="font-semibold mt-3 mb-1">1.4 Social Features Data</h3>
              <p>
                If you use social features such as the Friends list, Wall, or Cloud, we collect
                information about your connections and interactions with other users.
              </p>

              <h3 class="font-semibold mt-3 mb-1">1.5 Contact Form Submissions</h3>
              <p>
                When you submit a contact form, we collect your email address, the type of request,
                and the message content to respond to your inquiry.
              </p>

              <h3 class="font-semibold mt-3 mb-1">1.6 Device & Usage Data</h3>
              <p>
                We automatically collect certain technical information, including your device type,
                operating system, browser type, IP address, and general usage patterns. On our
                mobile apps (iOS and Android), we may also collect device identifiers and push
                notification tokens.
              </p>

              <h3 class="font-semibold mt-3 mb-1">1.7 Local Storage</h3>
              <p>
                We store your theme preference (light or dark mode) and authentication session data
                locally on your device using browser local storage or equivalent mobile storage
                mechanisms.
              </p>
            </section>

            <!-- How We Use Your Information -->
            <section>
              <h2 class="text-lg font-semibold mb-2">2. How We Use Your Information</h2>
              <ul class="list-disc pl-5 flex flex-col gap-1">
                <li>To create and manage your account across web, iOS, and Android platforms.</li>
                <li>
                  To provide, maintain, and improve the Services, including album management,
                  sticker collections, cloud packages, and social features.
                </li>
                <li>To authenticate your identity and secure your account.</li>
                <li>To process and respond to your contact form submissions and support requests.</li>
                <li>To send you important notifications about your account or the Services.</li>
                <li>To personalize your experience, including remembering your theme preferences.</li>
                <li>To detect, prevent, and address fraud, abuse, or technical issues.</li>
                <li>To comply with legal obligations.</li>
              </ul>
            </section>

            <!-- How We Share Your Information -->
            <section>
              <h2 class="text-lg font-semibold mb-2">3. How We Share Your Information</h2>
              <p>We do not sell your personal information. We may share your data with:</p>
              <ul class="list-disc pl-5 mt-2 flex flex-col gap-1">
                <li>
                  <strong>Service Providers:</strong> We use Firebase (Google) for authentication
                  and our backend servers for data storage and processing. These providers only
                  access your data as necessary to perform their functions.
                </li>
                <li>
                  <strong>Other Users:</strong> If you use social features (Friends, Wall), certain
                  profile information (such as your username and profile photo) may be visible to
                  other users you interact with.
                </li>
                <li>
                  <strong>Legal Requirements:</strong> We may disclose your information if required
                  by law, regulation, legal process, or governmental request.
                </li>
              </ul>
            </section>

            <!-- Data Security -->
            <section>
              <h2 class="text-lg font-semibold mb-2">4. Data Security</h2>
              <p>
                We take reasonable measures to protect your personal information. All communication
                between your device and our servers is encrypted using HTTPS. Authentication tokens
                are securely managed, and passwords are handled through Firebase Authentication's
                industry-standard security practices. However, no method of transmission over the
                Internet or electronic storage is 100% secure, and we cannot guarantee absolute
                security.
              </p>
            </section>

            <!-- Data Retention -->
            <section>
              <h2 class="text-lg font-semibold mb-2">5. Data Retention</h2>
              <p>
                We retain your personal information for as long as your account is active or as
                needed to provide you the Services. If you delete your account, we will delete or
                anonymize your personal data within a reasonable timeframe, except where we are
                required to retain it for legal or legitimate business purposes.
              </p>
            </section>

            <!-- Your Rights -->
            <section>
              <h2 class="text-lg font-semibold mb-2">6. Your Rights</h2>
              <p>Depending on your location, you may have the right to:</p>
              <ul class="list-disc pl-5 mt-2 flex flex-col gap-1">
                <li>Access the personal information we hold about you.</li>
                <li>Request correction of inaccurate or incomplete data.</li>
                <li>Request deletion of your account and associated data.</li>
                <li>Object to or restrict certain processing of your data.</li>
                <li>Request a portable copy of your data.</li>
              </ul>
              <p class="mt-2">
                You can delete your account at any time through the
                <a href="/delete-account" class="underline hover:opacity-80">Delete Account</a>
                page or by contacting us directly.
              </p>
            </section>

            <!-- Children's Privacy -->
            <section>
              <h2 class="text-lg font-semibold mb-2">7. Children's Privacy</h2>
              <p>
                Our Services are not directed to children under the age of 13. We do not knowingly
                collect personal information from children under 13. If we become aware that we have
                collected personal data from a child under 13, we will take steps to delete that
                information promptly. If you believe a child under 13 has provided us with personal
                information, please contact us.
              </p>
            </section>

            <!-- Third-Party Services -->
            <section>
              <h2 class="text-lg font-semibold mb-2">8. Third-Party Services</h2>
              <p>Our Services integrate with the following third-party services:</p>
              <ul class="list-disc pl-5 mt-2 flex flex-col gap-1">
                <li>
                  <strong>Firebase (Google):</strong> For user authentication, session management,
                  and email verification.
                </li>
                <li>
                  <strong>Apple App Store & Google Play Store:</strong> For distributing our mobile
                  applications. These platforms may collect additional data as described in their
                  respective privacy policies.
                </li>
              </ul>
              <p class="mt-2">
                We encourage you to review the privacy policies of these third-party services.
              </p>
            </section>

            <!-- Mobile Applications -->
            <section>
              <h2 class="text-lg font-semibold mb-2">9. Mobile Applications</h2>
              <p>
                Our iOS and Android applications provide the same core functionality as the web
                platform, including album management, sticker collections, social features, and
                cloud packages. The mobile apps may additionally request permissions such as:
              </p>
              <ul class="list-disc pl-5 mt-2 flex flex-col gap-1">
                <li>
                  <strong>Camera & Photo Library:</strong> To upload profile photos and interact
                  with sticker and album features.
                </li>
                <li>
                  <strong>Push Notifications:</strong> To send you updates about your collections,
                  friend requests, and other activity.
                </li>
                <li>
                  <strong>Internet Access:</strong> Required for all core functionality and
                  synchronization across devices.
                </li>
              </ul>
              <p class="mt-2">
                You can manage these permissions at any time through your device settings.
              </p>
            </section>

            <!-- Changes to This Policy -->
            <section>
              <h2 class="text-lg font-semibold mb-2">10. Changes to This Privacy Policy</h2>
              <p>
                We may update this Privacy Policy from time to time. We will notify you of any
                significant changes by posting the new policy on this page and updating the "Last
                updated" date. Your continued use of the Services after any changes constitutes your
                acceptance of the updated policy.
              </p>
            </section>

            <!-- Contact Us -->
            <section>
              <h2 class="text-lg font-semibold mb-2">11. Contact Us</h2>
              <p>
                If you have any questions or concerns about this Privacy Policy or our data
                practices, please contact us:
              </p>
              <ul class="list-none mt-2 flex flex-col gap-1">
                <li>
                  Email:
                  <a href="mailto:info@albuom.com" class="underline hover:opacity-80">
                    info@albuom.com
                  </a>
                </li>
                <li>Phone: +1 (801) 548-6660</li>
              </ul>
            </section>
          </div>
        </div>
      </div>
    </div>
  </LandingPage>
</template>

<script setup lang="ts">
import { inject, type Ref, ref } from "vue";
import type { ThemeMode } from "@/theme/colors";
import LandingPage from "./LandingPage.vue";

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
</script>
