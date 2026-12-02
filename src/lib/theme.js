// Claro / oscuro / automático (sigue al celular). Se recuerda en este dispositivo.

const KEY = "merapela:tema";

export function getTheme() {
  try {
    return localStorage.getItem(KEY) || "auto";
  } catch {
    return "auto";
  }
}

export function applyTheme(theme = getTheme()) {
  const root = document.documentElement;
  if (theme === "light" || theme === "dark") {
    root.setAttribute("data-theme", theme);
    root.setAttribute("data-mp-theme", "1");
  } else if (root.hasAttribute("data-mp-theme")) {
    // Solo quita el tema si lo puso la app (no uno que venga de afuera).
    root.removeAttribute("data-theme");
    root.removeAttribute("data-mp-theme");
  }
  const dark = theme === "dark" || (theme === "auto" && window.matchMedia?.("(prefers-color-scheme: dark)").matches);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", dark ? "#0F0F11" : "#F5F4F2"));
}

export function setTheme(theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* sin almacenamiento: igual se aplica mientras la app esté abierta */
  }
  applyTheme(theme);
}
