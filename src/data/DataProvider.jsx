// Un solo lugar con todos los datos de la app: todas las pantallas leen y
// escriben aquí, así lo que cambias en una se ve en las demás.
//
// - Cambios optimistas: se ven al instante y, si guardar falla, se devuelven.
// - Borrar tiene "Deshacer": el ítem desaparece ya y se borra de verdad a los
//   5 segundos (o antes, si la app se cierra o pasa a segundo plano).
// - Vueltas completadas hoy: se anotan en el dispositivo para el anillo del día
//   (la tabla `tasks` no guarda la hora en que se completó algo).

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { tasksService, eventsService, financesService, ideasService, contentService, statsService } from "../services/index.js";
import { habitsService, settingsService, isCloud } from "../services/optional.js";
import { loadLocal, saveLocal } from "../services/local.js";
import { STAGES, POTENCIALES, PLATFORMS, META_DINERO_DEFAULT } from "../lib/tokens.js";
import { hoyISO } from "../lib/date.js";
import { racha, semana } from "../lib/habits.js";
import { toastError } from "../lib/toast.js";

const DataContext = createContext(null);
export const UNDO_MS = 5000;

function useCollection(service, userKey) {
  const [state, setState] = useState({ items: [], status: "loading", error: null });
  const reload = useCallback(async () => {
    setState((s) => ({ ...s, status: s.items.length ? "ready" : "loading", error: null }));
    try {
      const items = await service.list();
      setState({ items, status: "ready", error: null });
    } catch (error) {
      console.error("No se pudo cargar:", error);
      setState((s) => ({ ...s, status: "error", error }));
    }
  }, [service]);
  useEffect(() => {
    reload();
  }, [reload, userKey]);
  const setItems = useCallback((fn) => setState((s) => ({ ...s, items: fn(s.items) })), []);
  return { ...state, reload, setItems };
}

// "Hoy" se revisa cada minuto: si la app queda abierta a medianoche, cambia solo.
function useToday() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);
  return now;
}

const isMust = (level) => level === "urgente" || level === "importante";

export function DataProvider({ userId = null, children }) {
  const now = useToday();
  const today = hoyISO(now);

  const C = {
    tasks: useCollection(tasksService, userId),
    events: useCollection(eventsService, userId),
    finances: useCollection(financesService, userId),
    ideas: useCollection(ideasService, userId),
    content: useCollection(contentService, userId),
    stats: useCollection(statsService, userId),
    habits: useCollection(habitsService, userId),
  };
  const S = { tasks: tasksService, events: eventsService, finances: financesService, ideas: ideasService, content: contentService };

  const [settings, setSettings] = useState({});
  useEffect(() => {
    settingsService.getAll().then(setSettings).catch((e) => console.error("Ajustes:", e));
  }, [userId]);

  // Vueltas completadas hoy (ids), guardadas por fecha en el dispositivo.
  const [hechasHoy, setHechasHoy] = useState(() => loadLocal(`hechas:${hoyISO()}`, []));
  useEffect(() => {
    setHechasHoy(loadLocal(`hechas:${today}`, []));
  }, [today]);
  const marcarHechaHoy = useCallback(
    (id, hecha) =>
      setHechasHoy((l) => {
        const next = hecha ? [...new Set([...l, id])] : l.filter((x) => x !== id);
        saveLocal(`hechas:${today}`, next);
        return next;
      }),
    [today]
  );

  // Estado más nuevo, para que las acciones nunca lean una copia vieja.
  const ref = useRef({});
  ref.current = Object.fromEntries(Object.entries(C).map(([k, c]) => [k, c.items]));
  const colls = useRef(C);
  colls.current = C;

  // ---------- editar (optimista) ----------
  const update = useCallback(async (name, id, patch) => {
    const before = ref.current[name].find((x) => x.id === id);
    if (!before) return;
    const coll = colls.current[name];
    coll.setItems((l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    try {
      await S[name].update(id, patch);
    } catch (e) {
      coll.setItems((l) => l.map((x) => (x.id === id ? before : x)));
      throw e;
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- borrar con deshacer ----------
  const pending = useRef(new Map());

  const runPending = useCallback((key) => {
    const p = pending.current.get(key);
    if (!p) return;
    clearTimeout(p.timer);
    pending.current.delete(key);
    p.run();
  }, []);

  useEffect(() => {
    const flush = () => {
      if (document.visibilityState === "hidden") [...pending.current.keys()].forEach(runPending);
    };
    const flushAll = () => [...pending.current.keys()].forEach(runPending);
    document.addEventListener("visibilitychange", flush);
    window.addEventListener("pagehide", flushAll);
    return () => {
      document.removeEventListener("visibilitychange", flush);
      window.removeEventListener("pagehide", flushAll);
    };
  }, [runPending]);

  // Devuelve una función para deshacer.
  const removeMany = useCallback((name, ids) => {
    const set = new Set(ids);
    const removed = ref.current[name].filter((x) => set.has(x.id));
    if (!removed.length) return () => {};
    const coll = colls.current[name];
    coll.setItems((l) => l.filter((x) => !set.has(x.id)));
    const key = `${name}:${ids.join(",")}:${Date.now()}`;
    const run = async () => {
      const fallidos = [];
      for (const it of removed) {
        try {
          await S[name].remove(it.id);
        } catch (e) {
          console.error("No se pudo borrar:", e);
          fallidos.push(it);
        }
      }
      if (fallidos.length) {
        coll.setItems((l) => [...l, ...fallidos]);
        toastError("No se pudo borrar. Revisa la conexión e intenta otra vez.");
      }
    };
    pending.current.set(key, { run, timer: setTimeout(() => runPending(key), UNDO_MS) });
    return () => {
      const p = pending.current.get(key);
      if (!p) return;
      clearTimeout(p.timer);
      pending.current.delete(key);
      coll.setItems((l) => [...l, ...removed.filter((r) => !l.some((x) => x.id === r.id))]);
    };
  }, [runPending]); // eslint-disable-line react-hooks/exhaustive-deps

  const remove = useCallback((name, id) => removeMany(name, [id]), [removeMany]);

  const insert = useCallback(async (name, item) => {
    const saved = await S[name].insert(item, userId);
    colls.current[name].setItems((l) => [...l, saved]);
    return saved;
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const find = (name, id) => ref.current[name].find((x) => x.id === id);

  // ---------- por tabla ----------
  const tasks = useMemo(() => ({
    ...C.tasks,
    hechasHoy: hechasHoy.filter((id) => C.tasks.items.some((t) => t.id === id && t.completed)).length,
    add: ({ title, due = null, level = "normal" }) => insert("tasks", { title, due, level, must: isMust(level), tag: "General", completed: false }),
    update: (id, patch) => {
      if (patch.completed !== undefined) marcarHechaHoy(id, patch.completed);
      return update("tasks", id, patch.level ? { ...patch, must: isMust(patch.level) } : patch);
    },
    toggle: (id) => {
      const t = find("tasks", id);
      if (!t) return;
      marcarHechaHoy(id, !t.completed);
      return update("tasks", id, { completed: !t.completed });
    },
    remove: (id) => remove("tasks", id),
    removeMany: (ids) => removeMany("tasks", ids),
  }), [C.tasks, insert, update, remove, removeMany, hechasHoy, marcarHechaHoy]); // eslint-disable-line react-hooks/exhaustive-deps

  const events = useMemo(() => ({
    ...C.events,
    add: ({ title, date, time = "Por definir", type = "life" }) => insert("events", { title, date, time, type }),
    update: (id, patch) => update("events", id, patch),
    remove: (id) => remove("events", id),
  }), [C.events, insert, update, remove]);

  // kind: hormiga | gasto | ingreso  ↔  type + category en la tabla
  const kindToRow = (kind) => (kind ? { type: kind === "ingreso" ? "ingreso" : "gasto", category: kind === "hormiga" ? "hormiga" : "manual" } : {});
  const finances = useMemo(() => ({
    ...C.finances,
    add: ({ kind, amount, desc, date }) => insert("finances", { ...kindToRow(kind), desc, amount, date: date || today }),
    update: (id, { kind, ...rest }) => update("finances", id, { ...rest, ...kindToRow(kind) }),
    remove: (id) => remove("finances", id),
  }), [C.finances, insert, update, remove, today]);

  const content = useMemo(() => {
    const move = (id, delta) => {
      const c = find("content", id);
      const i = c ? STAGES.indexOf(c.stage) : -1;
      const j = i + delta;
      if (i < 0 || j < 0 || j >= STAGES.length) return;
      return update("content", id, { stage: STAGES[j] });
    };
    return {
      ...C.content,
      add: ({ title, platform = "Sin definir", due = null, stage = "IDEA" }) => insert("content", { title, platform, due, stage, note: "" }),
      update: (id, patch) => update("content", id, patch),
      advance: (id) => move(id, 1),
      back: (id) => move(id, -1),
      remove: (id) => remove("content", id),
    };
  }, [C.content, insert, update, remove]); // eslint-disable-line react-hooks/exhaustive-deps

  const ideas = useMemo(() => ({
    ...C.ideas,
    add: ({ title, platform = "Sin definir" }) => insert("ideas", { title, platform, format: "Sin definir", potential: "Por evaluar" }),
    update: (id, patch) => update("ideas", id, patch),
    cyclePotential: (id) => {
      const it = find("ideas", id);
      if (!it) return;
      return update("ideas", id, { potential: POTENCIALES[(POTENCIALES.indexOf(it.potential) + 1) % POTENCIALES.length] });
    },
    // Pasar una idea a contenido: crea la pieza y quita la idea.
    async toContent(id) {
      const it = find("ideas", id);
      if (!it) return;
      const platform = PLATFORMS.includes(it.platform) ? it.platform : it.platform === "Instagram" ? "Reels" : "Sin definir";
      await insert("content", { title: it.title, platform, due: null, stage: "PLANIFICADO", note: "" });
      await ideasService.remove(id);
      colls.current.ideas.setItems((l) => l.filter((x) => x.id !== id));
    },
    remove: (id) => remove("ideas", id),
  }), [C.ideas, insert, update, remove]); // eslint-disable-line react-hooks/exhaustive-deps

  const stats = useMemo(() => {
    const byPlatform = {};
    for (const it of C.stats.items) if (!byPlatform[it.platform]) byPlatform[it.platform] = it; // del más nuevo
    return {
      ...C.stats,
      byPlatform,
      async set(platform, followers) {
        const fetched_at = new Date().toISOString();
        const existing = byPlatform[platform];
        const item = existing ? await statsService.update(existing.id, { followers, fetched_at }) : await statsService.insert({ platform, followers, fetched_at }, userId);
        C.stats.setItems((l) => [item, ...l.filter((x) => x.id !== item.id)]);
      },
    };
  }, [C.stats, userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const habits = useMemo(() => {
    const fechas = (h) => C.habits.items.filter((x) => x.habit === h).map((x) => x.date);
    return {
      ...C.habits,
      cloud: isCloud("habits"),
      hecho: (h, date = today) => C.habits.items.some((x) => x.habit === h && x.date === date),
      racha: (h) => racha(fechas(h), now),
      semana: (h) => semana(fechas(h), now),
      async toggle(h, date = today) {
        const coll = colls.current.habits;
        const found = ref.current.habits.find((x) => x.habit === h && x.date === date);
        if (found) {
          coll.setItems((l) => l.filter((x) => x.id !== found.id));
          try {
            await habitsService.remove(found.id);
          } catch (e) {
            coll.setItems((l) => [...l, found]);
            throw e;
          }
        } else {
          const temp = { id: `tmp-${h}-${date}`, habit: h, date };
          coll.setItems((l) => [...l, temp]);
          try {
            const saved = await habitsService.add(h, date, userId);
            coll.setItems((l) => l.map((x) => (x.id === temp.id ? saved : x)));
          } catch (e) {
            coll.setItems((l) => l.filter((x) => x.id !== temp.id));
            throw e;
          }
        }
      },
    };
  }, [C.habits, today, now, userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const settingsApi = useMemo(() => ({
    values: settings,
    cloud: isCloud("settings"),
    metaDinero: Number(settings.meta_dinero_dia) || META_DINERO_DEFAULT,
    async set(key, value) {
      setSettings((s) => ({ ...s, [key]: String(value) }));
      await settingsService.set(key, value, userId);
    },
  }), [settings, userId]);

  // Guardar lo que entendió la captura única (ver lib/classify.js).
  const saveCapture = useCallback(async (r) => {
    if (r.type === "vuelta") await tasks.add({ title: r.vuelta.title, due: r.vuelta.due });
    else if (r.type === "agenda") await events.add(r.agenda);
    else if (r.type === "plata") await finances.add(r.plata);
    else if (r.type === "idea") await ideas.add(r.idea);
    else if (r.type === "contenido") await content.add(r.contenido);
  }, [tasks, events, finances, ideas, content]);

  const value = useMemo(
    () => ({ now, today, tasks, events, finances, ideas, content, stats, habits, settings: settingsApi, saveCapture }),
    [now, today, tasks, events, finances, ideas, content, stats, habits, settingsApi, saveCapture]
  );
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData() debe usarse dentro de <DataProvider>");
  return ctx;
}
