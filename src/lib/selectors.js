// Cálculos sobre los datos (puros, sin React, fáciles de probar).

import { LEVEL_META } from "./tokens.js";
import { diffDays, mismoMes, timeToMinutes, parseISODate, addDays, toISO } from "./date.js";

// ---------- Vueltas ----------
const levelW = (t) => (LEVEL_META[t.level] || LEVEL_META.normal).weight;

// Orden: vencidas primero, luego por nivel, luego por fecha, luego las más viejas.
export function sortTasks(list, today) {
  return [...list].sort((a, b) => {
    const va = a.due && diffDays(today, a.due) < 0 ? 0 : 1;
    const vb = b.due && diffDays(today, b.due) < 0 ? 0 : 1;
    if (va !== vb) return va - vb;
    if (levelW(a) !== levelW(b)) return levelW(a) - levelW(b);
    if ((a.due || "9") !== (b.due || "9")) return (a.due || "9") < (b.due || "9") ? -1 : 1;
    return String(a.created_at || "").localeCompare(String(b.created_at || ""));
  });
}

// "Hoy": vencidas, para hoy y sin fecha. "Próximas": con fecha futura.
export function groupTasks(tasks, today) {
  const abiertas = tasks.filter((t) => !t.completed);
  const hoy = abiertas.filter((t) => !t.due || diffDays(today, t.due) <= 0);
  const proximas = abiertas.filter((t) => t.due && diffDays(today, t.due) > 0);
  const hechas = tasks.filter((t) => t.completed);
  return {
    hoy: sortTasks(hoy, today),
    proximas: [...proximas].sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : levelW(a) - levelW(b))),
    hechas,
  };
}

// ---------- Agenda ----------
export function sortEvents(list) {
  return [...list].sort((a, b) => {
    if (a.date !== b.date) return String(a.date) < String(b.date) ? -1 : 1;
    return timeToMinutes(a.time) - timeToMinutes(b.time);
  });
}

export function groupEvents(events, today) {
  const sorted = sortEvents(events);
  const hoy = sorted.filter((e) => e.date === today);
  const proximos = sorted.filter((e) => e.date && e.date > today);
  const pasados = sorted.filter((e) => e.date && e.date < today && diffDays(e.date, today) <= 60).reverse();
  const sinFecha = sorted.filter((e) => !e.date);
  return { hoy: [...hoy, ...sinFecha], proximos, pasados };
}

export function byDay(list, key = "date") {
  const out = [];
  for (const it of list) {
    const last = out[out.length - 1];
    if (last && last.date === it[key]) last.items.push(it);
    else out.push({ date: it[key], items: [it] });
  }
  return out;
}

// ---------- Plata ----------
export function resumenMes(finances, year, month) {
  // Un movimiento sin fecha (dato muy viejo) cuenta en el mes actual para no perderlo.
  const now = new Date();
  const esActual = year === now.getFullYear() && month === now.getMonth();
  const del = finances.filter((f) => (f.date ? mismoMes(f.date, year, month) : esActual));
  const sum = (l) => l.reduce((a, f) => a + (Number(f.amount) || 0), 0);
  const ingresos = del.filter((f) => f.type === "ingreso");
  const gastos = del.filter((f) => f.type !== "ingreso");
  const hormiga = gastos.filter((f) => f.category === "hormiga");
  return {
    items: [...del].sort((a, b) => (String(b.date) < String(a.date) ? -1 : String(b.date) > String(a.date) ? 1 : String(b.created_at || "").localeCompare(String(a.created_at || "")))),
    totalIngresos: sum(ingresos),
    totalGastos: sum(gastos),
    totalHormiga: sum(hormiga),
    disponible: sum(ingresos) - sum(gastos),
  };
}

export function resumenDia(finances, iso) {
  const del = finances.filter((f) => f.date === iso);
  const sum = (l) => l.reduce((a, f) => a + (Number(f.amount) || 0), 0);
  return { ingresos: sum(del.filter((f) => f.type === "ingreso")), gastos: sum(del.filter((f) => f.type !== "ingreso")) };
}

export function tomorrowISO(today) {
  return toISO(addDays(parseISODate(today), 1));
}

// ---------- Progreso del día ----------
// hechas: vueltas completadas HOY (se registran al marcarlas) + hábitos hechos.
// total: hechas + vueltas abiertas de hoy + hábitos pendientes.
export function progresoDia({ vueltasAbiertasHoy, vueltasHechasHoy, habitosHechos, habitosTotal }) {
  const hechas = vueltasHechasHoy + habitosHechos;
  const total = hechas + vueltasAbiertasHoy + (habitosTotal - habitosHechos);
  return { hechas, total, pct: total ? Math.round((hechas / total) * 100) : 0 };
}
