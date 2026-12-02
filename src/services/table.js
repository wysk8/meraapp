// Un servicio por tabla, con la misma forma para todas:
//   list() · insert(item, userId) · update(id, patch) · remove(id)
// Con Supabase configurado lee/escribe la base real (con seguridad por
// usuario: cada fila lleva user_id y la política RLS solo deja ver lo propio).
// Sin Supabase, usa el navegador.

import { supabase, supabaseEnabled } from "../lib/supabaseClient.js";
import { loadLocal, saveLocal, newId } from "./local.js";

export function createTable({ table, order = "created_at", ascending = true, fromRow = (r) => r, toRow = (x) => x }) {
  const key = table;

  return {
    async list() {
      if (supabaseEnabled) {
        const { data, error } = await supabase.from(table).select("*").order(order, { ascending });
        if (error) throw error;
        return data.map(fromRow);
      }
      return loadLocal(key, []).map(fromRow);
    },

    async insert(item, userId) {
      const row = toRow(item);
      if (supabaseEnabled) {
        const { data, error } = await supabase.from(table).insert({ ...row, user_id: userId }).select().single();
        if (error) throw error;
        return fromRow(data);
      }
      const saved = { id: newId(), created_at: new Date().toISOString(), ...row };
      saveLocal(key, [...loadLocal(key, []), saved]);
      return fromRow(saved);
    },

    async update(id, patch) {
      const row = toRow(patch);
      if (supabaseEnabled) {
        const { data, error } = await supabase.from(table).update(row).eq("id", id).select().single();
        if (error) throw error;
        return fromRow(data);
      }
      const items = loadLocal(key, []).map((it) => (it.id === id ? { ...it, ...row } : it));
      saveLocal(key, items);
      return fromRow(items.find((it) => it.id === id));
    },

    async remove(id) {
      if (supabaseEnabled) {
        const { error } = await supabase.from(table).delete().eq("id", id);
        if (error) throw error;
        return;
      }
      saveLocal(key, loadLocal(key, []).filter((it) => it.id !== id));
    },
  };
}

// Quita las llaves undefined para no pisar columnas en un update parcial.
export function compact(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
}
