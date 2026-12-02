// HOY — lo primero que ve Mera al abrir la app.
// Portada: Bogotá de noche, saludo, cómo va el día (anillo), la plata del día
// (entró / salió) y botones rápidos. Debajo: anotar, hábitos, lo de hoy y lo que viene.
// Celebra con confeti cuando se completa el día o se cumple la meta de plata.

import { useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { ChevronRight, Check, Flame, Plus, Minus, User } from "lucide-react";
import { T, HABITS, STAGES } from "../lib/tokens.js";
import { useData } from "../data/DataProvider.jsx";
import { formatLargo, saludo } from "../lib/date.js";
import { formatPesos } from "../lib/text.js";
import { groupTasks, groupEvents, resumenDia, resumenMes, tomorrowISO, progresoDia } from "../lib/selectors.js";
import { loadLocal, saveLocal } from "../services/local.js";
import { toast } from "../lib/toast.js";
import { vibrar, confeti, confetiDesde } from "../lib/fx.js";
import { useCountUp } from "../hooks/useCountUp.js";
import CaptureBox from "../components/CaptureBox.jsx";
import Ring from "../components/Ring.jsx";
import { TaskRow, EventRow, ContentRow } from "../components/rows.jsx";
import { useEditor } from "../components/sheets.jsx";
import { SectionTitle, Loading, LoadError, Logo, List, Empty, Photo } from "../components/ui.jsx";
import { IconEntro, IconSalio } from "../components/icons.jsx";

const MAX_VUELTAS = 6;
const cap = (s) => s.replace(/^./, (c) => c.toUpperCase());

// Celebra una sola vez por día cuando algo pasa de "no" a "sí" mientras la app está abierta.
function useCelebrar(listo, cumplido, clave, today, alCelebrar) {
  const antes = useRef(null);
  useEffect(() => {
    if (!listo) return;
    if (antes.current === null) {
      antes.current = cumplido;
      return;
    }
    const k = `fiesta:${clave}:${today}`;
    if (cumplido && !antes.current && !loadLocal(k, false)) {
      saveLocal(k, true);
      alCelebrar();
    }
    antes.current = cumplido;
  }, [listo, cumplido, clave, today]); // eslint-disable-line react-hooks/exhaustive-deps
}

export default function Inicio() {
  const { now, today, tasks, events, finances, habits, content, settings } = useData();
  const { openCapture } = useOutletContext() || {};
  const editor = useEditor();

  const vueltas = groupTasks(tasks.items, today);
  const agenda = groupEvents(events.items, today);
  const habitosHechos = HABITS.filter((h) => habits.hecho(h.key)).length;
  const prog = progresoDia({ vueltasAbiertasHoy: vueltas.hoy.length, vueltasHechasHoy: tasks.hechasHoy, habitosHechos, habitosTotal: HABITS.length });
  const vencidas = vueltas.hoy.filter((t) => t.due && t.due < today);
  const faltan = prog.total - prog.hechas;
  const cargando = tasks.status === "loading" || events.status === "loading";

  let estado;
  if (cargando) estado = "Cargando tu día…";
  else if (faltan === 0) estado = "Todo hecho hoy. ¡Bien ahí!";
  else if (vencidas.length) estado = `${vencidas.length === 1 ? "1 vuelta vencida" : `${vencidas.length} vueltas vencidas`} · faltan ${faltan}`;
  else estado = `Te ${faltan === 1 ? "falta 1 cosa" : `faltan ${faltan} cosas`} hoy`;

  const dia = resumenDia(finances.items, today);
  const meta = settings.metaDinero;
  const listo = !cargando && finances.status !== "loading" && habits.status !== "loading";

  useCelebrar(listo, prog.total > 0 && prog.hechas === prog.total, "dia", today, () => {
    vibrar([30, 60, 30]);
    confeti({ cantidad: 140, fuerza: 1.1 });
    toast("¡Día completo, Mera! Todo lo de hoy está hecho.", { tone: "win" });
  });
  useCelebrar(listo, meta > 0 && dia.ingresos >= meta, "meta", today, () => {
    vibrar([30, 60, 30]);
    confeti({ cantidad: 120 });
    toast(`¡Meta del día cumplida! Entraron ${formatPesos(dia.ingresos)}.`, { tone: "win" });
  });

  const mañana = tomorrowISO(today);
  const eventosMañana = events.items.filter((e) => e.date === mañana);
  const vueltasMañana = tasks.items.filter((t) => !t.completed && t.due === mañana);
  const enProceso = content.items
    .filter((c) => c.stage !== "PUBLICADO" && c.stage !== "IDEA")
    .sort((a, b) => STAGES.indexOf(b.stage) - STAGES.indexOf(a.stage))
    .slice(0, 3);

  const verMas = (to, label) => (
    <Link to={to} className="h-11 px-2 -mr-2 flex items-center gap-0.5 text-[14px] font-bold tap" style={{ color: T.dim }}>
      {label} <ChevronRight size={16} />
    </Link>
  );

  return (
    <div className="flex flex-col gap-6 rise">
      <Portada now={now} today={today} finances={finances} meta={meta} dia={dia} estado={estado} prog={prog} openCapture={openCapture} />

      <CaptureBox placeholder="¿Qué más hay que anotar?" hint="Una vuelta, una cita, una idea… escríbelo o dilo." />

      <section>
        <SectionTitle>Hábitos de hoy</SectionTitle>
        <div className="grid grid-cols-2 gap-2.5">
          {HABITS.map((h) => (
            <HabitButton key={h.key} habit={h} habits={habits} />
          ))}
        </div>
      </section>

      <section>
        <SectionTitle right={verMas("/pendientes", "Vueltas")}>Lo de hoy</SectionTitle>
        {cargando ? (
          <Loading />
        ) : (
          <div className="flex flex-col gap-2">
            {events.status === "error" && <LoadError what="la agenda" onRetry={events.reload} />}
            {tasks.status === "error" && <LoadError what="las vueltas" onRetry={tasks.reload} />}
            {agenda.hoy.length + vueltas.hoy.length > 0 ? (
              <List>
                {agenda.hoy.map((e) => (
                  <EventRow key={e.id} ev={e} now={now} onOpen={() => editor.open("event", e.id)} />
                ))}
                {vueltas.hoy.slice(0, MAX_VUELTAS).map((t) => (
                  <TaskRow key={t.id} task={t} tasks={tasks} today={today} now={now} onOpen={() => editor.open("task", t.id)} />
                ))}
                {vueltas.hoy.length > MAX_VUELTAS && (
                  <Link to="/pendientes" className="flex items-center justify-center gap-1 h-12 text-[14px] font-bold tap" style={{ color: T.brand, background: T.surface }}>
                    Ver {vueltas.hoy.length - MAX_VUELTAS} vueltas más <ChevronRight size={16} />
                  </Link>
                )}
              </List>
            ) : (
              <div className="card px-4">
                <Empty icon={Check}>Nada en agenda ni vueltas para hoy. Si algo sale, anótalo arriba.</Empty>
              </div>
            )}
          </div>
        )}
      </section>

      <section>
        <SectionTitle right={verMas("/agenda", "Agenda")}>Mañana</SectionTitle>
        {eventosMañana.length + vueltasMañana.length === 0 ? (
          <p className="text-[15px]" style={{ color: T.dim }}>Nada anotado para mañana todavía.</p>
        ) : (
          <List>
            {eventosMañana.slice(0, 3).map((e) => (
              <EventRow key={e.id} ev={e} now={now} onOpen={() => editor.open("event", e.id)} />
            ))}
            {vueltasMañana.slice(0, 3).map((t) => (
              <TaskRow key={t.id} task={t} tasks={tasks} today={today} now={now} onOpen={() => editor.open("task", t.id)} />
            ))}
          </List>
        )}
      </section>

      {enProceso.length > 0 && (
        <section>
          <SectionTitle right={verMas("/contenido", "Todo")}>Contenido en marcha</SectionTitle>
          <List>
            {enProceso.map((c) => (
              <ContentRow key={c.id} item={c} content={content} today={today} now={now} onOpen={() => editor.open("content", c.id)} />
            ))}
          </List>
        </section>
      )}

      {editor.sheet}
    </div>
  );
}

// ---------- Portada ----------
function Portada({ now, today, finances, meta, dia, estado, prog, openCapture }) {
  const mes = resumenMes(finances.items, now.getFullYear(), now.getMonth());
  const entro = useCountUp(dia.ingresos);
  const salio = useCountUp(dia.gastos);
  const pct = meta > 0 ? Math.min(100, Math.round((dia.ingresos / meta) * 100)) : 0;
  const H = { text: "var(--hero-text)", dim: "var(--hero-dim)", box: "var(--hero-2)", green: "var(--hero-green)", red: "var(--hero-red)" };
  const metaCumplida = pct >= 100;

  return (
    <section
      className="relative overflow-hidden -mx-4 md:mx-0 md:mt-6 px-5 pb-5 rounded-b-[34px] md:rounded-[34px]"
      style={{ background: "var(--hero)", color: H.text, paddingTop: "max(16px, env(safe-area-inset-top, 0px))" }}
    >
      {/* Bogotá de noche detrás del saludo; se funde con el negro antes de la plata */}
      <Photo src="/assets/photos/hero-bogota.jpg" position="center 62%" className="bottom-auto h-[330px] md:h-[300px]" fade="var(--hero)" moving />
      <div className="relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Logo size={40} />
            <span className="text-[17px] font-extrabold">MeraPela</span>
          </div>
          <Link to="/perfil" aria-label="Mi perfil" className="w-11 h-11 rounded-full flex items-center justify-center tap md:hidden" style={{ background: "rgba(15,15,17,0.45)", backdropFilter: "blur(6px)" }}>
            <User size={19} color={H.dim} />
          </Link>
        </div>

        <div className="mt-12 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[14px] font-semibold" style={{ color: H.dim }}>{cap(formatLargo(today))}</p>
            <h1 className="text-[32px] font-extrabold leading-[1.05]" style={{ letterSpacing: "-0.03em" }}>
              {saludo(now)},<br />
              Mera
            </h1>
            <p className="mt-2 text-[14px] font-semibold" style={{ color: H.dim }}>{estado}</p>
          </div>
          <div className="flex flex-col items-center gap-1" aria-label={`Tu día va al ${prog.pct}%`}>
            <Ring pct={prog.pct} size={96} stroke={8} track="rgba(243,241,236,0.18)" color={prog.pct === 100 ? "#3EE08A" : "#FF5A5F"}>
              <span className="text-[20px] font-extrabold leading-none">{prog.pct}%</span>
              <span className="text-[11px] font-bold mt-0.5" style={{ color: H.dim }}>{prog.hechas}/{prog.total}</span>
            </Ring>
            <span className="text-[11px] font-bold" style={{ color: H.dim }}>Tu día</span>
          </div>
        </div>

        {/* Plata del día */}
        <Link to="/plata" aria-label="Ver plata" className="block mt-5 tap">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-[22px] p-3.5" style={{ background: H.box, backdropFilter: "blur(8px)" }}>
              <p className="flex items-center gap-1.5 text-[13px] font-bold" style={{ color: H.dim }}>
                <span className="w-6 h-6 rounded-full flex items-center justify-center" style={{ background: H.green }}>
                  <IconEntro size={15} color="#0F2A1B" />
                </span>
                Entró hoy
              </p>
              <p className="mt-1.5 text-[25px] font-extrabold leading-none" style={{ color: H.green, letterSpacing: "-0.02em" }}>{formatPesos(entro)}</p>
            </div>
            <div className="rounded-[22px] p-3.5" style={{ background: H.box, backdropFilter: "blur(8px)" }}>
              <p className="flex items-center gap-1.5 text-[13px] font-bold" style={{ color: H.dim }}>
                <span className="w-6 h-6 rounded-full flex items-center justify-center" style={{ background: H.red }}>
                  <IconSalio size={15} color="#3A0D10" />
                </span>
                Salió hoy
              </p>
              <p className="mt-1.5 text-[25px] font-extrabold leading-none" style={{ color: H.text, letterSpacing: "-0.02em" }}>{formatPesos(salio)}</p>
            </div>
          </div>
          <div className={`relative mt-3.5 h-2.5 rounded-full overflow-hidden ${metaCumplida ? "sheen" : ""}`} style={{ background: H.box }}>
            <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${pct}%`, background: H.green }} />
          </div>
          <div className="mt-1.5 flex justify-between gap-3 text-[13px] font-semibold" style={{ color: H.dim }}>
            <span style={{ color: metaCumplida ? H.green : H.dim }}>{metaCumplida ? "¡Meta del día cumplida!" : `Meta ${formatPesos(meta)} · ${pct}%`}</span>
            <span className="flex items-center gap-0.5 whitespace-nowrap" style={{ color: H.text }}>
              Mes: {formatPesos(mes.disponible)} <ChevronRight size={15} />
            </span>
          </div>
        </Link>
        {finances.status === "error" && <p className="mt-2 text-[13px] font-semibold" style={{ color: H.red }}>No se pudo cargar la plata. Entra a Plata para reintentar.</p>}

        {/* Botones rápidos */}
        {openCapture && (
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button onClick={() => openCapture({ kind: "ingreso" })} className="h-[52px] rounded-[18px] flex items-center justify-center gap-2 text-[15px] font-extrabold tap" style={{ background: H.green, color: "#0F2A1B", boxShadow: "0 8px 22px rgba(62,224,138,0.28)" }}>
              <Plus size={19} strokeWidth={2.8} /> Entró plata
            </button>
            <button onClick={() => openCapture({ kind: "salida" })} className="h-[52px] rounded-[18px] flex items-center justify-center gap-2 text-[15px] font-extrabold tap" style={{ background: H.box, color: H.text, backdropFilter: "blur(8px)" }}>
              <Minus size={19} strokeWidth={2.8} /> Gasté
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

// ---------- Hábito ----------
function HabitButton({ habit, habits }) {
  const [err, setErr] = useState(false);
  const hecho = habits.hecho(habit.key);
  const racha = habits.racha(habit.key);
  const toggle = async (e) => {
    setErr(false);
    if (!hecho) {
      vibrar(18);
      confetiDesde(e.currentTarget, { cantidad: 34, fuerza: 0.6 });
    }
    try {
      await habits.toggle(habit.key);
    } catch (er) {
      console.error(er);
      setErr(true);
    }
  };
  return (
    <button
      onClick={toggle}
      aria-pressed={hecho}
      aria-label={`${habit.label}: ${hecho ? "hecho hoy, toca para desmarcar" : "toca para marcar como hecho hoy"}`}
      className="h-[64px] pl-2.5 pr-3.5 rounded-[22px] flex items-center gap-2.5 text-left tap"
      style={{ background: hecho ? T.green : T.surface, border: `1.5px solid ${hecho ? "transparent" : err ? T.brand : T.line}`, boxShadow: hecho ? "0 8px 20px color-mix(in srgb, var(--green) 30%, transparent)" : "var(--shadow)" }}
    >
      <span className="w-11 h-11 rounded-full flex items-center justify-center shrink-0" style={{ background: hecho ? "rgba(255,255,255,0.25)" : T.surface2 }}>
        {hecho ? <Check size={21} color="#fff" strokeWidth={3} className="pop-in" /> : <span className="w-5 h-5 rounded-full" style={{ border: `2px solid ${T.faint}` }} />}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-[15px] font-extrabold" style={{ color: hecho ? "#fff" : T.text }}>{habit.label}</span>
        <span className="block text-[12px] font-semibold whitespace-nowrap overflow-hidden text-ellipsis" style={{ color: hecho ? "rgba(255,255,255,0.85)" : err ? T.brand : T.dim }}>
          {err ? "No se guardó" : hecho ? "¡Hecho!" : "Pendiente"}
        </span>
      </span>
      {racha > 0 && (
        <span className="flex items-center gap-0.5 text-[14px] font-extrabold" style={{ color: hecho ? "#fff" : T.orange }} title={`Racha de ${racha} días`}>
          <Flame size={16} className="flicker" /> {racha}
        </span>
      )}
    </button>
  );
}
