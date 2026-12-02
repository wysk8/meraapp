// PLATA — cuánto entra, cuánto sale y en qué se va, mes a mes.

import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { ChevronLeft, ChevronRight, Pencil, Receipt, Plus, Minus } from "lucide-react";
import { T } from "../lib/tokens.js";
import { useData } from "../data/DataProvider.jsx";
import { resumenMes, resumenDia, byDay } from "../lib/selectors.js";
import { nombreMes, formatRelativo } from "../lib/date.js";
import { formatPesos } from "../lib/text.js";
import { parseAmount } from "../lib/money.js";
import { useCountUp } from "../hooks/useCountUp.js";
import { IconPlata } from "../components/icons.jsx";
import Ring from "../components/Ring.jsx";
import { MoneyRow } from "../components/rows.jsx";
import { useEditor } from "../components/sheets.jsx";
import { PageHeader, SectionTitle, Empty, CollectionState, List, Button, TextInput } from "../components/ui.jsx";

const cap = (s) => s.replace(/^./, (c) => c.toUpperCase());

export default function Plata() {
  const { finances, settings, now, today } = useData();
  const { openCapture } = useOutletContext() || {};
  const editor = useEditor();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const esActual = ym.y === now.getFullYear() && ym.m === now.getMonth();
  const mes = resumenMes(finances.items, ym.y, ym.m);
  const dia = resumenDia(finances.items, today);
  const disponible = useCountUp(mes.disponible);

  const mover = (delta) =>
    setYm(({ y, m }) => {
      const d = new Date(y, m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  return (
    <div className="flex flex-col gap-5 rise">
      <PageHeader title="Plata" subtitle="Lo que entra, lo que sale y los gastos hormiga." icon={IconPlata} color={T.green} photo="/assets/photos/plata.jpg" photoPosition="center 45%" />

      {openCapture && (
        <div className="grid grid-cols-2 gap-2.5">
          <Button onClick={() => openCapture({ kind: "ingreso" })} style={{ background: T.green, color: "#fff", boxShadow: "0 8px 20px color-mix(in srgb, var(--green) 28%, transparent)" }}>
            <Plus size={19} strokeWidth={2.8} /> Entró plata
          </Button>
          <Button variant="soft" onClick={() => openCapture({ kind: "salida" })}>
            <Minus size={19} strokeWidth={2.8} /> Gasté
          </Button>
        </div>
      )}

      <CollectionState coll={finances} what="la plata">
        <section className="card p-4">
          <div className="flex items-center justify-between -mx-1">
            <button onClick={() => mover(-1)} aria-label="Mes anterior" className="w-11 h-11 flex items-center justify-center rounded-full tap" style={{ background: T.surface2 }}>
              <ChevronLeft size={20} color="var(--dim)" />
            </button>
            <p className="text-[16px] font-bold" style={{ color: T.text }}>{cap(nombreMes(ym.y, ym.m))}</p>
            <button onClick={() => mover(1)} disabled={esActual} aria-label="Mes siguiente" className="w-11 h-11 flex items-center justify-center rounded-full tap" style={{ background: T.surface2, opacity: esActual ? 0.35 : 1 }}>
              <ChevronRight size={20} color="var(--dim)" />
            </button>
          </div>
          <p className="mt-4 text-[14px] font-bold" style={{ color: T.dim }}>Disponible del mes</p>
          <p className="text-[42px] font-extrabold leading-none mt-1" style={{ color: mes.disponible < 0 ? T.brand : T.text, letterSpacing: "-0.035em" }}>{formatPesos(disponible)}</p>
          <div className="grid grid-cols-3 gap-2 mt-4">
            <Stat label="Entró" value={mes.totalIngresos} color={T.green} />
            <Stat label="Salió" value={mes.totalGastos} color={T.text} />
            <Stat label="Hormiga" value={mes.totalHormiga} color={T.orange} />
          </div>
        </section>

        {esActual && <MetaDia ingresosHoy={dia.ingresos} settings={settings} />}

        <section className="flex flex-col gap-4">
          <SectionTitle className="!mb-0">Movimientos</SectionTitle>
          {mes.items.length === 0 && (
            <div className="card px-4">
              <Empty icon={Receipt}>{esActual ? "Todavía no hay movimientos este mes. Anota el primero arriba." : "No hay movimientos en este mes."}</Empty>
            </div>
          )}
          {byDay(mes.items).map((grp) => (
            <div key={grp.date || "sin"}>
              <p className="text-[14px] font-bold mb-2" style={{ color: T.dim }}>{grp.date ? formatRelativo(grp.date, now) : "Sin fecha"}</p>
              <List>
                {grp.items.map((f) => (
                  <MoneyRow key={f.id} item={f} onOpen={() => editor.open("money", f.id)} />
                ))}
              </List>
            </div>
          ))}
        </section>
      </CollectionState>

      {editor.sheet}
    </div>
  );
}

function Stat({ label, value, color }) {
  return (
    <div className="rounded-2xl px-3 py-2.5 min-w-0" style={{ background: T.surface2 }}>
      <p className="text-[12px] font-semibold" style={{ color: T.dim }}>{label}</p>
      <p className="text-[14px] font-extrabold truncate" style={{ color }}>{formatPesos(value)}</p>
    </div>
  );
}

function MetaDia({ ingresosHoy, settings }) {
  const meta = settings.metaDinero;
  const [editando, setEditando] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const pct = meta > 0 ? Math.min(100, Math.round((ingresosHoy / meta) * 100)) : 0;

  const guardar = async () => {
    const p = parseAmount(draft);
    if (!p) return setError("Escribe un valor, ej: 150000 o 150 mil");
    try {
      await settings.set("meta_dinero_dia", p.amount);
      setEditando(false);
      setError("");
    } catch (e) {
      console.error(e);
      setError("No se pudo guardar. Intenta otra vez.");
    }
  };

  return (
    <section className="card p-4">
      <div className="flex items-center justify-between">
        <p className="text-[14px] font-bold" style={{ color: T.dim }}>Meta de hoy</p>
        {!editando && (
          <button
            onClick={() => {
              setDraft(String(meta));
              setEditando(true);
            }}
            className="flex items-center gap-1.5 h-10 px-3 -mr-2 rounded-full text-[13px] font-bold tap"
            style={{ color: T.text, background: T.surface2 }}
          >
            <Pencil size={14} /> Cambiar
          </button>
        )}
      </div>
      {editando ? (
        <div className="mt-3 flex flex-col gap-2.5">
          <TextInput value={draft} onChange={setDraft} onKeyDown={(e) => e.key === "Enter" && guardar()} inputMode="numeric" autoFocus aria-label="Meta diaria" />
          <div className="flex gap-2">
            <Button onClick={guardar} className="flex-1">Guardar</Button>
            <Button variant="soft" onClick={() => setEditando(false)}>Cancelar</Button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex items-center gap-4">
          <Ring pct={pct} size={78} stroke={8} color="var(--green)" track="var(--surface-2)">
            <span className="text-[17px] font-extrabold" style={{ color: T.text }}>{pct}%</span>
          </Ring>
          <p style={{ color: T.text }}>
            <span className="block text-[26px] font-extrabold leading-tight">{formatPesos(ingresosHoy)}</span>
            <span className="text-[15px] font-medium" style={{ color: T.dim }}>de {formatPesos(meta)}</span>
          </p>
        </div>
      )}
      {error && <p className="mt-2 text-[13px] font-semibold" style={{ color: T.brand }}>{error}</p>}
    </section>
  );
}
