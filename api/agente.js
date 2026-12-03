// POST /api/agente — el agente de contenido de MeraPela.
// Variables en Vercel (Settings → Environment Variables):
//   ANTHROPIC_API_KEY  (obligatoria, de console.anthropic.com — se paga por uso)
//   AGENTE_CLAVE       (obligatoria: una palabra secreta; la app la pide una vez)
//   YOUTUBE_API_KEY    (opcional, gratis en Google Cloud: datos reales de YouTube)
import { analizar } from "./_agente-core.js";

export const config = { maxDuration: 120 };

export default async function handler(req, res) {
  if (req.method === "GET") {
    // La app pregunta si el agente está listo (sin gastar nada).
    return res.status(200).json({ listo: Boolean(process.env.ANTHROPIC_API_KEY && process.env.AGENTE_CLAVE), youtube: Boolean(process.env.YOUTUBE_API_KEY) });
  }
  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });
  if (!process.env.ANTHROPIC_API_KEY || !process.env.AGENTE_CLAVE) {
    return res.status(503).json({ error: "El agente no está configurado todavía (faltan claves en Vercel)." });
  }
  // La clave evita que cualquiera con el link gaste los créditos.
  if (req.headers["x-agente-clave"] !== process.env.AGENTE_CLAVE) {
    return res.status(401).json({ error: "Clave del agente incorrecta." });
  }
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const r = await analizar(body, process.env);
    return res.status(200).json(r);
  } catch (err) {
    console.error("agente:", err);
    return res.status(502).json({ error: String(err.message || "No se pudo hacer el análisis.") });
  }
}
