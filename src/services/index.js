// Las tablas de MeraPela. Las columnas son las de supabase/schema.sql
// (ninguna tabla ni columna existente cambia).

import { createTable, compact } from "./table.js";
import { isISODate } from "../lib/date.js";

// tasks: la fecha límite de una vuelta se guarda en `when_text` como
// "AAAA-MM-DD". Filas viejas con "Hoy"/"Mañana" se leen como "sin fecha".
export const tasksService = createTable({
  table: "tasks",
  fromRow: (r) => ({ ...r, due: isISODate(r.when_text) ? r.when_text : null, completed: Boolean(r.completed) }),
  toRow: (x) =>
    compact({
      title: x.title,
      tag: x.tag,
      level: x.level,
      must: x.must,
      completed: x.completed,
      when_text: x.due === undefined ? undefined : x.due || "Sin fecha",
    }),
});

// calendar_events: fecha local explícita (antes la ponía el servidor en UTC).
// OJO: la versión vieja ordenaba por "start_time", que no existe → fallaba.
export const eventsService = createTable({
  table: "calendar_events",
  order: "date",
  fromRow: (r) => ({ ...r, time: r.time || "Por definir", type: r.type || "life" }),
  toRow: (x) => compact({ title: x.title, date: x.date, time: x.time, type: x.type }),
});

// finances: la tabla guarda "description"; en la app se usa "desc".
export const financesService = createTable({
  table: "finances",
  order: "date",
  fromRow: (r) => ({ ...r, desc: r.desc ?? r.description ?? "", amount: Number(r.amount) || 0 }),
  toRow: (x) => compact({ type: x.type, category: x.category, description: x.desc, amount: x.amount, date: x.date }),
});

export const ideasService = createTable({
  table: "ideas",
  fromRow: (r) => ({ ...r, platform: r.platform || "Sin definir", potential: r.potential || "Por evaluar" }),
  toRow: (x) => compact({ title: x.title, platform: x.platform, format: x.format, potential: x.potential }),
});

// content: la fecha de la pieza va en `when_text` igual que en tasks.
export const contentService = createTable({
  table: "content",
  fromRow: (r) => ({ ...r, due: isISODate(r.when_text) ? r.when_text : null, platform: r.platform || "Sin definir", stage: r.stage || "IDEA" }),
  toRow: (x) =>
    compact({
      title: x.title,
      platform: x.platform,
      stage: x.stage,
      note: x.note,
      when_text: x.due === undefined ? undefined : x.due || "Sin fecha",
    }),
});

export const statsService = createTable({
  table: "platform_stats",
  order: "fetched_at",
  ascending: false,
  toRow: (x) => compact({ platform: x.platform, followers: x.followers, fetched_at: x.fetched_at }),
});
