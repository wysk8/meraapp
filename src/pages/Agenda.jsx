// AGENDA — citas, grabaciones y streams con día y hora.

import { useState } from "react";
import { ChevronDown, Coffee } from "lucide-react";
import { T } from "../lib/tokens.js";
import { useData } from "../data/DataProvider.jsx";
import { groupEvents, byDay } from "../lib/selectors.js";
import { formatLargo, formatRelativo } from "../lib/date.js";
import CaptureBox from "../components/CaptureBox.jsx";
import { IconAgenda } from "../components/icons.jsx";
import { EventRow } from "../components/rows.jsx";
import { useEditor } from "../components/sheets.jsx";
import { PageHeader, SectionTitle, Empty, CollectionState, List } from "../components/ui.jsx";

const cap = (s) => s.replace(/^./, (c) => c.toUpperCase());

export default function Agenda() {
  const { events, today, now } = useData();
  const editor = useEditor();
  const g = groupEvents(events.items, today);
  const [verPasados, setVerPasados] = useState(false);
  const row = (e) => <EventRow key={e.id} ev={e} now={now} onOpen={() => editor.open("event", e.id)} />;

  return (
    <div className="flex flex-col gap-6 rise">
      <PageHeader title="Agenda" subtitle={cap(formatLargo(today))} icon={IconAgenda} color={T.blue} photo="/assets/photos/streaming.jpg" photoPosition="center 40%" />

      <CaptureBox forced="agenda" placeholder="Ej: grabar con Andrés mañana 3pm" hint="Entiende «mañana», «el viernes», «12 de noviembre», «3pm», «a las 4 de la tarde», «esta noche»." />

      <CollectionState coll={events} what="la agenda">
        <section>
          <SectionTitle>Hoy</SectionTitle>
          {g.hoy.length ? <List>{g.hoy.map(row)}</List> : <div className="card px-4"><Empty icon={Coffee}>Nada agendado para hoy.</Empty></div>}
        </section>

        <section className="flex flex-col gap-4">
          <SectionTitle className="!mb-0">Próximos</SectionTitle>
          {g.proximos.length === 0 && <p className="text-[15px] -mt-2" style={{ color: T.dim }}>Nada más adelante todavía.</p>}
          {byDay(g.proximos).map((grp) => (
            <div key={grp.date}>
              <p className="text-[14px] font-bold mb-2" style={{ color: T.dim }}>
                {["Mañana", "Pasado mañana"].includes(formatRelativo(grp.date, now)) ? `${formatRelativo(grp.date, now)} · ${formatLargo(grp.date)}` : cap(formatLargo(grp.date))}
              </p>
              <List>{grp.items.map(row)}</List>
            </div>
          ))}
        </section>

        {g.pasados.length > 0 && (
          <section>
            <button onClick={() => setVerPasados((v) => !v)} className="flex items-center gap-1.5 h-11 tap text-[15px] font-bold" style={{ color: T.dim }} aria-expanded={verPasados}>
              <ChevronDown size={18} style={{ transform: verPasados ? "rotate(180deg)" : "none", transition: "transform 150ms" }} />
              Pasados ({g.pasados.length})
            </button>
            {verPasados && (
              <div className="flex flex-col gap-4 mt-2 opacity-80 fade-in">
                {byDay(g.pasados).map((grp) => (
                  <div key={grp.date}>
                    <p className="text-[14px] font-bold mb-2" style={{ color: T.faint }}>{cap(formatLargo(grp.date))}</p>
                    <List>{grp.items.map(row)}</List>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </CollectionState>

      {editor.sheet}
    </div>
  );
}
