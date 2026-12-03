// Agente de contenido: analiza a Mera (YouTube con datos reales, TikTok/Kick/IG
// con búsqueda web), mira la competencia del nicho y propone ideas nuevas.
// Cada idea se puede guardar en Ideas con un toque.

import { useEffect, useState } from "react";
import { Sparkles, Settings2, ExternalLink, Plus, Check, KeyRound, TrendingUp, Users, AlertTriangle } from "lucide-react";
import { T } from "../lib/tokens.js";
import { useData } from "../data/DataProvider.jsx";
import { toast } from "../lib/toast.js";
import { confeti } from "../lib/fx.js";
import { cargarCfg, guardarCfg, cargarClave, guardarClave, cargarUltimo, guardarUltimo, estadoAgente, pedirAnalisis, separar } from "../lib/agente.js";
import { Button, Field, TextInput, PlatformPill, Badge } from "./ui.jsx";

const REDES = ["TikTok", "YouTube", "Kick", "Instagram"];
const PASOS = ["Revisando tus videos…", "Mirando YouTube…", "Buscando en TikTok y Kick…", "Revisando la competencia…", "Sacando ideas…"];

export default function Agente() {
  const { content, ideas } = useData();
  const [estado, setEstado] = useState(undefined); // undefined cargando | null no disponible | {listo, youtube}
  const [cfg, setCfg] = useState(cargarCfg);
  const [clave, setClave] = useState(cargarClave);
  const [claveTmp, setClaveTmp] = useState("");
  const [ajustes, setAjustes] = useState(() => !separar(Object.values(cargarCfg().cuentas).join(",")).length);
  const [res, setRes] = useState(cargarUltimo);
  const [corriendo, setCorriendo] = useState(false);
  const [paso, setPaso] = useState(0);
  const [error, setError] = useState("");
  const [guardadas, setGuardadas] = useState(() => new Set());

  useEffect(() => {
    let vivo = true;
    estadoAgente().then((e) => vivo && setEstado(e));
    return () => {
      vivo = false;
    };
  }, []);

  useEffect(() => {
    if (!corriendo) return;
    const id = setInterval(() => setPaso((p) => Math.min(p + 1, PASOS.length - 1)), 9000);
    return () => clearInterval(id);
  }, [corriendo]);

  const setCuenta = (red, v) => setCfg((c) => ({ ...c, cuentas: { ...c.cuentas, [red]: v } }));
  const tieneCuentas = separar(Object.values(cfg.cuentas).join(",")).length > 0;

  const correr = async () => {
    guardarCfg(cfg);
    setAjustes(false);
    setError("");
    setCorriendo(true);
    setPaso(0);
    try {
      const r = await pedirAnalisis({ cfg, clave, content: content.items, ideas: ideas.items });
      setRes(r);
      guardarUltimo(r);
      setGuardadas(new Set());
      confeti({ cantidad: 60 });
    } catch (e) {
      if (e.status === 401) {
        guardarClave("");
        setClave("");
      }
      setError(e.message);
    }
    setCorriendo(false);
  };

  const guardarIdea = async (idea, i) => {
    const red = REDES.find((r) => String(idea.red || "").toLowerCase().includes(r.toLowerCase())) || "Sin definir";
    await ideas.add({ title: idea.titulo, platform: red });
    setGuardadas((s) => new Set(s).add(i));
    toast("Guardada en Ideas", { tone: "win" });
  };

  return (
    <section className="card p-4 flex flex-col gap-4" aria-label="Agente de contenido">
      <div className="flex items-center gap-3">
        <span className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={{ background: "linear-gradient(135deg, var(--brand), var(--orange))" }}>
          <Sparkles size={21} color="#fff" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-[17px] font-extrabold" style={{ color: T.text }}>Agente de ideas</p>
          <p className="text-[13px]" style={{ color: T.dim }}>Analiza tus videos y tu nicho, y te propone qué grabar.</p>
        </div>
        {estado?.listo && clave && !corriendo && (
          <button onClick={() => setAjustes((a) => !a)} aria-label="Mis cuentas y competencia" className="w-11 h-11 rounded-full flex items-center justify-center tap" style={{ background: ajustes ? T.surface2 : "transparent" }}>
            <Settings2 size={20} color={T.dim} />
          </button>
        )}
      </div>

      {estado === undefined && <p className="text-[14px]" style={{ color: T.dim }}>Revisando el agente…</p>}

      {estado === null || (estado && !estado.listo) ? (
        <div className="rounded-2xl p-3.5 flex gap-3" style={{ background: T.orangeSoft }}>
          <AlertTriangle size={19} color="var(--orange)" className="shrink-0 mt-0.5" />
          <p className="text-[14px]" style={{ color: T.text }}>
            El agente todavía no está activado. Falta poner sus claves en Vercel (la de Claude es de pago por uso). Cuando estén, este botón funciona solo.
          </p>
        </div>
      ) : null}

      {estado?.listo && !clave && (
        <form
          className="flex flex-col gap-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!claveTmp.trim()) return;
            guardarClave(claveTmp.trim());
            setClave(claveTmp.trim());
            setClaveTmp("");
          }}
        >
          <Field label="Solo la primera vez">
            <TextInput value={claveTmp} onChange={setClaveTmp} type="password" placeholder="La palabra secreta del agente" aria-label="Clave del agente" autoComplete="off" />
          </Field>
          <Button type="submit" variant="soft" disabled={!claveTmp.trim()}>
            <KeyRound size={17} /> Guardar clave
          </Button>
        </form>
      )}

      {estado?.listo && clave && ajustes && !corriendo && (
        <div className="flex flex-col gap-3">
          <p className="text-[13px]" style={{ color: T.dim }}>Escribe tus cuentas con @ o el link. Separa varias con coma.</p>
          <Field label="Tu YouTube">
            <TextInput value={cfg.cuentas.youtube} onChange={(v) => setCuenta("youtube", v)} placeholder="@tucanal" aria-label="Cuenta de YouTube" />
          </Field>
          <Field label="Tu TikTok">
            <TextInput value={cfg.cuentas.tiktok} onChange={(v) => setCuenta("tiktok", v)} placeholder="@tucuenta" aria-label="Cuenta de TikTok" />
          </Field>
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Kick">
              <TextInput value={cfg.cuentas.kick} onChange={(v) => setCuenta("kick", v)} placeholder="tucanal" aria-label="Cuenta de Kick" />
            </Field>
            <Field label="Instagram">
              <TextInput value={cfg.cuentas.instagram} onChange={(v) => setCuenta("instagram", v)} placeholder="@tucuenta" aria-label="Cuenta de Instagram" />
            </Field>
          </div>
          <Field label="Competencia o gente del nicho (opcional)">
            <TextInput value={cfg.competencia} onChange={(v) => setCfg((c) => ({ ...c, competencia: v }))} placeholder="Si lo dejas vacío, el agente la busca" aria-label="Canales de la competencia" />
          </Field>
          <Field label="¿En qué quieres enfocarte? (opcional)">
            <TextInput value={cfg.enfoque} onChange={(v) => setCfg((c) => ({ ...c, enfoque: v }))} placeholder="Ej: crecer en TikTok, videos del barrio" aria-label="Qué enfocar" />
          </Field>
        </div>
      )}

      {estado?.listo && clave && (
        corriendo ? (
          <div className="rounded-2xl p-4 flex flex-col items-center gap-2 text-center" style={{ background: T.surface2 }} role="status">
            <Sparkles size={26} color="var(--brand)" className="floaty" />
            <p className="text-[15px] font-bold" style={{ color: T.text }}>{PASOS[paso]}</p>
            <p className="text-[13px]" style={{ color: T.dim }}>Tarda 1 o 2 minutos. No cierres la app.</p>
          </div>
        ) : (
          <Button full onClick={correr} disabled={!tieneCuentas}>
            <Sparkles size={18} /> {res ? "Analizar otra vez" : "Analizar y sacar ideas"}
          </Button>
        )
      )}
      {estado?.listo && clave && !tieneCuentas && !corriendo && <p className="text-[13px] -mt-2" style={{ color: T.dim }}>Pon al menos una de tus cuentas para empezar.</p>}

      {error && (
        <p className="text-[14px] font-semibold" style={{ color: T.brand }} role="alert">
          {error}
        </p>
      )}

      {res && !corriendo && <Resultado res={res} guardadas={guardadas} onGuardar={guardarIdea} />}
    </section>
  );
}

function Resultado({ res, guardadas, onGuardar }) {
  const fecha = res.fecha ? new Date(res.fecha).toLocaleDateString("es-CO", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }) : "";
  return (
    <div className="flex flex-col gap-4 fade-in">
      {fecha && <p className="text-[12px] -mb-2" style={{ color: T.faint }}>Análisis del {fecha}{res.busquedas ? ` · ${res.busquedas} búsquedas web` : ""}</p>}
      {res.resumen && <p className="text-[15px] leading-relaxed" style={{ color: T.text }}>{res.resumen}</p>}

      {res.ideas?.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <p className="text-[15px] font-extrabold" style={{ color: T.text }}>Ideas para grabar</p>
          {res.ideas.map((idea, i) => (
            <div key={i} className="rounded-2xl p-3.5 flex flex-col gap-1.5" style={{ background: T.surface2 }}>
              <div className="flex items-start gap-2">
                <p className="flex-1 text-[15px] font-bold" style={{ color: T.text }}>{idea.titulo}</p>
                <button
                  onClick={() => !guardadas.has(i) && onGuardar(idea, i)}
                  aria-label={guardadas.has(i) ? `Guardada: ${idea.titulo}` : `Guardar idea: ${idea.titulo}`}
                  className="w-10 h-10 -mt-1 -mr-1 rounded-full flex items-center justify-center tap shrink-0"
                  style={{ background: guardadas.has(i) ? T.greenSoft : T.surface }}
                >
                  {guardadas.has(i) ? <Check size={18} color="var(--green)" /> : <Plus size={18} color={T.text} />}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {idea.red && <PlatformPill platform={idea.red} />}
                {idea.formato && <Badge>{idea.formato}</Badge>}
              </div>
              {idea.gancho && <p className="text-[14px]" style={{ color: T.text }}><b>Gancho:</b> {idea.gancho}</p>}
              {idea.porque && <p className="text-[13px]" style={{ color: T.dim }}>{idea.porque}</p>}
            </div>
          ))}
        </div>
      )}

      {res.loQueFunciona?.length > 0 && (
        <Bloque icon={TrendingUp} titulo="Lo que está funcionando">
          <ul className="flex flex-col gap-1.5 list-disc pl-5 text-[14px]" style={{ color: T.text }}>
            {res.loQueFunciona.map((x, i) => <li key={i}>{x}</li>)}
          </ul>
        </Bloque>
      )}

      {res.competencia?.length > 0 && (
        <Bloque icon={Users} titulo="Competencia y nicho">
          <div className="flex flex-col gap-2.5">
            {res.competencia.map((c, i) => (
              <div key={i} className="text-[14px]" style={{ color: T.text }}>
                <p className="font-bold">{c.nombre}{c.red ? <span style={{ color: T.dim }}> · {c.red}</span> : null}</p>
                {c.queHace && <p style={{ color: T.dim }}>{c.queHace}</p>}
                {c.leccion && <p>→ {c.leccion}</p>}
              </div>
            ))}
          </div>
        </Bloque>
      )}

      {res.youtube?.length > 0 && (
        <p className="text-[13px]" style={{ color: T.dim }}>
          YouTube (datos oficiales):{" "}
          {res.youtube.map((c) => (c.error ? `${c.nombre}: ${c.error}` : `${c.nombre}${c.suscriptores != null ? ` · ${c.suscriptores.toLocaleString("es-CO")} suscriptores` : ""} · ${c.videos} videos revisados`)).join(" | ")}
        </p>
      )}
      {res.sinYouTube && <p className="text-[13px]" style={{ color: T.dim }}>Sin clave de YouTube: los números de YouTube salieron de la búsqueda web, no de la API oficial.</p>}

      {res.noVerificado?.length > 0 && (
        <p className="text-[13px]" style={{ color: T.dim }}>
          <b>No se pudo confirmar:</b> {res.noVerificado.join(" · ")}
        </p>
      )}

      {res.fuentes?.length > 0 && (
        <details className="text-[13px]" style={{ color: T.dim }}>
          <summary className="cursor-pointer font-bold py-1">Fuentes ({res.fuentes.length})</summary>
          <ul className="flex flex-col gap-1 mt-1">
            {res.fuentes.map((f) => (
              <li key={f.url}>
                <a href={f.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline break-all">
                  {f.titulo} <ExternalLink size={12} />
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Bloque({ icon: Icon, titulo, children }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-[15px] font-extrabold flex items-center gap-2" style={{ color: T.text }}>
        <Icon size={17} color="var(--brand)" /> {titulo}
      </p>
      {children}
    </div>
  );
}
