// VUELTAS — lo que hay que hacer. Ruta /pendientes (se conserva la de siempre).

import { useState } from "react";
import { PartyPopper, CalendarClock, ListChecks, Trash2 } from "lucide-react";
import { T } from "../lib/tokens.js";
import { useData } from "../data/DataProvider.jsx";
import { groupTasks, byDay } from "../lib/selectors.js";
import { formatRelativo } from "../lib/date.js";
import { toast } from "../lib/toast.js";
import CaptureBox from "../components/CaptureBox.jsx";
import { IconVueltas } from "../components/icons.jsx";
import { TaskRow } from "../components/rows.jsx";
import { useEditor } from "../components/sheets.jsx";
import { PageHeader, Tabs, Empty, CollectionState, List, Button } from "../components/ui.jsx";

export default function Pendientes() {
  const { tasks, today, now } = useData();
  const editor = useEditor();
  const g = groupTasks(tasks.items, today);
  const [tab, setTab] = useState("hoy");

  const borrarHechas = () => {
    const n = g.hechas.length;
    const undo = tasks.removeMany(g.hechas.map((t) => t.id));
    toast(`${n} ${n === 1 ? "vuelta hecha borrada" : "vueltas hechas borradas"}`, { action: "Deshacer", onAction: undo });
  };

  const row = (t) => <TaskRow key={t.id} task={t} tasks={tasks} today={today} now={now} onOpen={() => editor.open("task", t.id)} />;

  return (
    <div className="flex flex-col gap-5 rise">
      <PageHeader title="Vueltas" subtitle="Lo que hay que hacer." icon={IconVueltas} color={T.brand} photo="/assets/photos/social-mobile.jpg" photoPosition="center 55%" />

      <CaptureBox forced="vuelta" placeholder="Ej: pagar arriendo el viernes" hint="Si dices un día («mañana», «el viernes», «el 15») queda con fecha." />

      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "hoy", label: "Hoy", count: g.hoy.length },
          { value: "proximas", label: "Próximas", count: g.proximas.length },
          { value: "hechas", label: "Hechas", count: g.hechas.length },
        ]}
      />

      <div className="flex flex-col gap-4" key={tab}>
        <CollectionState coll={tasks} what="las vueltas">
          {tab === "hoy" &&
            (g.hoy.length ? (
              <>
                <List className="fade-in">{g.hoy.map(row)}</List>
                <p className="text-[13px] -mt-2" style={{ color: T.dim }}>Toca una vuelta para cambiarle la fecha, el nivel o borrarla.</p>
              </>
            ) : (
              <div className="card px-4"><Empty icon={PartyPopper}>Nada pendiente para hoy. Bien ahí.</Empty></div>
            ))}

          {tab === "proximas" &&
            (g.proximas.length === 0 ? (
              <div className="card px-4"><Empty icon={CalendarClock}>Nada con fecha más adelante.</Empty></div>
            ) : (
              byDay(g.proximas, "due").map((grp) => (
                <section key={grp.date} className="fade-in">
                  <p className="text-[14px] font-bold mb-2" style={{ color: T.dim }}>{formatRelativo(grp.date, now)}</p>
                  <List>{grp.items.map(row)}</List>
                </section>
              ))
            ))}

          {tab === "hechas" &&
            (g.hechas.length ? (
              <>
                <List className="fade-in">{g.hechas.map(row)}</List>
                <Button variant="ghost" onClick={borrarHechas} className="self-start">
                  <Trash2 size={17} /> Borrar las hechas
                </Button>
              </>
            ) : (
              <div className="card px-4"><Empty icon={ListChecks}>Todavía no hay vueltas hechas.</Empty></div>
            ))}
        </CollectionState>
      </div>

      {editor.sheet}
    </div>
  );
}
