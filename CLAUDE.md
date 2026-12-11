# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Reglas de Idioma

- Siempre comunicarse con el usuario en **español**.
- Todo el texto visible en la aplicación web (labels, botones, placeholders, mensajes, encabezados) debe estar en **inglés**.

## Descripción del Proyecto

Albuom Web es una SPA en Vue 3 para gestionar colecciones de álbumes de fotos con stickers, categorías y funciones sociales (amigos, wall, cloud). Los usuarios crean cuentas, navegan categorías de álbumes, seleccionan álbumes e interactúan con stickers. La app usa Firebase para autenticación y un backend API estilo Laravel (`VITE_API_URL`, por defecto `https://api.coenas.com`) para datos (perfiles, categorías, álbumes).

## Comandos

- `npm run dev` — servidor de desarrollo Vite
- `npm run build` — verificar tipos con vue-tsc y luego build de producción (ejecutar antes de push para detectar errores)
- `npm run typecheck` — solo verificación de tipos con vue-tsc
- `npm run preview` — previsualizar el build de producción
- `npx prettier --write .` — formatear código con Prettier
- `npx prettier --check .` — verificar formato sin modificar archivos

No hay test runner ni linter configurado. Se requiere Node.js 20+.

## Arquitectura

**Stack:** Vue 3, TypeScript, Vite 7, Tailwind CSS v4, Pinia 3 (con `pinia-plugin-persistedstate`), Firebase Auth, Vue Router 4, `vue-advanced-cropper` (recorte de imágenes con relación de aspecto), GSAP (animaciones).

**Alias de rutas:** `@` apunta a `./src` (configurado en `vite.config.ts` y `tsconfig.app.json`). Todos los imports internos usan `@/` en lugar de rutas relativas. Vue está aliasado a `vue/dist/vue.esm-bundler.js` para habilitar compilación de templates en runtime (usado para componentes SVG inline).

### Flujo de la Aplicación

1. `main.ts` crea la app, instala Pinia (con plugin de estado persistente) y Router, inicializa el listener de auth (`authStore.initAuth()`) antes de montar.
2. `App.vue` espera a que `authStore.ready` sea `true` antes de renderizar (`<router-view v-else />`). También provee el ref `theme` vía `provide/inject`.
3. El navigation guard en `router/index.ts` controla: auth requerida -> redirige a `/login`; email no verificado -> redirige a `/verify-email`; ya autenticado -> bloquea acceso a `/login`, `/signup`, `/forgot-password`. También precarga `selectedAlbum` automáticamente cuando se navega a rutas `/album/:id/*` (identifica álbumes por `alb_cli_code`, un código alfanumérico).
4. `src/firebase.ts` inicializa Firebase App y exporta `auth` (Firebase Auth) y `database` (Firebase Realtime Database).

### Sesión Única por Dispositivo

Los usuarios solo pueden estar autenticados en **un dispositivo a la vez**. Si inician sesión en otro dispositivo/navegador, las sesiones anteriores se cierran automáticamente.

- **Implementación:** `src/services/session.ts` usa Firebase Realtime Database para trackear la sesión activa. Cada login escribe un `sessionId` (UUID) en RTDB bajo `/sessions/{uid}`. Todas las sesiones activas escuchan cambios vía `onValue()` — si el `sessionId` remoto no coincide con el local, se fuerza logout.
- **Multi-tab (mismo dispositivo):** El `sessionId` se almacena en `localStorage` (compartido entre tabs), así que múltiples tabs del mismo navegador comparten la misma sesión.
- **Solo `login()` registra** una nueva sesión. `initAuth()` (refresh/nueva tab) solo reanuda el listener sin sobreescribir.
- **`SessionExpiredModal`** en `App.vue` muestra un modal cuando la sesión es invalidada desde otro dispositivo.

### Lógica de Negocio — Dos Interfaces Post-Login

Una vez autenticado, el usuario accede a **dos interfaces independientes**, cada una con su propio layout, sistema de navegación y propósito:

1. **Interfaz Dashboard (Administración)** — Para la **creación, edición y administración** de álbumes. Usa `DashboardLayout` con `AppSidebar` como menú lateral. Rutas hijas de Vue Router: `/admin`, `/admin/album/new`, `/admin/album/:id/edit`, `/admin/album/:id/page/:page/stickers`, `/events`, `/orders`, `/settings`, `/support`, `/profile`. Aquí el usuario gestiona su contenido como creador/administrador (crea álbumes, edita metadatos e imágenes, añade/elimina páginas, gestiona stickers por página).

2. **Interfaz Álbum (Consumo)** — Para el **consumo e interacción** con los álbumes creados. Usa `LandingPage` (`src/pages/public/LandingPage.vue`) como layout wrapper con `VerticalSidebar` y `VerticalMenu` como navegación. Rutas: `/album/:id`, `/album/:id/stickers`, `/album/:id/wall`, `/album/:id/cloud`, `/album/:id/friends`, `/album/:id/notifications`. Aquí el usuario navega categorías, explora álbumes, intercambia stickers e interactúa socialmente.

Ambas interfaces son completamente separadas en navegación y páginas.

### Estructura de Rutas

**Rutas públicas** (sin auth): `/` (WelcomePage), `/contact`, `/delete-account`, `/privacy-policy`, `/login`, `/signup`, `/verify-email`, `/forgot-password`, `/album/:id` (AlbumPage — acceso público al álbum).

**Rutas del Dashboard** (auth requerida, `children` de `DashboardLayout` en Vue Router): `/admin`, `/admin/album/new` (`AlbumCreatePage`), `/admin/album/:id/edit` (`AlbumEditPage`), `/admin/album/:id/page/:page/stickers` (`AlbumPageStickersPage`), `/events`, `/orders`, `/settings`, `/support`, `/profile`.

**Rutas de Álbum** (auth requerida, rutas planas hermanas — NO son `children` de Vue Router): `/album/:id/stickers`, `/album/:id/wall`, `/album/:id/cloud`, `/album/:id/friends`, `/album/:id/notifications`. La URL comparte el prefijo `/album/:id` para mantener el contexto del álbum, pero cada ruta es independiente en el router. **Nota:** `/album/:id` (vista del libro) es pública; las sub-rutas de interacción siguen requiriendo auth.

**Rutas independientes** (auth requerida): `/friends`, `/notifications` — versiones sin contexto de álbum, accesibles cuando no hay álbum seleccionado.

### Menú Vertical (`VerticalMenu`) — 2 Estados

El `VerticalMenu` tiene dos estados determinados por la presencia de `:id` en `route.params`:

- **Sin contexto de álbum** (URL sin `/album/:id`): Muestra Notifications, Profile, Friends, Home. Links globales: `/notifications`, `/profile`, `/friends`, `/`.
- **Con contexto de álbum** (URL con `/album/:id`): Muestra Notifications, Profile, Friends, **Stickers, Wall, Cloud**, Home. Todos los links (excepto Profile) incluyen el prefijo `/album/:id` para preservar el contexto.

**Regla clave:** El contexto de álbum se obtiene SIEMPRE de la URL (`route.params.id`), nunca del store `selectedAlbum`. Esto garantiza que la URL sea la fuente de verdad del estado del menú.

### Gestión de Estado (Pinia Stores)

- **`auth.ts`** — Store principal. Gestiona `User` de Firebase, `UserProfile` de la API, flag `ready`. Las llamadas a la API usan tokens de Firebase (`Bearer` auth) con `fetch()` directo a `VITE_API_URL`.
- **`category.ts`** — Categorías de álbumes desde `/api/category/album` vía `src/api/categories.ts`.
- **`album.ts`** — Store grande con tres áreas:
  - **Consumo de álbumes públicos/autenticados:** `fetchAlbumsByCategory`, `fetchAlbumDetail` (`selectedAlbum`, `albumDetail`).
  - **Gestión de álbumes propios (Dashboard):** `fetchMyAlbums`, `fetchMyAlbumDetail` (`/api/my/albums[/{code}]`), `createMyAlbum`, `updateMyAlbum` (multipart con `name`, `category`, `start_date`, `end_date`, `language`, `password` y archivos `background_image`/`title_image`/`front_page_image`/`back_cover_image`/`private_cover_image`), `deleteMyAlbum`. Páginas: `fetchAlbumPages`, `createAlbumPage`, `updateAlbumPageBackground`, `deleteAlbumPage`. Stickers: `fetchPageStickers`, `createPageSticker`, `updatePageSticker`, `deletePageSticker` (con campos `position`, `title`, `description`, `image`, `silhouette_image`).
  - **Interacción de álbum:** `fetchWallStickers`/`fetchAvailableStickers`/`addWallSticker`/`removeWallSticker`, `fetchCloudPackages`/`shuffleCloudPackages`/`fetchCloudAwards`/`openCloudPackage`, y quiz (`fetchQuestion`/`submitAnswer`/`resetQuiz`).
  - **Estrategia anti-caché:** tras cualquier mutación de imagen el store llama `invalidateAuthImage(url)` (del composable) y añade un `?v=Date.now()` a las URLs devueltas para forzar re-render en Vue y re-fetch desde el servidor. El helper `extractErrorMessage(res, fallback)` normaliza errores Laravel (`{message}` o `{errors:{}}`).
- **`sidebar.ts`** — Estado abierto/cerrado del sidebar. Usa `persist: true`.
- **`friends.ts`** — Gestiona relaciones de amistad: búsqueda de usuarios, envío/cancelación de solicitudes, paginación. Define interfaces `Friendship`, `SearchUser`, `Friend`.
- **`notifications.ts`** — Notificaciones de la app con paginación. Incluye utilidad `timeAgo()` para formateo de timestamps.

### Sistema de Temas

El tema se gestiona vía `provide/inject` de Vue, NO con Pinia. `App.vue` provee un ref reactivo `theme` (persistido en `localStorage` con clave `albuom:theme`).

- `src/theme/colors.ts` — Define `ThemeColors` con strings de clases Tailwind por elemento UI. Exporta `darkTheme`, `lightTheme` y `getThemeColors(mode)`. Colores de marca (`#0d5956`, `#167a76`) centralizados aquí.
- `src/composables/useTheme.ts` — Composable que retorna `theme`, `themeColors` y `toggleTheme()`.
- `src/composables/useAuthImage.ts` — Composable para cargar imágenes autenticadas. Implementa varios patrones de optimización: caché global de blob URLs, semáforo de concurrencia (máx. 6 requests simultáneos), deduplicación de requests en vuelo, y caché de tokens Firebase con TTL de 5 min. Exporta `fetchAuthImageUrl()` (standalone) y `useAuthImage()` (reactivo con `loading`/`error` refs).

### Iconos

- Iconos SVG en componentes: objetos de componente Vue inline con propiedad `template` (requiere el alias `vue` → `vue/dist/vue.esm-bundler.js` para compilación en runtime).
- Iconos de categorías: archivos `.vue` en `src/assets/icon/`, cargados dinámicamente con `import.meta.glob<{ default: any }>("@/assets/icon/*.vue", { eager: true })` en `VerticalSidebar`.

### Imágenes y Recorte (Cropper)

- Toda subida de imagen del Dashboard pasa por `src/components/ui/ImageCropperModal.vue`, que envuelve `vue-advanced-cropper` y devuelve un `File` ya recortado al `aspect-ratio` solicitado.
- Relaciones de aspecto canónicas:
  - **Cover, back cover, background, private cover, fondo de página, sticker, silhouette → 6:7**
  - **Title image → 4:1**
- Flujo típico: `<input type="file">` oculto → al cambiar, se abre el modal con la `File` original → el usuario confirma → el callback recibe un `File` PNG/JPEG recortado que se sube vía el store. `AlbumEditPage.vue` mantiene un solo modal compartido para imágenes de álbum **y** fondos de página (via `CropperContext`).
- Las previews locales se generan con `URL.createObjectURL` y se liberan en `onBeforeUnmount` o al cambiar/limpiar el archivo.

### Lazy loading y caché de imágenes autenticadas

- `AuthImg.vue` carga la imagen sólo cuando entra en viewport (IntersectionObserver con `rootMargin: 200px`). Acepta `fallback` (URL alternativa si falla/aún no carga) y `lazy` (por defecto `true`). Muestra un skeleton con shimmer GSAP mientras carga y hace fade-in al resolverse.
- El composable `useAuthImage` deduplica peticiones (`inflightRequests`), comparte un `blobCache` global (`Map<src, blobUrl>`), limita concurrencia a 6 fetches y cachea el token de Firebase 5 minutos.
- `invalidateAuthImage(url)` libera el blob cacheado y permite re-fetch. **Llamar siempre** después de mutar una imagen en el backend (el store de álbumes ya lo hace). La combinación con cache-busters `?v=Date.now()` garantiza que tanto el composable como el HTTP cache del navegador descarten la versión anterior.

### Álbumes Privados

- Un álbum es privado si tiene `is_private: true` (o `alb_cli_pass` no vacío en el detalle administrativo). En `AlbumList.vue`, al hacer click se abre un modal que pide la contraseña y revalida con `fetchAlbumDetail(code, password)`.
- En `AlbumEditPage.vue` el campo `password` controla la privacidad: vacío = público, con valor = privado. Se sube como otro campo más del `FormData` a `updateMyAlbum`.

### Capa de API

- `src/api/categories.ts` — Obtiene categorías del backend.
- Los stores (`auth`, `friends`, `notifications`, `album`) hacen llamadas directas con `fetch()` a `VITE_API_URL`. No hay un cliente HTTP centralizado — cada store construye sus propias peticiones.
- Todas las llamadas autenticadas usan: `Authorization: Bearer ${token}`.
- **Endpoints duales (público/autenticado):** `fetchAlbumsByCategory` y `fetchAlbumDetail` usan `/api/album` sin auth o `/api/collection` con auth, según haya token. La respuesta pública devuelve `pages`, la autenticada `user_pages`; el helper `getAlbumPages()` maneja ambos.
- **Endpoints de administración (Dashboard):** los álbumes propios viven en `/api/my/albums` y `/api/my/albums/{code}`. Las mutaciones de álbum/página/sticker se realizan vía `POST`/`DELETE` sobre `/api/album/{code}`, `/api/album/{code}/page[/{page}]` y `/api/album/{code}/page/{page}/sticker[/{stickerCode}]`. Todas usan `FormData` (multipart) porque incluyen archivos.
- **Endpoints de interacción:** wall (`/api/user/album/{code}/wall[/add|/remove]`), cloud (`/api/user/album/{code}/cloud/{shuffle|packages|awards|packages/open}`), quiz (`/api/user/album/{code}/question[/answer]`).

### Variables de Entorno

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_DATABASE_URL=
VITE_API_URL=https://api.coenas.com
```

Copiar `.env.example` a `.env` para desarrollo local.

### Notas de Build

- `vite-plugin-static-copy` copia `htaccess.dist` como `.htaccess` al output del build (ruteo SPA en Apache).
- `vite-plugin-vue-inspector` está instalado para inspección de componentes en desarrollo.
- Tailwind CSS v4 se usa vía el plugin `@tailwindcss/vite` (importado en `main.css` con `@import "tailwindcss"`).

## Convenciones de Desarrollo

### Estilos — Tailwind First

- **Usar siempre Tailwind CSS** para estilar componentes. Evitar CSS puro (`<style>`) a menos que sea estrictamente necesario.
- Si se necesita `<style scoped>`, mantenerlo mínimo y documentar por qué no se puede lograr con Tailwind.

### Responsive y Temas — Obligatorio

- **Todo contenido debe ser responsive.** Mobile-first con breakpoints de Tailwind (`sm`, `md`, `lg`, `xl`).
- **Todo contenido debe soportar tema claro y oscuro.** Usar `useTheme()` / `getThemeColors()`. Nunca hardcodear colores que no respeten ambos temas.

### Componentes — Reutilización y Organización

- Crear componentes reutilizables cuando UI se repita. Organizar en `src/components/` por dominio (`ui/`, `album/`, `layout/`).
- Verificar si ya existe un componente reutilizable antes de crear uno nuevo.
- Los componentes UI en `src/components/ui/` aceptan prop `tone` (`"dark"` | `"light"`) para temas.
- `AuthImg.vue` en `src/components/ui/` gestiona imágenes que requieren autenticación (usa `useAuthImage` composable, lazy por defecto, acepta `fallback`).
- `ImageCropperModal.vue` en `src/components/ui/` es el único punto de entrada para recortar imágenes con `aspect-ratio` fijo antes de subirlas.
- `SessionExpiredModal.vue` en `src/components/ui/` muestra el aviso cuando otra sesión invalida la actual.
- `StickerBook.vue` y `StickerCard.vue` en `src/components/album/` renderizan, respectivamente, el libro animado (GSAP) y las tarjetas de sticker con badge/remove opcional.

### Páginas — Organización por Carpeta

- Las páginas se organizan en `src/pages/` por sección: `auth/`, `dashboard/`, `album/`, `public/`.
- Cada página corresponde a una ruta del router.

### Animaciones — GSAP

- **Usar GSAP** para todas las animaciones (no CSS animations ni Tailwind `animate-*`).
- Integrar GSAP con el ciclo de vida de Vue (`onMounted`, `onBeforeUnmount`) para limpiar correctamente.

### Stores — Reutilizables y Desacoplados

- Cada store de Pinia gestiona un dominio específico. Evitar duplicar lógica entre stores.
- Los stores van en `src/stores/` con nombres descriptivos.

## Estilo de Código

- Prettier: comillas dobles, punto y coma, 100 caracteres de ancho, trailing commas (ver `.prettierrc.json`)
- SFC de Vue usan `<script setup lang="ts">` (Composition API)
- TypeScript estricto: `noUnusedLocals`, `noUnusedParameters`, `noUncheckedIndexedAccess`, `noFallthroughCasesInSwitch` están habilitados — el build falla con variables/parámetros sin usar, accesos a índices sin verificar, o switch sin break.
- Color de marca: `#0d5956` / `#167a76` (teal)
- Colores neutros del tema usan la paleta `stone` de Tailwind

## Documentación Relacionada

- `DESIGN_SYSTEM.md` — Guía detallada del sistema de colores, implementación del sidebar responsive, cómo agregar rutas al menú y catálogo de aspect ratios de imágenes.
- `docs/stickers-page.md` — Lógica de negocio del quiz de stickers (estructura de pregunta, opciones, regla de respuesta correcta) y preguntas abiertas pendientes de definir con producto.
