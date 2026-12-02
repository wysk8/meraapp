// Avisos cortos en pantalla ("Vuelta borrada · Deshacer", "No se pudo guardar").
// Reemplaza alert()/confirm(), que en el celular se ven feos y bloquean.

let listeners = [];
let nextId = 1;

export function toast(message, { action, onAction, tone = "default", duration = 4500 } = {}) {
  const t = { id: nextId++, message, action, onAction, tone, duration };
  listeners.forEach((l) => l(t));
  return t.id;
}

export const toastError = (message) => toast(message, { tone: "error", duration: 5000 });

export function subscribeToasts(fn) {
  listeners.push(fn);
  return () => {
    listeners = listeners.filter((l) => l !== fn);
  };
}

// Ejecuta una acción y avisa si falla, sin romper la pantalla.
export async function attempt(fn, errorMsg = "No se pudo guardar. Revisa la conexión.") {
  try {
    return await fn();
  } catch (e) {
    console.error(e);
    toastError(errorMsg);
    return undefined;
  }
}
