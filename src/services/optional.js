// Hábitos y ajustes viven en tablas nuevas (supabase/v2.sql). Si esas tablas
// todavía no existen en Supabase, NO se rompe nada: se guarda en este
// dispositivo y la app lo avisa en Mi perfil. Solo se cae al modo local si el
// error es "la tabla/columna no existe"; un error de red se muestra como error.

import { supabase, supabaseEnabled } from "../lib/supabaseClient.js";
import { loadLocal, saveLocal, newId } from "./local.js";

const MISSING = ["42P01", "PGRST205", "PGRST204", "42703", "PGRST106", "42P10"];
export function isMissingTable(error) {
  if (!error) return false;
  if (MISSING.includes(error.code)) return true;
  return /does not exist|could not find the table|schema cache/i.test(error.message || "");
}

const cloud = { habits: supabaseEnabled, settings: supabaseEnabled };
export const isCloud = (name) => cloud[name];

async function tryCloud(name, fn) {
  if (!cloud[name]) return { local: true };
  const { data, error } = await fn();
  if (!error) return { data };
  if (isMissingTable(error)) {
    cloud[name] = false;
    return { local: true };
  }
  throw error;
}

// ---------- habit_logs: { id, habit, date } — una fila = hábito hecho ese día ----------
export const habitsService = {
  async list() {
    const r = await tryCloud("habits", () => supabase.from("habit_logs").select("id, habit, date").order("date", { ascending: true }));
    return r.local ? loadLocal("habit_logs", []) : r.data;
  },
  async add(habit, date, userId) {
    const r = await tryCloud("habits", () => supabase.from("habit_logs").insert({ habit, date, user_id: userId }).select("id, habit, date").single());
    if (!r.local) return r.data;
    const row = { id: newId(), habit, date };
    saveLocal("habit_logs", [...loadLocal("habit_logs", []), row]);
    return row;
  },
  async remove(id) {
    const r = await tryCloud("habits", () => supabase.from("habit_logs").delete().eq("id", id));
    if (r.local) saveLocal("habit_logs", loadLocal("habit_logs", []).filter((x) => x.id !== id));
  },
};

// ---------- user_settings: clave/valor por usuario ----------
export const settingsService = {
  async getAll() {
    const r = await tryCloud("settings", () => supabase.from("user_settings").select("key, value"));
    if (r.local) return loadLocal("settings", {});
    return Object.fromEntries(r.data.map((x) => [x.key, x.value]));
  },
  async set(key, value, userId) {
    const r = await tryCloud("settings", () =>
      supabase.from("user_settings").upsert({ user_id: userId, key, value: String(value), updated_at: new Date().toISOString() }, { onConflict: "user_id,key" })
    );
    if (r.local) saveLocal("settings", { ...loadLocal("settings", {}), [key]: String(value) });
  },
};
