import { addDays, hoyISO, parseISODate, semanaISO, toISO } from "./date.js";

// Días seguidos con el hábito hecho. Si hoy todavía no se marca, la racha
// no se rompe: cuenta hasta ayer.
export function racha(fechasHechas, now = new Date()) {
  const set = new Set(fechasHechas);
  let d = parseISODate(hoyISO(now));
  if (!set.has(toISO(d))) d = addDays(d, -1);
  let n = 0;
  while (set.has(toISO(d))) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

// [{ iso, hecho, esHoy, futuro }] de lunes a domingo.
export function semana(fechasHechas, now = new Date()) {
  const set = new Set(fechasHechas);
  const hoy = hoyISO(now);
  return semanaISO(now).map((iso) => ({ iso, hecho: set.has(iso), esHoy: iso === hoy, futuro: iso > hoy }));
}
