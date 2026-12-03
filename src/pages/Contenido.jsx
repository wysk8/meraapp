// CONTENIDO — todo lo de creador en un solo lugar:
// Ideas → En proceso → Publicado, y los seguidores de cada red (a mano).
// Reemplaza las antiguas pantallas Ideas y Stats (sus rutas redirigen aquí).

import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Lightbulb, Film, Trophy } from "lucide-react";
import { T, STAGES, PLATFORM_COLOR } from "../lib/tokens.js";
import { useData } from "../data/DataProvider.jsx";
import { formatRelativo, toISO } from "../lib/date.js";
import CaptureBox from "../components/CaptureBox.jsx";
import Agente from "../components/Agente.jsx";
import { IconContenido } from "../components/icons.jsx";
import { ContentRow, IdeaRow } from "../components/rows.jsx";
import { useEditor } from "../components/sheets.jsx";
import { PageHeader, Tabs, Empty, CollectionState, Chip, ChipRow, List, Button, TextInput, PlatformPill } from "../components/ui.jsx";

const REDES = ["Kick", "YouTube", "TikTok", "Instagram"];
const FILTROS = ["Todas", "Kick", "YouTube", "Shorts", "TikTok", "Reels"];

export default function Contenido() {
  const { content, ideas, stats, today, now } = useData();
  const editor = useEditor();
  const [params, setParams] = useSearchParams();
  const tab = ["ideas", "proceso", "publicado", "numeros"].includes(params.get("tab")) ? params.get("tab") : "proceso";
  const setTab = (t) => setParams(t === "proceso" ? {} : { tab: t }, { replace: true });
  const [filtro, setFiltro] = useState("Todas");

  const filtrar = (l) => (filtro === "Todas" ? l : l.filter((c) => c.platform === filtro));
  const proceso = filtrar(content.items.filter((c) => c.stage !== "PUBLICADO")).sort((a, b) => STAGES.indexOf(b.stage) - STAGES.indexOf(a.stage));
  const publicado = filtrar(content.items.filter((c) => c.stage === "PUBLICADO")).reverse();
  const lista = tab === "proceso" ? proceso : publicado;

  return (
    <div className="flex flex-col gap-5 rise">
      <PageHeader title="Contenido" subtitle="De la idea a publicado." icon={IconContenido} color={T.orange} photo="/assets/photos/creator-studio.jpg" photoPosition="center 35%" />

      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "ideas", label: "Ideas", count: ideas.items.length },
          { value: "proceso", label: "En proceso", count: content.items.filter((c) => c.stage !== "PUBLICADO").length },
          { value: "publicado", label: "Publicado" },
          { value: "numeros", label: "Seguidores" },
        ]}
      />

      <div className="flex flex-col gap-5 fade-in" key={tab}>
        {tab === "ideas" && (
          <>
            <Agente />
            <CaptureBox forced="idea" placeholder="Anota la idea antes de que se vaya…" hint="Si nombras una red (kick, tiktok, youtube, insta) queda marcada." />
            <CollectionState coll={ideas} what="las ideas">
              {ideas.items.length === 0 ? (
                <div className="card px-4"><Empty icon={Lightbulb}>Sin ideas todavía. Lo que se te ocurra, anótalo aquí.</Empty></div>
              ) : (
                <>
                  <List>
                    {[...ideas.items].reverse().map((it) => (
                      <IdeaRow key={it.id} idea={it} onOpen={() => editor.open("idea", it.id)} />
                    ))}
                  </List>
                  <p className="text-[13px] -mt-2" style={{ color: T.dim }}>Toca una idea para darle potencial o pasarla a contenido.</p>
                </>
              )}
            </CollectionState>
          </>
        )}

        {(tab === "proceso" || tab === "publicado") && (
          <>
            {tab === "proceso" && <CaptureBox forced="contenido" placeholder="Ej: short del bug de GTA para tiktok" hint="El botón de cada pieza la pasa a la siguiente etapa." />}
            <ChipRow>
              {FILTROS.map((f) => (
                <Chip key={f} active={filtro === f} onClick={() => setFiltro(f)} dot={f === "Todas" ? undefined : PLATFORM_COLOR[f]}>
                  {f}
                </Chip>
              ))}
            </ChipRow>
            <CollectionState coll={content} what="el contenido">
              {lista.length ? (
                <List>
                  {lista.map((c) => (
                    <ContentRow key={c.id} item={c} content={content} today={today} now={now} onOpen={() => editor.open("content", c.id)} />
                  ))}
                </List>
              ) : (
                <div className="card px-4">
                  <Empty icon={tab === "proceso" ? Film : Trophy}>
                    {tab === "proceso"
                      ? filtro === "Todas" ? "Nada en proceso. Pasa una idea o anota una pieza nueva." : `Nada en proceso para ${filtro}.`
                      : filtro === "Todas" ? "Todavía no hay nada publicado." : `Nada publicado en ${filtro}.`}
                  </Empty>
                </div>
              )}
            </CollectionState>
          </>
        )}

        {tab === "numeros" && (
          <div className="flex flex-col gap-3">
            <p className="text-[15px]" style={{ color: T.dim }}>
              Anota tus seguidores cuando los revises. La app no se conecta a las redes: aquí solo queda lo que tú escribas.
            </p>
            <CollectionState coll={stats} what="los seguidores">
              <div className="flex flex-col gap-2.5">
                {REDES.map((red) => (
                  <RedCard key={red} red={red} entry={stats.byPlatform[red]} stats={stats} now={now} />
                ))}
              </div>
            </CollectionState>
          </div>
        )}
      </div>

      {editor.sheet}
    </div>
  );
}

function RedCard({ red, entry, stats, now }) {
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState("");
  const guardar = async () => {
    if (!draft.trim()) return setErr("Escribe el dato, ej: 12.400 seguidores");
    try {
      await stats.set(red, draft.trim());
      setEdit(false);
      setErr("");
    } catch (e) {
      console.error(e);
      setErr("No se pudo guardar. Intenta otra vez.");
    }
  };
  const fecha = entry?.fetched_at ? formatRelativo(toISO(new Date(entry.fetched_at)), now) : null;
  return (
    <div className="card p-4">
      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <PlatformPill platform={red} />
          {entry ? (
            <>
              <p className="text-[19px] font-extrabold break-words mt-0.5" style={{ color: T.text }}>{entry.followers}</p>
              {fecha && <p className="text-[13px] font-medium" style={{ color: T.dim }}>Anotado {fecha.toLowerCase()}</p>}
            </>
          ) : (
            <p className="text-[15px] mt-0.5" style={{ color: T.faint }}>Sin dato todavía</p>
          )}
        </div>
        {!edit && (
          <button
            onClick={() => {
              setDraft(entry?.followers || "");
              setEdit(true);
            }}
            aria-label={`${entry ? "Actualizar" : "Anotar"} seguidores de ${red}`}
            className="h-11 px-4 rounded-full text-[14px] font-bold tap"
            style={{ background: T.surface2, color: T.text }}
          >
            {entry ? "Actualizar" : "Anotar"}
          </button>
        )}
      </div>
      {edit && (
        <div className="mt-3 flex flex-col gap-2.5">
          <TextInput value={draft} onChange={setDraft} onKeyDown={(e) => e.key === "Enter" && guardar()} autoFocus placeholder="Ej: 12.400 seguidores" aria-label={`Seguidores en ${red}`} />
          <div className="flex gap-2">
            <Button onClick={guardar} className="flex-1">Guardar</Button>
            <Button variant="soft" onClick={() => setEdit(false)}>Cancelar</Button>
          </div>
        </div>
      )}
      {err && <p className="mt-2 text-[13px] font-semibold" style={{ color: T.brand }}>{err}</p>}
    </div>
  );
}
