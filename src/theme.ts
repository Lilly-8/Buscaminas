export type Theme = "dark" | "light";

const STORAGE_KEY = "minesweeper-academy-theme";

/** Colores de la barra de estado de Android, uno por tema. */
const THEME_COLOR: Record<Theme, string> = {
  dark: "#020617",
  light: "#f8fafc",
};

export function loadTheme(): Theme {
  try {
    return localStorage.getItem(STORAGE_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

/**
 * Aplica el tema: la clase `light` en <html> remapea toda la paleta vía
 * variables CSS (ver index.css), y la barra de estado acompaña.
 */
export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle("light", theme === "light");
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", THEME_COLOR[theme]);
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Sin almacenamiento: el tema vive solo en sesión.
  }
}
