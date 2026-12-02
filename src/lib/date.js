// Fechas SIEMPRE en hora local del dispositivo (Bogotá, UTC−5).
// Nunca usar new Date().toISOString() para "hoy": eso da el día UTC,
// que desde las 7 pm ya es "mañana". Nunca usar new Date("2026-10-01"):
// eso se lee como UTC y en Colombia cae el 30 de septiembre.

export const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
export const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const pad = (n) => String(n).padStart(2, "0");

export function toISO(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function hoyISO(now = new Date()) {
  return toISO(now);
}

export function isISODate(str) {
  return typeof str === "string" && /^\d{4}-\d{2}-\d{2}$/.test(str);
}

// "2026-10-01" (o "2026-10-01T05:00:00Z") → Date local a medianoche de ese día.
export function parseISODate(str) {
  if (!str) return null;
  const m = String(str).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function addDays(date, n) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() + n);
  return d;
}

// Días entre dos fechas ISO (b − a). Positivo si b es después.
export function diffDays(isoA, isoB) {
  const a = parseISODate(isoA);
  const b = parseISODate(isoB);
  if (!a || !b) return null;
  return Math.round((b - a) / 86400000);
}

export function mismoMes(iso, year, month) {
  const d = parseISODate(iso);
  return Boolean(d) && d.getFullYear() === year && d.getMonth() === month;
}

// "Hoy" / "Mañana" / "Ayer" / "vie 7 nov"
export function formatRelativo(iso, now = new Date()) {
  const d = diffDays(hoyISO(now), iso);
  if (d === null) return "";
  if (d === 0) return "Hoy";
  if (d === 1) return "Mañana";
  if (d === -1) return "Ayer";
  if (d === 2) return "Pasado mañana";
  return formatCorto(iso);
}

// "vie 7 nov"
export function formatCorto(iso) {
  const d = parseISODate(iso);
  if (!d) return "";
  return `${DIAS_CORTOS[d.getDay()]} ${d.getDate()} ${MESES_CORTOS[d.getMonth()]}`;
}

// "sábado 1 de noviembre"
export function formatLargo(iso) {
  const d = parseISODate(iso);
  if (!d) return "";
  return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

export function nombreMes(year, month) {
  return `${MESES[month]} ${year}`;
}

// Lunes a domingo de la semana de `date`, como ISO.
export function semanaISO(date = new Date()) {
  const dow = (date.getDay() + 6) % 7; // lunes = 0
  const lunes = addDays(date, -dow);
  return Array.from({ length: 7 }, (_, i) => toISO(addDays(lunes, i)));
}

// "3:30 PM" → 930. Franjas sin hora exacta van en su parte del día.
// Lo que no se entiende ("Por definir") va al final.
export function timeToMinutes(time) {
  if (!time) return 24 * 60 + 1;
  const t = String(time).trim().toLowerCase();
  const m = t.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (m) {
    let h = Number(m[1]) % 12;
    if (m[3] === "pm") h += 12;
    if (!m[3] && Number(m[1]) >= 13) h = Number(m[1]);
    return h * 60 + Number(m[2] || 0);
  }
  const franja = t.replace(/^(en|por) la /, "");
  if (franja === "mañana") return 9 * 60 - 1;
  if (franja === "tarde") return 15 * 60 - 1;
  if (franja === "noche") return 20 * 60 - 1;
  return 24 * 60 + 1;
}

// "3:30 PM" → "15:30" (para el selector de hora del celular). Franjas → "".
export function timeTo24(time) {
  const m = String(time || "").trim().toLowerCase().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/);
  if (!m) return "";
  let h = Number(m[1]) % 12;
  if (m[3] === "pm") h += 12;
  return `${pad(h)}:${m[2] || "00"}`;
}

// "15:30" → "3:30 PM"
export function timeFrom24(value) {
  const m = String(value || "").match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return formatTime(Number(m[1]), Number(m[2]));
}

export function saludo(now = new Date()) {
  const h = now.getHours();
  if (h < 5) return "Buenas noches";
  if (h < 12) return "Buenos días";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}

export function formatTime(h, min = 0) {
  const suf = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(min)} ${suf}`;
}
