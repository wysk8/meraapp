// Hojas para editar cualquier cosa: tocas la fila y se abre aquí.
// Uso en una pantalla:
//   const editor = useEditor();
//   <TaskRow ... onOpen={() => editor.open("task", t.id)} />
//   {editor.sheet}

import { useEffect, useState } from "react";
import { Trash2, ArrowRight, Check } from "lucide-react";
import { T, LEVELS, LEVEL_META, PLATFORMS, PLATFORM_COLOR, IDEA_PLATFORMS, STAGES, STAGE_LABEL, STAGE_COLOR, POTENCIALES } from "../lib/tokens.js";
import { useData } from "../data/DataProvider.jsx";
import { addDays, parseISODate, toISO, timeTo24, timeFrom24, formatLargo } from "../lib/date.js";
import { parseAmount } from "../lib/money.js";
import { toast } from "../lib/toast.js";
import { Sheet, Field, TextInput, Chip, ChipRow, Button } from "./ui.jsx";
import { EVENT_TYPES, KIND_META, kindOf, POT_COLOR } from "./rows.jsx";

export function useEditor() {
  const [edit, setEdit] = useState(null);
  return {
    open: (kind, id) => setEdit({ kind, id }),
    close: () => setEdit(null),
    sheet: edit ? <EditorSheet key={`${edit.kind}:${edit.id}`} edit={edit} onClose={() => setEdit(null)} /> : null,
  };
}

const LISTS = { task: "tasks", event: "events", money: "finances", content: "content", idea: "ideas" };
const NOUN = { task: "Vuelta", event: "Evento", money: "Movimiento", content: "Pieza", idea: "Idea" };
const FEM = { task: true, event: false, money: false, content: true, idea: true };

function EditorSheet({ edit, onClose }) {
  const data = useData();
  const api = data[LISTS[edit.kind]];
  const item = api.items.find((x) => x.id === edit.id);
  const [draft, setDraft] = useState(item || {});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Si el ítem desaparece (p. ej. se borró en otra parte), se cierra.
  useEffect(() => {
    if (!item) onClose();
  }, [item, onClose]);
  if (!item) return null;

  const set = (patch) => {
    setDraft((d) => ({ ...d, ...patch }));
    setError("");
  };

  const save = async (patch) => {
    if (!patch) {
      setError(edit.kind === "money" ? "Falta el valor. Ej: 5000" : "Falta escribir el título.");
      return;
    }
    setSaving(true);
    try {
      await api.update(item.id, patch);
      onClose();
    } catch (e) {
      console.error(e);
      setError("No se pudo guardar. Revisa la conexión e intenta otra vez.");
      setSaving(false);
    }
  };

  const borrar = () => {
    const undo = api.remove(item.id);
    onClose();
    toast(`${NOUN[edit.kind]} ${FEM[edit.kind] ? "borrada" : "borrado"}`, { action: "Deshacer", onAction: undo });
  };

  const props = { item, draft, set, data, onClose, setError };
  const Body = { task: TaskForm, event: EventForm, money: MoneyForm, content: ContentForm, idea: IdeaForm }[edit.kind];
  const patch = toPatch[edit.kind](draft);

  return (
    <Sheet
      open
      onClose={onClose}
      title={`Editar ${NOUN[edit.kind].toLowerCase()}`}
      footer={
        <>
          {error && <p className="text-[14px] font-semibold" style={{ color: T.brand }} role="alert">{error}</p>}
          <Button full disabled={saving} onClick={() => save(patch)}>
            <Check size={18} strokeWidth={2.6} /> {saving ? "Guardando…" : "Guardar"}
          </Button>
          <Button full variant="danger" onClick={borrar}>
            <Trash2 size={17} /> Borrar
          </Button>
        </>
      }
    >
      <Body {...props} />
    </Sheet>
  );
}

// Convierte el borrador en los cambios a guardar (o null si algo falta).
const toPatch = {
  task: (d) => (d.title?.trim() ? { title: d.title.trim(), due: d.due || null, level: d.level, completed: d.completed } : null),
  event: (d) => (d.title?.trim() && d.date ? { title: d.title.trim(), date: d.date, time: d.time || "Por definir", type: d.type } : null),
  money: (d) => {
    const amount = typeof d.amountText === "string" ? parseAmount(d.amountText)?.amount : d.amount;
    if (!amount) return null;
    return { desc: (d.desc || "").trim() || KIND_META[d.kind || kindOf(d)].label, amount, kind: d.kind || kindOf(d), date: d.date };
  },
  content: (d) => (d.title?.trim() ? { title: d.title.trim(), platform: d.platform, stage: d.stage, due: d.due || null } : null),
  idea: (d) => (d.title?.trim() ? { title: d.title.trim(), platform: d.platform, potential: d.potential } : null),
};

// ---------- Fecha ----------
function DateField({ label = "Fecha", value, onChange, today, allowNone = true }) {
  const mañana = toISO(addDays(parseISODate(today), 1));
  const otra = value && value !== today && value !== mañana;
  return (
    <Field label={label}>
      <div className="flex flex-col gap-2">
        <ChipRow>
          <Chip active={value === today} onClick={() => onChange(today)}>Hoy</Chip>
          <Chip active={value === mañana} onClick={() => onChange(mañana)}>Mañana</Chip>
          {allowNone && <Chip active={!value} onClick={() => onChange(null)}>Sin fecha</Chip>}
        </ChipRow>
        <input
          type="date"
          aria-label="Elegir otra fecha"
          value={value || ""}
          onChange={(e) => onChange(e.target.value || (allowNone ? null : today))}
          className="h-12 px-4 rounded-2xl outline-none w-full"
          style={{ background: T.surface2, color: otra ? T.text : T.dim, fontSize: 16 }}
        />
        {value && <span className="text-[13px] font-semibold" style={{ color: T.dim }}>{formatLargo(value).replace(/^./, (c) => c.toUpperCase())}</span>}
      </div>
    </Field>
  );
}

// ---------- Formularios ----------
function TaskForm({ draft, set, data }) {
  return (
    <>
      <Field label="Qué hay que hacer">
        <TextInput value={draft.title || ""} onChange={(v) => set({ title: v })} aria-label="Título" />
      </Field>
      <DateField value={draft.due} onChange={(due) => set({ due })} today={data.today} />
      <Field label="Qué tan importante">
        <ChipRow>
          {LEVELS.map((l) => (
            <Chip key={l} active={draft.level === l} color={LEVEL_META[l].color} onClick={() => set({ level: l })}>
              {LEVEL_META[l].label}
            </Chip>
          ))}
        </ChipRow>
      </Field>
      <Button variant="soft" full onClick={() => set({ completed: !draft.completed })} aria-pressed={draft.completed}>
        <Check size={18} color={draft.completed ? "var(--green)" : "currentColor"} strokeWidth={2.6} />
        {draft.completed ? "Hecha · toca para reabrir" : "Marcar como hecha"}
      </Button>
    </>
  );
}

function EventForm({ draft, set, data }) {
  const t24 = timeTo24(draft.time);
  const sinHora = !draft.time || draft.time === "Por definir";
  return (
    <>
      <Field label="Qué es">
        <TextInput value={draft.title || ""} onChange={(v) => set({ title: v })} aria-label="Título" />
      </Field>
      <DateField value={draft.date} onChange={(date) => set({ date: date || data.today })} today={data.today} allowNone={false} />
      <Field label="Hora">
        <div className="flex gap-2 items-center">
          <input
            type="time"
            aria-label="Hora del evento"
            value={t24}
            onChange={(e) => set({ time: timeFrom24(e.target.value) || "Por definir" })}
            className="h-12 px-4 rounded-2xl outline-none flex-1 min-w-0"
            style={{ background: T.surface2, color: T.text, fontSize: 16 }}
          />
          <Chip active={sinHora} onClick={() => set({ time: "Por definir" })}>Sin hora</Chip>
        </div>
        {!t24 && !sinHora && <span className="text-[13px] font-semibold" style={{ color: T.dim }}>{draft.time}</span>}
      </Field>
      <Field label="Tipo">
        <ChipRow>
          {EVENT_TYPES.map((t) => (
            <Chip key={t.value} active={draft.type === t.value} color={t.color} onClick={() => set({ type: t.value })}>
              {t.label}
            </Chip>
          ))}
        </ChipRow>
      </Field>
    </>
  );
}

function MoneyForm({ item, draft, set, data }) {
  const kind = draft.kind || kindOf(item);
  const amountText = draft.amountText ?? String(item.amount || "");
  const parsed = parseAmount(amountText);
  return (
    <>
      <Field label="Tipo">
        <ChipRow>
          {["hormiga", "gasto", "ingreso"].map((k) => (
            <Chip key={k} active={kind === k} color={k === "ingreso" ? T.green : k === "hormiga" ? T.orange : T.text} onClick={() => set({ kind: k })}>
              {KIND_META[k].label}
            </Chip>
          ))}
        </ChipRow>
      </Field>
      <Field label="Valor">
        <TextInput value={amountText} onChange={(v) => set({ amountText: v })} inputMode="numeric" aria-label="Valor en pesos" placeholder="Ej: 5000" />
        <span className="text-[13px] font-semibold" style={{ color: parsed ? T.dim : T.brand }}>
          {parsed ? `$${parsed.amount.toLocaleString("es-CO")}` : "Escribe un valor"}
        </span>
      </Field>
      <Field label="En qué">
        <TextInput value={draft.desc || ""} onChange={(v) => set({ desc: v })} aria-label="Descripción" />
      </Field>
      <DateField value={draft.date} onChange={(date) => set({ date: date || data.today })} today={data.today} allowNone={false} />
    </>
  );
}

function ContentForm({ draft, set, data }) {
  return (
    <>
      <Field label="De qué es la pieza">
        <TextInput value={draft.title || ""} onChange={(v) => set({ title: v })} aria-label="Título" />
      </Field>
      <Field label="Red">
        <ChipRow>
          {PLATFORMS.map((p) => (
            <Chip key={p} active={draft.platform === p} dot={PLATFORM_COLOR[p]} onClick={() => set({ platform: p })}>
              {p === "Sin definir" ? "Sin red" : p}
            </Chip>
          ))}
        </ChipRow>
      </Field>
      <Field label="Etapa">
        <ChipRow>
          {STAGES.map((s) => (
            <Chip key={s} active={draft.stage === s} color={STAGE_COLOR[s]} onClick={() => set({ stage: s })}>
              {STAGE_LABEL[s]}
            </Chip>
          ))}
        </ChipRow>
      </Field>
      <DateField label="Para cuándo" value={draft.due} onChange={(due) => set({ due })} today={data.today} />
    </>
  );
}

function IdeaForm({ item, draft, set, data, onClose, setError }) {
  const [busy, setBusy] = useState(false);
  const pasar = async () => {
    setBusy(true);
    try {
      await data.ideas.toContent(item.id);
      onClose();
      toast("Pasó a Contenido · En proceso");
    } catch (e) {
      console.error(e);
      setError("No se pudo pasar a contenido. Revisa la conexión.");
      setBusy(false);
    }
  };
  return (
    <>
      <Field label="La idea">
        <TextInput value={draft.title || ""} onChange={(v) => set({ title: v })} aria-label="Título" />
      </Field>
      <Field label="Red">
        <ChipRow>
          {IDEA_PLATFORMS.map((p) => (
            <Chip key={p} active={draft.platform === p} dot={PLATFORM_COLOR[p]} onClick={() => set({ platform: p })}>
              {p === "Sin definir" ? "Sin red" : p}
            </Chip>
          ))}
        </ChipRow>
      </Field>
      <Field label="Potencial">
        <ChipRow>
          {POTENCIALES.map((p) => (
            <Chip key={p} active={draft.potential === p} color={POT_COLOR[p]} onClick={() => set({ potential: p })}>
              {p}
            </Chip>
          ))}
        </ChipRow>
      </Field>
      <Button variant="soft" full disabled={busy} onClick={pasar}>
        <ArrowRight size={18} strokeWidth={2.4} /> {busy ? "Pasando…" : "Pasar a contenido"}
      </Button>
    </>
  );
}
