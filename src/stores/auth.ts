import { defineStore } from "pinia";
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile as firebaseUpdateProfile,
  type User,
} from "firebase/auth";
import { auth } from "../firebase";
import { authHeaders } from "@/api/authHeaders";
import { ensureDeviceCountryCode } from "@/utils/country";
import {
  registerSession,
  resumeSessionListener,
  clearSession,
  stopListening,
  setOnSessionInvalidated,
} from "@/services/session";

export interface UserProfile {
  pkid: string;
  username: string;
  email: string;
  name: string | null;
  avatar: string | null;
  phone: string | null;
  firebase_uid: string;
  country: string | null;
  // Role/channel resolved by the backend:
  // "Album0" = superadmin (full admin access, blocked from player routes)
  // "Album1" = regular user, logged in from the mobile app
  // "Album2" = regular user, logged in from the web
  // "Album3" = admin / album creator (admin access, not superadmin)
  // null     = regular user, channel not yet resolved by the backend
  applicationname: "Album0" | "Album1" | "Album2" | "Album3" | null;
}

export const useAuthStore = defineStore("auth", {
  state: () => ({
    user: null as User | null,
    profile: null as UserProfile | null,
    ready: false,
    loadingProfile: false,
    sessionInvalidated: false,
    accountDeleted: false,
    _sessionRegistered: false,
  }),
  getters: {
    // Single source of truth for admin gating, read from the API profile.
    // Superadmins inherit full dashboard access, so isAdmin includes them.
    isAdmin: (state): boolean =>
      state.profile?.applicationname === "Album0" || state.profile?.applicationname === "Album3",
    isSuperadmin: (state): boolean => state.profile?.applicationname === "Album0",
  },
  actions: {
    // Resolve the profile before guards/UI decisions depend on it. `ready` only reflects
    // Firebase auth state, not the API profile (which loads async), so admin gating must
    // wait for the profile to be present.
    async ensureProfileLoaded(): Promise<UserProfile | null> {
      if (!this.user) return null;
      if (this.profile) return this.profile;
      if (this.loadingProfile) {
        await new Promise<void>((resolve) => {
          const unsubscribe = this.$subscribe(() => {
            if (!this.loadingProfile) {
              unsubscribe();
              resolve();
            }
          });
        });
      } else {
        await this.fetchProfile();
      }
      return this.profile;
    },
    initAuth() {
      setOnSessionInvalidated(() => this.forceLogout());

      onAuthStateChanged(auth, async (user) => {
        this.user = user;
        this.ready = true;

        if (user) {
          // Skip resumeSessionListener if login() already registered the session
          if (!this._sessionRegistered) {
            resumeSessionListener(user).catch((e) => console.error("[session] resumeSessionListener failed:", e));
          }
          this._sessionRegistered = false;
          await this.fetchProfile();
        } else {
          stopListening();
          this.profile = null;
        }
      });
    },
    setUser(user: User | null) {
      this.user = user;
      this.ready = true;
    },
    async fetchProfile() {
      if (!this.user) return;
      
      try {
        this.loadingProfile = true;
        // Resolve the country (by IP) before the first authenticated request, since the
        // backend provisions the user's country from the X-Country header on that call.
        await ensureDeviceCountryCode();
        const token = await this.user.getIdToken();
        const apiUrl = import.meta.env.VITE_API_URL;
        
        const response = await fetch(`${apiUrl}/api/profile`, {
          method: "GET",
          headers: authHeaders(token, { Accept: "application/json" }),
        });
        
        if (!response.ok) {
          // A request made with a still-valid token of an already-deleted account
          // gets a 403 { error: "account_deleted" } — force logout and notify.
          if (response.status === 403) {
            const body = await response.json().catch(() => null);
            if (body?.error === "account_deleted") {
              await this.handleAccountDeleted();
              return;
            }
          }
          throw new Error("Failed to fetch profile");
        }

        const result = await response.json();
        this.profile = result.data;
      } catch (error) {
        console.error("Error fetching profile:", error);
        this.profile = null;
      } finally {
        this.loadingProfile = false;
      }
    },
    async login(email: string, password: string, remember = true) {
      const persistence = remember ? browserLocalPersistence : browserSessionPersistence;
      await setPersistence(auth, persistence);
      const credentials = await signInWithEmailAndPassword(auth, email, password);
      this.setUser(credentials.user);

      this._sessionRegistered = true;
      registerSession(credentials.user).catch((e) => console.error("[session] registerSession failed:", e));
      this.fetchProfile();

      return credentials.user;
    },
    async register(email: string, password: string, name: string) {
      const credentials = await createUserWithEmailAndPassword(auth, email, password);
      // Guardar el nombre en el perfil de Firebase Auth
      await firebaseUpdateProfile(credentials.user, { displayName: name });
      // Enviar correo de verificación
      await sendEmailVerification(credentials.user);
      this.setUser(credentials.user);
      return credentials.user;
    },
    async resendVerificationEmail() {
      if (!this.user) throw new Error("No hay sesión activa");
      await sendEmailVerification(this.user);
    },
    async reloadUser() {
      if (!this.user) return;
      await this.user.reload();
      // Forzar la actualización del estado en el store
      this.user = auth.currentUser;
    },
    async forgotPassword(email: string) {
      await sendPasswordResetEmail(auth, email);
    },
    async logout() {
      const uid = this.user?.uid;
      stopListening();
      if (uid) {
        clearSession(uid).catch(() => {});
      }
      await signOut(auth);
      this.setUser(null);
      this.profile = null;
    },
    async deleteAccount() {
      if (!this.user) throw new Error("No user logged in");

      const token = await this.user.getIdToken();
      const apiUrl = import.meta.env.VITE_API_URL;

      // The backend deletes the Firebase user and soft-deletes the DB record.
      // The client must NOT call Firebase's deleteUser itself — only this endpoint.
      const response = await fetch(`${apiUrl}/api/profile`, {
        method: "DELETE",
        headers: authHeaders(token, { Accept: "application/json" }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.message || body?.error || "Could not delete account.");
      }

      // Success: the Firebase token is now invalid. Clear the local session.
      await this.logout();
    },
    async handleAccountDeleted() {
      const uid = this.user?.uid;
      stopListening();
      if (uid) {
        clearSession(uid).catch(() => {});
      }
      await signOut(auth);
      this.user = null;
      this.profile = null;
      this.accountDeleted = true;
    },
    async forceLogout() {
      stopListening();
      await signOut(auth);
      this.user = null;
      this.profile = null;
      this.sessionInvalidated = true;
    },
    async updateProfile(data: { name: string; username: string; email: string; phone: string }) {
      if (!this.user) throw new Error("No user logged in");
      
      try {
        const token = await this.user.getIdToken();
        const apiUrl = import.meta.env.VITE_API_URL;
        
        const response = await fetch(`${apiUrl}/api/profile`, {
          method: "PUT",
          headers: authHeaders(token, { "Content-Type": "application/json" }),
          body: JSON.stringify(data),
        });
        
        if (!response.ok) {
          throw new Error("Failed to update profile");
        }
        
        // Actualizar el perfil local
        await this.fetchProfile();
      } catch (error) {
        console.error("Error updating profile:", error);
        throw error;
      }
    },
    async updateProfilePhoto(file: File) {
      if (!this.user) throw new Error("No user logged in");
      
      try {
        const token = await this.user.getIdToken();
        const apiUrl = import.meta.env.VITE_API_URL;
        
        const formData = new FormData();
        formData.append("photo", file);
        
        const response = await fetch(`${apiUrl}/api/profile/photo`, {
          method: "POST",
          headers: authHeaders(token, { Accept: "application/json" }),
          body: formData,
        });
        
        if (!response.ok) {
          throw new Error("Failed to upload photo");
        }
        
        // Actualizar el perfil local
        await this.fetchProfile();
      } catch (error) {
        console.error("Error uploading photo:", error);
        throw error;
      }
    },
  },
});
