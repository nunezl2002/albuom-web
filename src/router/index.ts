import { createRouter, createWebHistory, type RouteLocationNormalized } from "vue-router";
import AdminPage from "@/pages/dashboard/AdminPage.vue";
import AlbumEditPage from "@/pages/dashboard/AlbumEditPage.vue";
import AlbumCreatePage from "@/pages/dashboard/AlbumCreatePage.vue";
import AlbumPageStickersPage from "@/pages/dashboard/AlbumPageStickersPage.vue";
import AlbumQuestionsPage from "@/pages/dashboard/AlbumQuestionsPage.vue";
import AlbumQrsPage from "@/pages/dashboard/AlbumQrsPage.vue";
import QrRedeemPage from "@/pages/qr/QrRedeemPage.vue";
import AlbumQuestionEditPage from "@/pages/dashboard/AlbumQuestionEditPage.vue";
import AlbumQuestionCreatePage from "@/pages/dashboard/AlbumQuestionCreatePage.vue";
import WelcomePage from "@/pages/public/WelcomePage.vue";
import EventsPage from "@/pages/dashboard/EventsPage.vue";
import OrdersPage from "@/pages/dashboard/OrdersPage.vue";
import SettingsPage from "@/pages/dashboard/SettingsPage.vue";
import SupportPage from "@/pages/dashboard/SupportPage.vue";
import LoginPage from "@/pages/auth/LoginPage.vue";
import RegisterPage from "@/pages/auth/SignupPage.vue";
import EmailVerificationPage from "@/pages/auth/EmailVerificationPage.vue";
import ForgotPasswordPage from "@/pages/auth/ForgotPasswordPage.vue";
import ContactPage from "@/pages/public/ContactPage.vue";
import DeleteAccountPage from "@/pages/public/DeleteAccountPage.vue";
import PrivacyPolicyPage from "@/pages/public/PrivacyPolicyPage.vue";
import ProfilePage from "@/pages/dashboard/ProfilePage.vue";
import AdminRequestsPage from "@/pages/dashboard/AdminRequestsPage.vue";
import FriendsPage from "@/pages/album/FriendsPage.vue";
import StickersPage from "@/pages/album/StickersPage.vue";
import WallPage from "@/pages/album/WallPage.vue";
import CloudPage from "@/pages/album/CloudPage.vue";
import NotificationsPage from "@/pages/album/NotificationsPage.vue";
import AlbumPage from "@/pages/album/AlbumPage.vue";
import DashboardLayout from "@/pages/dashboard/DashboardLayout.vue";
import { useAuthStore } from "@/stores/auth";
import { useAlbumStore } from "@/stores/album";
import { safeInternalPath } from "@/utils/redirect";

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    // Use saved position when navigating with browser buttons
    if (savedPosition) {
      return savedPosition;
    }
    // If there is a hash, scroll to that element
    if (to.hash) {
      return { el: to.hash, behavior: "smooth" };
    }
    // For navigation on the same route, keep current scroll position
    if (to.path === from.path) {
      return {};
    }
    // Default: keep current scroll position
    return false;
  },
  routes: [
    {
      path: "/",
      name: "landing",
      component: WelcomePage,
      meta: { requiresAuth: false },
    },
    {
      path: "/contact",
      name: "contact",
      component: ContactPage,
      meta: { requiresAuth: false },
    },
    {
      path: "/delete-account",
      name: "delete-account",
      component: DeleteAccountPage,
      meta: { requiresAuth: false },
    },
    {
      path: "/privacy-policy",
      name: "privacy-policy",
      component: PrivacyPolicyPage,
      meta: { requiresAuth: false },
    },
    {
      path: "/login",
      name: "login",
      component: LoginPage,
      meta: { requiresAuth: false },
    },
    {
      path: "/signup",
      name: "signup",
      component: RegisterPage,
      meta: { requiresAuth: false },
    },
    {
      path: "/verify-email",
      name: "verify-email",
      component: EmailVerificationPage,
      meta: { requiresAuth: false },
    },
    {
      path: "/forgot-password",
      name: "forgot-password",
      component: ForgotPasswordPage,
      meta: { requiresAuth: false },
    },
    {
      path: "/",
      component: DashboardLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: "admin",
          name: "admin",
          component: AdminPage,
          meta: { requiresAdmin: true },
        },
        {
          path: "admin/requests",
          name: "admin-requests",
          component: AdminRequestsPage,
          meta: { requiresSuperadmin: true },
        },
        {
          path: "admin/album/new",
          name: "admin-album-new",
          component: AlbumCreatePage,
          meta: { requiresAdmin: true },
        },
        {
          path: "admin/album/:id/edit",
          name: "admin-album-edit",
          component: AlbumEditPage,
          meta: { requiresAdmin: true },
        },
        {
          path: "admin/album/:id/page/:page/stickers",
          name: "admin-page-stickers",
          component: AlbumPageStickersPage,
          meta: { requiresAdmin: true },
        },
        {
          path: "admin/album/:id/questions",
          name: "admin-album-questions",
          component: AlbumQuestionsPage,
          meta: { requiresAdmin: true },
        },
        {
          path: "admin/album/:id/qrs",
          name: "admin-album-qrs",
          component: AlbumQrsPage,
          meta: { requiresAdmin: true },
        },
        {
          path: "admin/album/:id/question/new",
          name: "admin-album-question-new",
          component: AlbumQuestionCreatePage,
          meta: { requiresAdmin: true },
        },
        {
          path: "admin/album/:id/question/:cons/edit",
          name: "admin-album-question-edit",
          component: AlbumQuestionEditPage,
          meta: { requiresAdmin: true },
        },
        {
          path: "events",
          name: "events",
          component: EventsPage,
        },
        {
          path: "orders",
          name: "orders",
          component: OrdersPage,
        },
        {
          path: "settings",
          name: "settings",
          component: SettingsPage,
        },
        {
          path: "support",
          name: "support",
          component: SupportPage,
        },
        {
          path: "profile",
          name: "profile",
          component: ProfilePage,
        },
      ],
    },
    {
      path: "/album/:id",
      name: "album",
      component: AlbumPage,
      meta: { requiresAuth: false, blockedForSuperadmin: true },
    },
    {
      path: "/album/:id/stickers",
      name: "stickers",
      component: StickersPage,
      meta: { requiresAuth: true, blockedForSuperadmin: true },
    },
    {
      path: "/album/:id/wall",
      name: "wall",
      component: WallPage,
      meta: { requiresAuth: true, blockedForSuperadmin: true },
    },
    {
      path: "/album/:id/cloud",
      name: "cloud",
      component: CloudPage,
      meta: { requiresAuth: true, blockedForSuperadmin: true },
    },
    {
      path: "/album/:id/notifications",
      name: "album-notifications",
      component: NotificationsPage,
      meta: { requiresAuth: true, blockedForSuperadmin: true },
    },
    {
      path: "/album/:id/friends",
      name: "album-friends",
      component: FriendsPage,
      meta: { requiresAuth: true, blockedForSuperadmin: true },
    },
    {
      path: "/qr/:token",
      name: "qr-redeem",
      component: QrRedeemPage,
      meta: { requiresAuth: true, blockedForSuperadmin: true },
    },
    {
      path: "/notifications",
      name: "notifications",
      component: NotificationsPage,
      meta: { requiresAuth: true, blockedForSuperadmin: true },
    },
    {
      path: "/friends",
      name: "friends",
      component: FriendsPage,
      meta: { requiresAuth: true, blockedForSuperadmin: true },
    },
  ],
});

// Ensure selectedAlbum is loaded when navigating to album routes directly
function preloadSelectedAlbum(to: RouteLocationNormalized) {
  const albumId = to.params.id as string | undefined;
  if (albumId) {
    const albumStore = useAlbumStore();
    if (!albumStore.selectedAlbum || albumStore.selectedAlbum.alb_cli_code !== albumId) {
      albumStore.fetchAlbumDetail(albumId);
    }
  }
}

// Navigation guard to protect routes
router.beforeEach(async (to, _from, next) => {
  const authStore = useAuthStore();

  // Wait for Firebase to finish verifying the authentication state
  if (!authStore.ready) {
    await new Promise<void>((resolve) => {
      const unwatch = authStore.$subscribe(() => {
        if (authStore.ready) {
          unwatch();
          resolve();
        }
      });
    });
  }

  const isAuthenticated = !!authStore.user;
  const isEmailVerified = authStore.user?.emailVerified ?? false;
  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth);
  const publicOnlyPaths = ["/login", "/signup", "/forgot-password"];

  if ((authStore.sessionInvalidated || authStore.accountDeleted) && requiresAuth) {
    next({ path: "/login" });
    return;
  }

  if (requiresAuth && !isAuthenticated) {
    // Not authenticated: redirect to login, remembering where the user was going
    next({ path: "/login", query: { redirect: to.fullPath } });
  } else if (isAuthenticated && !isEmailVerified && to.path !== "/verify-email") {
    // Authenticated but email not verified: show verification page (keep the redirect target)
    const redirect = safeInternalPath(to.query.redirect) ?? (requiresAuth ? to.fullPath : null);
    next({ path: "/verify-email", query: redirect ? { redirect } : undefined });
  } else if (isAuthenticated && isEmailVerified && to.path === "/verify-email") {
    // Already verified: leave verification page
    next({ path: safeInternalPath(to.query.redirect) ?? "/" });
  } else if (isAuthenticated && isEmailVerified && publicOnlyPaths.includes(to.path)) {
    // Already authenticated and verified: cannot go to login/signup/etc
    next({ path: safeInternalPath(to.query.redirect) ?? "/" });
  } else if (
    isAuthenticated &&
    isEmailVerified &&
    (to.path === "/" || to.matched.some((record) => record.meta.blockedForSuperadmin))
  ) {
    // Superadmins only get the admin dashboard: the backend 403s every player route
    // for them, so keep them out of the player UI entirely (including the landing).
    await authStore.ensureProfileLoaded();
    if (authStore.isSuperadmin) {
      next({ path: "/admin" });
    } else {
      preloadSelectedAlbum(to);
      next();
    }
  } else if (
    isAuthenticated &&
    isEmailVerified &&
    to.matched.some((record) => record.meta.requiresSuperadmin)
  ) {
    // Superadmin-only routes (e.g. the admin-request review queue). Checked separately
    // from requiresAdmin so Album3 (admin but not superadmin) is redirected away too.
    await authStore.ensureProfileLoaded();
    if (!authStore.isSuperadmin) {
      next({ path: authStore.isAdmin ? "/admin" : "/" });
    } else {
      next();
    }
  } else if (
    isAuthenticated &&
    isEmailVerified &&
    to.matched.some((record) => record.meta.requiresAdmin)
  ) {
    // Album-management routes are admin-only. Wait for the API profile (admin flag lives
    // there) before deciding, then redirect non-admins home.
    await authStore.ensureProfileLoaded();
    if (!authStore.isAdmin) {
      next({ path: "/" });
    } else {
      next();
    }
  } else {
    preloadSelectedAlbum(to);
    next();
  }
});

export default router;
