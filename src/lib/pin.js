// PIN de 4 dígitos para abrir la app rápido.
//
// Cómo funciona: el correo y la contraseña se ponen UNA vez (la sesión de
// Supabase queda guardada en el celular). Desde ahí, la app se abre con el PIN.
// El PIN protege ESTE dispositivo: se guarda cifrado (SHA-256 con sal) solo
// aquí, nunca viaja a internet y no reemplaza la contraseña de la cuenta.

import { loadLocal, saveLocal, removeLocal } from "../services/local.js";

const KEY = "pin";
const FAILS = "pin_fallos";
export const PIN_LENGTH = 4;
export const MAX_FALLOS = 5;
export const ESPERA_MS = 30000;
// Si la app pasa este tiempo en segundo plano, vuelve a pedir el PIN.
export const BLOQUEO_TRAS_MS = 2 * 60 * 1000;

function toHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Respaldo si el navegador no trae crypto.subtle (solo pasa sin https).
function hashSimple(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `f${(h >>> 0).toString(16)}`;
}

async function hash(pin, salt) {
  const data = `${salt}:${pin}`;
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data));
    return toHex(buf);
  }
  return hashSimple(data);
}

export function hasPin() {
  const p = loadLocal(KEY, null);
  return Boolean(p && p.hash && p.salt);
}

export async function setPin(pin) {
  if (!new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin)) throw new Error("El PIN debe tener 4 números");
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  saveLocal(KEY, { salt, hash: await hash(pin, salt), creado: new Date().toISOString() });
  removeLocal(FAILS);
}

export function clearPin() {
  removeLocal(KEY);
  removeLocal(FAILS);
}

// Espera que falta (ms) si hubo demasiados intentos fallidos.
export function esperaRestante(now = Date.now()) {
  const f = loadLocal(FAILS, null);
  if (!f || !f.hasta) return 0;
  return Math.max(0, f.hasta - now);
}

// Devuelve { ok, intentosRestantes, esperaMs }.
export async function checkPin(pin, now = Date.now()) {
  const espera = esperaRestante(now);
  if (espera > 0) return { ok: false, intentosRestantes: 0, esperaMs: espera };
  const p = loadLocal(KEY, null);
  if (!p) return { ok: true, intentosRestantes: MAX_FALLOS, esperaMs: 0 };
  const ok = (await hash(pin, p.salt)) === p.hash;
  if (ok) {
    removeLocal(FAILS);
    return { ok: true, intentosRestantes: MAX_FALLOS, esperaMs: 0 };
  }
  const f = loadLocal(FAILS, { n: 0 });
  const n = (f.n || 0) + 1;
  if (n >= MAX_FALLOS) {
    saveLocal(FAILS, { n: 0, hasta: now + ESPERA_MS });
    return { ok: false, intentosRestantes: 0, esperaMs: ESPERA_MS };
  }
  saveLocal(FAILS, { n });
  return { ok: false, intentosRestantes: MAX_FALLOS - n, esperaMs: 0 };
}

// ¿Ya se le ofreció crear PIN en este dispositivo?
export const pinOfrecido = () => Boolean(loadLocal("pin_ofrecido", false));
export const marcarPinOfrecido = () => saveLocal("pin_ofrecido", true);
