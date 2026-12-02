// La captura única: una línea (escrita o dictada) que entiende si es una
// vuelta, una cita, plata, una idea o contenido. Antes de guardar muestra
// qué entendió, y con un toque se cambia el tipo.

import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mic, ArrowUp, CheckCircle2, Sparkles } from "lucide-react";
import { T } from "../lib/tokens.js";
import { classify, describe, TYPES, TYPE_LABEL, PLATA_KINDS, PLATA_LABEL, LIMITE_HORMIGA } from "../lib/classify.js";
import { useData } from "../data/DataProvider.jsx";
import { useSpeechToText } from "../hooks/useSpeechToText.js";
import { vibrar } from "../lib/fx.js";
import { Chip, ChipRow } from "./ui.jsx";
import { IconVueltas, IconAgenda, IconPlata, IconIdea, IconContenido } from "./icons.jsx";

export const ROUTE = { vuelta: "/pendientes", agenda: "/agenda", plata: "/plata", idea: "/contenido?tab=ideas", contenido: "/contenido" };
export const SAVED_IN = { vuelta: "Vueltas", agenda: "Agenda", plata: "Plata", idea: "Ideas", contenido: "Contenido" };
export const TYPE_ICON = { vuelta: IconVueltas, agenda: IconAgenda, plata: IconPlata, idea: IconIdea, contenido: IconContenido };
export const TYPE_COLOR = { vuelta: T.brand, agenda: T.blue, plata: T.green, idea: T.orange, contenido: T.orange };

const EJEMPLOS = ["papas 5000", "grabar mañana 3pm", "pagar arriendo el viernes", "idea: stream de terror"];

export default function CaptureBox({
  forced = null, // tipo fijo (en cada pantalla)
  initialKind = null, // "ingreso" | "salida": abre directo en Plata (salida = hormiga o gasto según el valor)
  placeholder = "¿Qué hay que anotar?",
  autoFocus = false,
  onSaved,
  examples = false,
  hint,
}) {
  const { saveCapture, now } = useData();
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [draft, setDraft] = useState("");
  const [typeOverride, setTypeOverride] = useState(null);
  const fijo = initialKind === "ingreso" ? "ingreso" : null;
  const [kindOverride, setKindOverride] = useState(fijo);
  const tipoFijo = forced || (initialKind ? "plata" : null);
  const [status, setStatus] = useState({ s: "idle" }); // idle | saving | saved | error
  const [focused, setFocused] = useState(false);
  const { listening, supported, deniedMsg, start, stop } = useSpeechToText((t) => setDraft(t));

  const result = useMemo(() => {
    if (!draft.trim()) return null;
    const r = classify(draft, { now, forced: tipoFijo || typeOverride, forcedPlata: kindOverride });
    // "Gasté": nunca se toma como ingreso aunque diga "pagaron"; hormiga o gasto según el valor.
    if (initialKind === "salida" && !kindOverride && r.type === "plata" && r.plata.kind === "ingreso") {
      r.plata = { ...r.plata, kind: r.plata.amount <= LIMITE_HORMIGA ? "hormiga" : "gasto" };
    }
    return r;
  }, [draft, now, tipoFijo, typeOverride, kindOverride, initialKind]);

  const reset = () => {
    setDraft("");
    setTypeOverride(null);
    setKindOverride(fijo);
  };

  const submit = async () => {
    if (!result || status.s === "saving") return;
    if (listening) stop();
    if (!result.valid) {
      vibrar(30);
      setStatus({ s: "error", msg: result.error });
      return;
    }
    setStatus({ s: "saving" });
    try {
      await saveCapture(result);
      vibrar(14);
      setStatus({ s: "saved", type: result.type, msg: describe(result, now) });
      reset();
      onSaved?.(result);
      setTimeout(() => setStatus((st) => (st.s === "saved" ? { s: "idle" } : st)), 3500);
    } catch (err) {
      console.error("No se pudo guardar:", err);
      setStatus({ s: "error", msg: "No se pudo guardar. Revisa la conexión e intenta otra vez; lo escrito sigue ahí." });
    }
  };

  const active = focused || draft || listening;
  const border = status.s === "error" ? T.brand : listening ? T.brand : active ? "var(--text)" : T.line;
  const Icon = result ? TYPE_ICON[result.type] : null;

  return (
    <div>
      <div className="flex items-center gap-1 pl-4 pr-1.5 rounded-[22px] transition-colors" style={{ background: T.surface, border: `1.5px solid ${border}`, minHeight: 60, boxShadow: "var(--shadow)" }}>
        <input
          ref={inputRef}
          value={draft}
          autoFocus={autoFocus}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => {
            setDraft(e.target.value);
            if (status.s === "error") setStatus({ s: "idle" });
            if (!e.target.value) {
              setTypeOverride(null);
              setKindOverride(fijo);
            }
          }}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder={listening ? "Te escucho…" : placeholder}
          aria-label="Anotar"
          enterKeyHint="send"
          autoComplete="off"
          className="flex-1 min-w-0 bg-transparent outline-none py-3 font-medium"
          style={{ color: T.text, fontSize: 16 }}
        />
        {supported && (
          <button
            onClick={() => {
              vibrar(10);
              listening ? stop() : start();
            }}
            aria-label={listening ? "Dejar de escuchar" : "Dictar por voz"}
            className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 tap"
            style={{ background: listening ? T.brandSoft : "transparent" }}
          >
            <Mic size={20} color={listening ? "var(--brand)" : "var(--dim)"} className={listening ? "pulse" : ""} />
          </button>
        )}
        <button
          onClick={submit}
          disabled={!draft.trim() || status.s === "saving"}
          aria-label="Guardar"
          className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 tap"
          style={{ background: draft.trim() ? T.brand : T.surface2 }}
        >
          {status.s === "saving" ? (
            <span className="text-xs font-bold" style={{ color: T.onBrand }}>…</span>
          ) : (
            <ArrowUp size={20} color={draft.trim() ? "#fff" : "var(--faint)"} strokeWidth={2.6} />
          )}
        </button>
      </div>

      {/* Qué entendió + cambiar tipo */}
      {result && (
        <div className="mt-3 flex flex-col gap-2.5 fade-in">
          <p className="flex items-center gap-2 text-[14px] font-semibold" style={{ color: result.valid ? T.text : T.orange }}>
            {Icon && <Icon size={19} filled color={result.valid ? TYPE_COLOR[result.type] : "var(--orange)"} />}
            {result.valid ? describe(result, now) : result.error}
          </p>
          {!tipoFijo && (
            <ChipRow>
              {TYPES.map((t) => (
                <Chip key={t} active={result.type === t} color={TYPE_COLOR[t]} onClick={() => setTypeOverride(t)}>
                  {TYPE_LABEL[t]}
                </Chip>
              ))}
            </ChipRow>
          )}
          {result.type === "plata" && (
            <ChipRow>
              {PLATA_KINDS.map((k) => (
                <Chip key={k} active={result.plata.kind === k} color={k === "ingreso" ? T.green : T.orange} onClick={() => setKindOverride(k)}>
                  {PLATA_LABEL[k]}
                </Chip>
              ))}
            </ChipRow>
          )}
        </div>
      )}

      {!result && status.s === "saved" && (
        <div className="mt-3 flex items-center gap-2 flex-wrap text-[14px] font-semibold pop-in" role="status" style={{ color: T.green }}>
          <CheckCircle2 size={17} /> Guardado · <span style={{ color: T.text }}>{status.msg}</span>
          {!forced && !initialKind && (
            <button onClick={() => navigate(ROUTE[status.type])} className="h-9 px-3 rounded-full tap text-[13px] font-bold" style={{ background: T.surface2, color: T.text }}>
              Ver en {SAVED_IN[status.type]}
            </button>
          )}
        </div>
      )}
      {status.s === "error" && (
        <p className="mt-2.5 text-[14px] font-semibold" style={{ color: T.brand }} role="alert">{status.msg}</p>
      )}
      {!result && status.s === "idle" && (deniedMsg || hint) && (
        <p className="mt-2.5 text-[13px]" style={{ color: T.dim }}>{deniedMsg || hint}</p>
      )}
      {!result && status.s === "idle" && examples && !deniedMsg && (
        <div className="mt-3">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold mb-2" style={{ color: T.dim }}>
            <Sparkles size={14} /> Prueba con:
          </p>
          <ChipRow>
            {EJEMPLOS.map((e) => (
              <Chip
                key={e}
                onClick={() => {
                  setDraft(e);
                  inputRef.current?.focus();
                }}
              >
                {e}
              </Chip>
            ))}
          </ChipRow>
        </div>
      )}
    </div>
  );
}
