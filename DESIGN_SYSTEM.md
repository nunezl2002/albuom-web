# Sistema de Colores y Temas - Albuom

## Colores Centralizados

Los colores del proyecto están centralizados en el archivo [`src/theme/colors.ts`](src/theme/colors.ts). Este archivo contiene las definiciones para los temas oscuro y claro.

### Modificar Colores

Para cambiar los colores de toda la aplicación, edita el archivo `src/theme/colors.ts`:

```typescript
// Ejemplo: cambiar los colores del sidebar en modo oscuro
export const darkTheme: ThemeColors = {
  // ... otros colores
  sidebar: "bg-stone-950 border-white/10", // Cambiar aquí
  menuItemActive: "bg-white/10", // Color del item activo
  // ... más colores
};
```

### Usar Colores en Componentes

Hay dos formas de usar el sistema de colores:

#### 1. Usando el Composable (Recomendado)

```vue
<script setup lang="ts">
import { useTheme } from "@/composables/useTheme";

const { themeColors, toggleTheme } = useTheme();
</script>

<template>
  <div :class="themeColors.main">
    <h1 :class="themeColors.heading">Título</h1>
  </div>
</template>
```

#### 2. Usando inject directamente

```vue
<script setup lang="ts">
import { computed, inject } from "vue";
import { getThemeColors, type ThemeMode } from "@/theme/colors";

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "dark"));
</script>
```

## Estructura del Menú Lateral

El menú lateral está implementado en [`src/components/layout/AppSidebar.vue`](src/components/layout/AppSidebar.vue).

### Diseño Responsive

El sidebar es completamente responsive:

#### Desktop (≥1024px)

- El sidebar está **siempre visible** a la izquierda
- Ocupa 256px (w-64) de ancho
- Permanece fijo mientras el contenido se desplaza

#### Móvil (<1024px)

- El sidebar está **oculto por defecto**
- Se muestra al hacer clic en el botón de menú (☰) en el header
- Aparece como un overlay sobre el contenido
- Incluye un **backdrop oscuro** semi-transparente
- Se cierra al:
  - Hacer clic en el backdrop
  - Hacer clic en el botón de cerrar (×)
  - Navegar a una nueva página
- Usa transiciones suaves para abrir/cerrar

#### Implementación Técnica

El sidebar utiliza:

- **Estado centralizado en Pinia**: Store `useSidebarStore` en [`src/stores/sidebar.ts`](src/stores/sidebar.ts)
- **Acciones disponibles**:
  - `sidebarStore.open()` - Abre el sidebar
  - `sidebarStore.close()` - Cierra el sidebar
  - `sidebarStore.toggle()` - Alterna entre abierto/cerrado
  - `sidebarStore.isOpen` - Estado actual (booleano)
- **Clases de Tailwind**:
  - `fixed` + `translate-x-*` para el overlay en móvil
  - `lg:static` para hacerlo estático en desktop
  - `transition-transform` para animaciones suaves
- **Z-index**: `z-50` para el sidebar, `z-40` para el backdrop

### Usar el Sidebar Store

Para acceder al estado del sidebar desde cualquier componente:

```vue
<script setup lang="ts">
import { useSidebarStore } from "@/stores/sidebar";

const sidebarStore = useSidebarStore();

// Abrir el sidebar
const handleOpen = () => sidebarStore.open();

// Cerrar el sidebar
const handleClose = () => sidebarStore.close();

// Alternar estado
const handleToggle = () => sidebarStore.toggle();

// Verificar si está abierto
const isOpen = computed(() => sidebarStore.isOpen);
</script>
```

### Agregar Nuevas Rutas

Para agregar nuevas rutas al menú:

1. **Crear la página** en la carpeta que corresponda dentro de `src/pages/`:
   - `src/pages/auth/` — flujos de autenticación
   - `src/pages/dashboard/` — administración/gestión
   - `src/pages/album/` — consumo de un álbum
   - `src/pages/public/` — páginas públicas (landing, contact, etc.)
2. **Agregar la ruta** en `src/router/index.ts`. Las rutas del dashboard van como `children` de `DashboardLayout`; las rutas de consumo de álbum son **planas** y comparten el prefijo `/album/:id` para preservar el contexto.

```typescript
{
  path: "/nueva-ruta",
  name: "nueva-ruta",
  component: NuevaPage,
  meta: { requiresAuth: true },
}
```

3. **Agregar al menú** correspondiente:
   - Dashboard → `src/components/layout/AppSidebar.vue`
   - Consumo de álbum → `src/components/layout/VerticalMenu.vue` (recordar usar `route.params.id` como fuente de verdad del contexto de álbum)

```typescript
const mainMenu: MenuItem[] = [
  // ... rutas existentes
  { name: "Nueva Ruta", path: "/nueva-ruta", icon: NuevoIcon },
];
```

## Sistema de Autenticación

El menú lateral solo se muestra cuando el usuario ha iniciado sesión. Esto se controla en [`src/App.vue`](src/App.vue):

```vue
<DashboardLayout v-else-if="isAuthenticated" />
<LoginPage v-else />
```

## Rutas Protegidas

Todas las rutas del dashboard requieren autenticación. Esto está configurado en el router con el meta field `requiresAuth: true` y un navigation guard.

## Páginas Disponibles

### Dashboard (administración)

- **Admin** (`/admin`) — listado de "My albums" con paginación, accesos a crear/editar/eliminar
- **Album create** (`/admin/album/new`) — formulario inicial (nombre, categoría, fechas, idioma)
- **Album edit** (`/admin/album/:id/edit`) — metadatos + privacidad + imágenes (front/back/background/title/private cover) + gestión de páginas (añadir, eliminar, cambiar fondo recortado a 6:7)
- **Page stickers** (`/admin/album/:id/page/:page/stickers`) — CRUD de stickers de una página (posición, título, descripción, imagen y silhouette, recortadas a 6:7)
- **Events** (`/events`) — Gestión de eventos
- **Orders** (`/orders`) — Pedidos y transacciones
- **Settings** (`/settings`) — Configuración
- **Support** (`/support`) — Soporte
- **Profile** (`/profile`) — Perfil del usuario

### Consumo de álbum

- **Album** (`/album/:id`) — vista del libro (pública, puede pedir contraseña)
- **Stickers** (`/album/:id/stickers`) — quiz para ganar stickers
- **Wall** (`/album/:id/wall`) — pared de stickers colocados / disponibles
- **Cloud** (`/album/:id/cloud`) — sobres + premios
- **Friends / Notifications** — versiones con y sin contexto de álbum

## Aspect Ratios Estándar

Los recortes de imagen en el Dashboard se hacen con `ImageCropperModal` (`vue-advanced-cropper`). Valores canónicos:

| Asset                                                                               | Aspect Ratio |
| ----------------------------------------------------------------------------------- | ------------ |
| Front / back cover, background, private cover, page background, sticker, silhouette | **6:7**      |
| Title image                                                                         | **4:1**      |

## Desarrollo

```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev

# Compilar para producción
npm run build
```
