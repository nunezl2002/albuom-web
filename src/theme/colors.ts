/**
 * Configuración centralizada de colores del tema
 * Modificar aquí para cambiar los colores en toda la aplicación
 */

export interface ThemeColors {
  // Fondo principal
  main: string;
  // Fondo de tarjetas y elementos
  card: string;
  // Texto de acentos
  accent: string;
  // Fondo radial decorativo
  backdrop: string;
  // Badges y elementos secundarios
  badge: string;
  // Encabezados
  heading: string;
  // Texto del cuerpo
  body: string;
  // Texto sutil
  subtle: string;
  // Divisores
  divider: string;
  // Iconos con acento
  accentIcon: string;
  // Puntos de lista
  listDot: string;
  // Sidebar
  sidebar: string;
  sidebarBorder: string;
  // Items del menú
  menuItem: string;
  menuItemHover: string;
  menuItemActive: string;
  menuItemText: string;
  menuItemTextHover: string;
  menuItemTextActive: string;
  // Usuario en el footer
  userSection: string;
  userSectionBorder: string;
  userSectionHover: string;
  // Footer
  footer: string;
  footerText: string;
  footerCopyright: string;
  footerLinkHover: string;
  // Vertical Sidebar (consumo)
  verticalSidebar: string;
  verticalSidebarText: string;
  verticalSidebarHover: string;
  verticalSidebarAccent: string;
  // Vertical Menu (categorías)
  verticalMenuBg: string;
  verticalMenuText: string;
  verticalMenuActive: string;
  verticalMenuActiveText: string;
  verticalMenuHover: string;
  // Album cards
  albumCard: string;
  albumCardBorder: string;
  albumCardHoverRing: string;
  albumCardLabel: string;
  albumCardLabelBorder: string;
  albumCardBadge: string;
}

export const darkTheme: ThemeColors = {
  // Fondos principales
  main: "bg-gradient-to-b from-stone-950 via-stone-950 to-stone-900 text-stone-100",
  card: "border-white/10 bg-[#202020] text-stone-100",
  accent: "text-stone-200",
  backdrop: "bg-[radial-gradient(120%_60%_at_50%_-20%,hsla(0, 0%, 100%, 0.05),transparent)]",
  badge: "bg-white/5 text-stone-200/80",
  heading: "text-stone-50",
  body: "text-stone-300",
  subtle: "text-stone-200",
  divider: "bg-white/10",
  accentIcon: "bg-white/10 text-stone-100",
  listDot: "bg-white/60",
  
  // Sidebar
  sidebar: "bg-stone-950 border-white/10",
  sidebarBorder: "border-white/10",
  
  // Items del menú
  menuItem: "bg-transparent",
  menuItemHover: "bg-white/5",
  menuItemActive: "bg-white/10",
  menuItemText: "text-stone-400",
  menuItemTextHover: "text-stone-200",
  menuItemTextActive: "text-white",
  
  // Usuario en el footer
  userSection: "bg-transparent",
  userSectionBorder: "border-white/10",
  userSectionHover: "bg-white/5",
  // Footer
  footer: "bg-[#0d5956]",
  footerText: "text-white",
  footerCopyright: "text-stone-400",
  footerLinkHover: "text-emerald-400",
  // Vertical Sidebar (consumo)
  verticalSidebar: "bg-[#0d5956]",
  verticalSidebarText: "text-white",
  verticalSidebarHover: "hover:bg-[#167a76]",
  verticalSidebarAccent: "text-yellow-300",
  // Vertical Menu (categorías)
  verticalMenuBg: "bg-stone-800",
  verticalMenuText: "text-teal-300",
  verticalMenuActive: "bg-[#167a76]",
  verticalMenuActiveText: "text-white",
  verticalMenuHover: "hover:bg-[#167a76] hover:text-white",
  // Album cards
  albumCard: "bg-[#0d5956]",
  albumCardBorder: "border-transparent",
  albumCardHoverRing: "hover:ring-2 hover:ring-teal-300/50",
  albumCardLabel: "text-white",
  albumCardLabelBorder: "border-teal-300/40",
  albumCardBadge: "bg-[#11807a] text-white",
};

export const lightTheme: ThemeColors = {
  // Fondos principales
  main: "bg-gradient-to-b from-stone-50 via-white to-stone-100 text-stone-900",
  card: "border-stone-200 bg-white text-stone-900",
  accent: "text-stone-600",
  backdrop: "bg-[radial-gradient(120%_60%_at_50%_-20%,rgba(0,0,0,0.06),transparent)]",
  badge: "bg-stone-900/5 text-stone-700",
  heading: "text-stone-900",
  body: "text-stone-600",
  subtle: "text-stone-700",
  divider: "bg-stone-200",
  accentIcon: "bg-stone-900/5 text-stone-900",
  listDot: "bg-stone-500",
  
  // Sidebar
  sidebar: "bg-white border-stone-200",
  sidebarBorder: "border-stone-200",
  
  // Items del menú
  menuItem: "bg-transparent",
  menuItemHover: "bg-stone-100",
  menuItemActive: "bg-stone-200",
  menuItemText: "text-stone-500",
  menuItemTextHover: "text-stone-700",
  menuItemTextActive: "text-stone-900",
  
  // Usuario en el footer
  userSection: "bg-transparent",
  userSectionBorder: "border-stone-200",
  userSectionHover: "bg-stone-50",
  // Footer
  footer: "bg-[#0d5956]",
  footerText: "text-white",
  footerCopyright: "text-stone-300",
  footerLinkHover: "text-emerald-400",
  // Vertical Sidebar (consumo)
  verticalSidebar: "bg-[#0d5956]",
  verticalSidebarText: "text-white",
  verticalSidebarHover: "hover:bg-[#167a76]",
  verticalSidebarAccent: "text-yellow-300",
  // Vertical Menu (categorías)
  verticalMenuBg: "bg-stone-200",
  verticalMenuText: "text-[#167a76]",
  verticalMenuActive: "bg-[#167a76]",
  verticalMenuActiveText: "text-white",
  verticalMenuHover: "hover:bg-[#167a76] hover:text-white",
  // Album cards
  albumCard: "bg-[#0d5956]",
  albumCardBorder: "border-transparent",
  albumCardHoverRing: "hover:ring-2 hover:ring-[#b2c2c2]",
  albumCardLabel: "text-white",
  albumCardLabelBorder: "border-[#b2c2c2]",
  albumCardBadge: "bg-[#11807a] text-white",
};

export type ThemeMode = "dark" | "light";

export function getThemeColors(mode: ThemeMode): ThemeColors {
  return mode === "dark" ? darkTheme : lightTheme;
}
