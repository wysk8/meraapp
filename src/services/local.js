// Guardado en el navegador. Se usa:
//  - para TODO, cuando no hay variables de Supabase (modo local, sin login);
//  - para hábitos y ajustes, mientras no exista su tabla en Supabase;
//  - para el PIN, que vive solo en este dispositivo.
// Arranca vacío: nunca se llena con datos de ejemplo.

const PREFIX = "merapela:";

export function loadLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw) return JSON.parse(raw);
  } catch (err) {
    console.warn("No se pudo leer localStorage:", key, err);
  }
  return fallback;
}

export function saveLocal(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch (err) {
    console.warn("No se pudo guardar en localStorage:", key, err);
  }
}

export function removeLocal(key) {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    /* nada */
  }
}

export function newId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
