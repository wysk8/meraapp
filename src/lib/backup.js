// Copia de seguridad: como los datos viven en el celular, se pueden bajar en
// un archivo y restaurar en otro celular o después de borrar el navegador.
// El PIN, su código de recuperación y la clave del agente NO van en la copia.

const PREFIX = "merapela:";
const FUERA = new Set(["pin", "pin_fallos", "pin_rec", "agente_clave"]);

export function armarCopia(now = new Date()) {
  const datos = {};
  for (const k of Object.keys(localStorage)) {
    if (!k.startsWith(PREFIX)) continue;
    const corta = k.slice(PREFIX.length);
    if (FUERA.has(corta)) continue;
    datos[corta] = localStorage.getItem(k);
  }
  return { app: "MeraPela", formato: 1, fecha: now.toISOString(), datos };
}

export function descargarCopia(now = new Date()) {
  const copia = armarCopia(now);
  const blob = new Blob([JSON.stringify(copia)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const f = now.toLocaleDateString("sv-SE");
  a.href = url;
  a.download = `merapela-copia-${f}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return Object.keys(copia.datos).length;
}

// Devuelve cuántas cosas restauró. Lanza error con mensaje claro si el archivo no sirve.
export function restaurarCopia(texto) {
  let copia;
  try {
    copia = JSON.parse(texto);
  } catch {
    throw new Error("Ese archivo no es una copia de MeraPela.");
  }
  if (!copia || copia.app !== "MeraPela" || typeof copia.datos !== "object") throw new Error("Ese archivo no es una copia de MeraPela.");
  const entradas = Object.entries(copia.datos).filter(([k, v]) => !FUERA.has(k) && typeof v === "string");
  for (const [k, v] of entradas) localStorage.setItem(PREFIX + k, v);
  return entradas.length;
}
