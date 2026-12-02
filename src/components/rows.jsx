// Filas de las listas. Tocar la fila abre su hoja para editar o borrar;
// los botones de la fila (check, avanzar) hacen su acción directa.

import { ArrowRight, ArrowDownLeft, ArrowUpRight, ChevronRight } from "lucide-react";
import { T, LEVEL_META, STAGES, STAGE_LABEL, STAGE_COLOR } from "../lib/tokens.js";
import { diffDays, formatRelativo } from "../lib/date.js";
import { formatPesos } from "../lib/text.js";
import { attempt } from "../lib/toast.js";
import { vibrar } from "../lib/fx.js";
import { CheckButton, PlatformPill, Badge } from "./ui.jsx";

function Row({ onOpen, label, children }) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}
      className="flex items-center gap-3 px-4 min-h-[62px] py-2 cursor-pointer tap"
      style={{ background: T.surface }}
    >
      {children}
    </div>
  );
}

export function dueLabel(due, today, now) {
  if (!due) return null;
  const d = diffDays(today, due);
  if (d < 0) return { text: d === -1 ? "Venció ayer" : `Venció ${formatRelativo(due, now).toLowerCase()}`, color: T.brand };
  if (d === 0) return { text: "Hoy", color: T.green };
  return { text: formatRelativo(due, now), color: T.dim };
}

// ---------- Vuelta ----------
export function TaskRow({ task, tasks, today, now, onOpen }) {
  const level = LEVEL_META[task.level] || LEVEL_META.normal;
  const due = dueLabel(task.due, today, now);
  const showLevel = !task.completed && task.level !== "normal";
  return (
    <Row onOpen={onOpen} label={`Editar vuelta: ${task.title}`}>
      <CheckButton done={task.completed} onClick={() => attempt(() => tasks.toggle(task.id))} />
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-semibold leading-snug break-words transition-colors" style={{ color: task.completed ? T.faint : T.text, textDecoration: task.completed ? "line-through" : "none" }}>
          {task.title}
        </p>
        {(due || showLevel) && (
          <div className="flex items-center gap-2 mt-1">
            {showLevel && <Badge color={level.color}>{level.label}</Badge>}
            {due && <span className="text-[13px] font-semibold" style={{ color: due.color }}>{due.text}</span>}
          </div>
        )}
      </div>
      <ChevronRight size={18} color={T.faint} className="shrink-0" />
    </Row>
  );
}

// ---------- Evento ----------
export const EVENT_TYPES = [
  { value: "stream", label: "Stream", color: T.brand },
  { value: "record", label: "Grabación", color: T.orange },
  { value: "meet", label: "Cita", color: T.blue },
  { value: "life", label: "Personal", color: T.green },
];
const ET = Object.fromEntries(EVENT_TYPES.map((e) => [e.value, e]));

export function EventRow({ ev, now, showDate = false, onOpen }) {
  const sinHora = ev.time === "Por definir";
  const tipo = ET[ev.type] || ET.life;
  return (
    <Row onOpen={onOpen} label={`Editar evento: ${ev.title}`}>
      <div className="w-[76px] shrink-0">
        <p className="text-[15px] font-bold leading-tight whitespace-nowrap" style={{ color: sinHora ? T.faint : T.text }}>{sinHora ? "Sin hora" : ev.time.replace(/^En la /i, "")}</p>
        {showDate && <p className="text-[12px] font-semibold" style={{ color: T.dim }}>{formatRelativo(ev.date, now)}</p>}
      </div>
      <span className="w-1 self-stretch my-1 rounded-full shrink-0" style={{ background: tipo.color }} />
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-semibold leading-snug break-words" style={{ color: T.text }}>{ev.title}</p>
        <p className="text-[13px] font-semibold" style={{ color: tipo.color }}>{tipo.label}</p>
      </div>
      <ChevronRight size={18} color={T.faint} className="shrink-0" />
    </Row>
  );
}

// ---------- Movimiento de plata ----------
export const kindOf = (f) => (f.type === "ingreso" ? "ingreso" : f.category === "hormiga" ? "hormiga" : "gasto");
export const KIND_META = {
  ingreso: { label: "Ingreso", color: T.green, soft: T.greenSoft },
  gasto: { label: "Gasto", color: T.text, soft: T.surface2 },
  hormiga: { label: "Hormiga", color: T.orange, soft: T.orangeSoft },
};

export function MoneyRow({ item, onOpen }) {
  const kind = kindOf(item);
  const meta = KIND_META[kind];
  const Icon = kind === "ingreso" ? ArrowDownLeft : ArrowUpRight;
  return (
    <Row onOpen={onOpen} label={`Editar movimiento: ${item.desc}`}>
      <span className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: meta.soft }}>
        <Icon size={18} color={kind === "gasto" ? T.dim : meta.color} strokeWidth={2.4} />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-semibold leading-snug break-words" style={{ color: T.text }}>{item.desc || meta.label}</p>
        <p className="text-[13px] font-semibold" style={{ color: kind === "gasto" ? T.dim : meta.color }}>{meta.label}</p>
      </div>
      <p className="shrink-0 text-[16px] font-extrabold" style={{ color: kind === "ingreso" ? T.green : T.text }}>
        {kind === "ingreso" ? "+" : "−"}
        {formatPesos(item.amount)}
      </p>
    </Row>
  );
}

// ---------- Pieza de contenido ----------
export function ContentRow({ item, content, today, now, onOpen }) {
  const i = STAGES.indexOf(item.stage);
  const next = i >= 0 && i < STAGES.length - 1 ? STAGES[i + 1] : null;
  const due = dueLabel(item.due, today, now);
  return (
    <Row onOpen={onOpen} label={`Editar pieza: ${item.title}`}>
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-semibold leading-snug break-words" style={{ color: T.text }}>{item.title}</p>
        <div className="flex items-center gap-2.5 mt-1 flex-wrap">
          <Badge color={STAGE_COLOR[item.stage]}>{STAGE_LABEL[item.stage] || item.stage}</Badge>
          <PlatformPill platform={item.platform} />
          {due && <span className="text-[13px] font-semibold" style={{ color: due.color }}>{due.text}</span>}
        </div>
      </div>
      {next && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            vibrar(10);
            attempt(() => content.advance(item.id));
          }}
          aria-label={`Pasar a ${STAGE_LABEL[next]}`}
          className="h-11 pl-3 pr-3.5 rounded-full flex items-center gap-1.5 shrink-0 tap text-[13px] font-bold"
          style={{ background: T.surface2, color: T.text }}
        >
          {STAGE_LABEL[next]} <ArrowRight size={15} strokeWidth={2.4} />
        </button>
      )}
    </Row>
  );
}

// ---------- Idea ----------
export const POT_COLOR = { "Por evaluar": T.faint, Bajo: T.dim, Medio: T.orange, Alto: T.green };
export function IdeaRow({ idea, onOpen }) {
  return (
    <Row onOpen={onOpen} label={`Editar idea: ${idea.title}`}>
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-semibold leading-snug break-words" style={{ color: T.text }}>{idea.title}</p>
        <div className="flex items-center gap-2.5 mt-1 flex-wrap">
          {idea.potential !== "Por evaluar" && <Badge color={POT_COLOR[idea.potential]}>Potencial {idea.potential.toLowerCase()}</Badge>}
          {idea.platform !== "Sin definir" && <PlatformPill platform={idea.platform} />}
        </div>
      </div>
      <ChevronRight size={18} color={T.faint} className="shrink-0" />
    </Row>
  );
}
