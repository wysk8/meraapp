// Lado de la app del agente de contenido. El trabajo pesado (YouTube + Claude
// con búsqueda web) lo hace el servidor en /api/agente (Vercel).

import { loadLocal, saveLocal } from "../services/local.js";

const CFG = "agente_cfg";
const CLAVE = "agente_clave"; // secreta: no va en la copia de seguridad
const ULTIMO = "agente_ultimo";

export const CFG_VACIA = { cuentas: { youtube: "", tiktok: "", kick: "", instagram: "" }, competencia: "", enfoque: "" };

export const cargarCfg = () => ({ ...CFG_VACIA, ...loadLocal(CFG, {}), cuentas: { ...CFG_VACIA.cuentas, ...(loadLocal(CFG, {}).cuentas || {}) } });
export const guardarCfg = (c) => saveLocal(CFG, c);
export const cargarClave = () => loadLocal(CLAVE, "");
export const guardarClave = (c) => saveLocal(CLAVE, c);
export const cargarUltimo = () => loadLocal(ULTIMO, null);
export const guardarUltimo = (r) => saveLocal(ULTIMO, r);

export const separar = (s) =>
  String(s || "")
    .split(/[,\n]/)
    .map((x) => x.trim())
    .filter(Boolean);

// ¿Está prendido el agente en el servidor? null = no existe (vista previa / sin desplegar).
export async function estadoAgente(fetcher = fetch) {
  try {
    const r = await fetcher("/api/agente", { method: "GET" });
    if (!r.ok) return null;
    const j = await r.json();
    return typeof j?.listo === "boolean" ? j : null;
  } catch {
    return null;
  }
}

export async function pedirAnalisis({ cfg, clave, content, ideas }, fetcher = fetch) {
  const body = {
    cuentas: Object.fromEntries(Object.entries(cfg.cuentas).map(([k, v]) => [k, separar(v)])),
    competencia: separar(cfg.competencia),
    enfoque: cfg.enfoque,
    misVideos: content.map((c) => ({ titulo: c.title, red: c.platform, etapa: c.stage })),
    ideasActuales: ideas.map((i) => i.title),
  };
  const r = await fetcher("/api/agente", { method: "POST", headers: { "content-type": "application/json", "x-agente-clave": clave }, body: JSON.stringify(body) });
  let j = null;
  try {
    j = await r.json();
  } catch {
    /* respuesta vacía */
  }
  if (!r.ok) {
    const e = new Error(j?.error || (r.status === 504 ? "Se demoró demasiado. Intenta otra vez." : `Error ${r.status}`));
    e.status = r.status;
    throw e;
  }
  return j;
}
