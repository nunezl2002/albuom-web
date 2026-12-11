import { createApp } from "vue";
import { createPinia } from "pinia";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";
import App from "./App.vue";
import "./assets/main.css";
import { useAuthStore } from "./stores/auth";
import { ensureDeviceCountryCode } from "./utils/country";
import router from "./router";

const app = createApp(App);
const pinia = createPinia();
pinia.use(piniaPluginPersistedstate);
app.use(pinia);
app.use(router);

// Kick off country detection (by IP) early so the X-Country header is ready ASAP.
ensureDeviceCountryCode();

// Initialize auth listener before mounting the app
const authStore = useAuthStore(pinia);
authStore.initAuth();

app.mount("#app");
