// Captura única: una sola línea entiende qué es lo que anotaste.
//
//   "papas 5000"                   → Plata · gasto hormiga $5.000
//   "me pagaron del stream 80 mil" → Plata · ingreso $80.000
//   "grabar con Andrés mañana 3pm" → Agenda · mañana 3:00 PM
//   "pagar arriendo el viernes"    → Vuelta · para el viernes
//   "short del bug de GTA tiktok"  → Contenido · TikTok
//   "idea: stream de terror"       → Idea
//
// Son reglas simples y predecibles (no IA). Antes de guardar, la pantalla
// muestra qué entendió y deja cambiar el tipo con un toque.

import { norm, capitalize, cleanEdges, formatPesos } from "./text.js";
import { parseFechaHora } from "./parseDateTime.js";
import { parseAmount } from "./money.js";
import { detectPlatform } from "./detectPlatform.js";
import { hoyISO, diffDays, formatRelativo } from "./date.js";

export const TYPES = ["vuelta", "agenda", "plata", "idea", "contenido"];
export const TYPE_LABEL = { vuelta: "Vuelta", agenda: "Agenda", plata: "Plata", idea: "Idea", contenido: "Contenido" };
export const PLATA_KINDS = ["hormiga", "gasto", "ingreso"];
export const PLATA_LABEL = { hormiga: "Gasto hormiga", gasto: "Gasto", ingreso: "Ingreso" };

// Hasta este valor un gasto sin más contexto se toma como "hormiga".
export const LIMITE_HORMIGA = 30000;

const PREFIX = {
  idea: /^\s*(idea|ocurrencia)\s*[:\-,.]?\s+/,
  vuelta: /^\s*(vuelta|pendiente|tarea|recordar|recuerdame|no olvidar)\s*[:\-,.]?\s+/,
  agenda: /^\s*(agenda|cita|evento)\s*[:\-,.]?\s+/,
  contenido: /^\s*(contenido)\s*[:\-,.]?\s+/,
  ingreso: /^\s*(ingreso|entrada)\s*[:\-,.]?\s+/,
  gasto: /^\s*(gasto|salida)\s*[:\-,.]?\s+/,
};

const W = (words) => new RegExp(`(^|[^a-z0-9])(${words})(?=$|[^a-z0-9])`);
const INGRESO_RE = W("me pagaron|pagaron|me consignaron|consignaron|gane|cobre|me entro|me entraron|donacion|donaciones|donaron|subs?|suscripciones|propina|patrocinio|ingreso|ingresos|venta|vendi");
const GASTO_RE = W("gaste|me gaste|pague|compre|costo|me costo|gasto");
const TODO_VERB_RE = /^\s*(pagar|comprar|cobrar|consignar|transferir|mandar|enviar|devolver|prestar|pedir)\b/;
const CONTENIDO_RE = W("video|videos|short|shorts|reel|reels|clip|clips|tiktok|tiktoks|miniatura|thumbnail|subir|publicar|vlog|reaccion|reaccionar");
const STREAM_RE = W("stream|streaming|directo|en vivo|live");
const GRABAR_RE = W("grabar|grabacion|grabando");
const REUNION_RE = W("reunion|cita|llamada|meet|entrevista|cumple|cumpleanos|medico|odontologo");

function stripPrefix(text) {
  const s = norm(text);
  for (const [kind, re] of Object.entries(PREFIX)) {
    const m = s.match(re);
    if (m) return { kind, text: String(text).slice(m[0].length) };
  }
  return { kind: null, text: String(text) };
}

function eventType(s) {
  if (STREAM_RE.test(s)) return "stream";
  if (GRABAR_RE.test(s)) return "record";
  if (REUNION_RE.test(s)) return "meet";
  return "life";
}

// "gasté en taxi" → "taxi"; "me pagaron del stream" → "stream". Se mide sobre
// el texto normalizado (misma longitud) y se corta el original.
const VERBO_RE = /^\s*(me gaste|gaste|pague|compre|me pagaron|pagaron|me consignaron|consignaron|gane|cobre|me entro|me entraron)\s+((del|de|en|por|el|la)\s+)?/;
function stripLeadingVerb(text) {
  const m = norm(text).match(VERBO_RE);
  return m ? String(text).slice(m[0].length) : text;
}

function cleanTitle(t) {
  return capitalize(cleanEdges(t || ""));
}

// Analiza el texto. `forced` obliga un tipo; `forcedPlata` obliga hormiga / gasto / ingreso.
export function classify(rawText, { now = new Date(), forced = null, forcedPlata = null } = {}) {
  const original = String(rawText ?? "").trim();
  const { kind: prefijo, text } = stripPrefix(original);
  const s = norm(text);
  const fecha = parseFechaHora(text, now);
  const money = parseAmount(fecha.title);
  const fuerte = money && (money.amount >= 100 || /\$|mil|luca|palo|millon|\dk/.test(norm(fecha.title)));

  let type;
  if (forced) type = forced;
  else if (prefijo === "idea") type = "idea";
  else if (prefijo === "vuelta") type = "vuelta";
  else if (prefijo === "agenda") type = "agenda";
  else if (prefijo === "contenido") type = "contenido";
  else if ((prefijo === "ingreso" || prefijo === "gasto") && money) type = "plata";
  else if (money && fuerte && !TODO_VERB_RE.test(s) && (!fecha.time || INGRESO_RE.test(s) || GASTO_RE.test(s))) type = "plata";
  else if (fecha.time) type = "agenda"; // hora exacta o franja ("esta noche", "por la tarde")
  else if (CONTENIDO_RE.test(s) && !TODO_VERB_RE.test(s)) type = "contenido";
  else type = "vuelta";

  const r = { type, original, valid: true, error: null };

  if (type === "plata") {
    let kind = forcedPlata;
    if (!kind) {
      if (prefijo === "ingreso" || INGRESO_RE.test(s)) kind = "ingreso";
      else kind = money && money.amount <= LIMITE_HORMIGA ? "hormiga" : "gasto";
    }
    // La fecha solo cuenta si es hoy o antes (un gasto de "mañana" no ha pasado).
    const hoy = hoyISO(now);
    const date = fecha.date && diffDays(hoy, fecha.date) <= 0 ? fecha.date : hoy;
    const desc = cleanTitle(stripLeadingVerb(money ? money.desc : fecha.title));
    r.plata = { kind, amount: money ? money.amount : 0, desc: desc || (kind === "ingreso" ? "Ingreso" : "Gasto"), date };
    if (!money) {
      r.valid = false;
      r.error = "Falta el valor. Ej: papas 5000";
    }
  }

  if (type === "agenda") {
    const title = cleanTitle(fecha.title);
    r.agenda = { title, date: fecha.date || hoyISO(now), time: fecha.time || "Por definir", type: eventType(s) };
    if (!title) {
      r.valid = false;
      r.error = "Escribe qué es. Ej: reunión mañana 3pm";
    }
  }

  if (type === "vuelta") {
    const base = fecha.hasDate || fecha.hasTime ? fecha.title : text;
    const title = cleanTitle(base);
    r.vuelta = { title, due: fecha.date || null };
    if (!title) {
      r.valid = false;
      r.error = "Escribe qué hay que hacer.";
    }
  }

  if (type === "contenido") {
    const base = fecha.hasDate ? fecha.title : text;
    const det = detectPlatform(base, "contenido");
    r.contenido = { title: cleanTitle(det ? det.title : base), platform: det ? det.platform : "Sin definir", due: fecha.date || null };
    if (!r.contenido.title) {
      r.valid = false;
      r.error = "Escribe de qué es la pieza.";
    }
  }

  if (type === "idea") {
    const det = detectPlatform(text, "texto");
    r.idea = { title: cleanTitle(det ? det.title : text), platform: det ? det.platform : "Sin definir" };
    if (!r.idea.title) {
      r.valid = false;
      r.error = "Escribe la idea.";
    }
  }

  return r;
}

// Frase corta de lo que se va a guardar, para mostrar antes de guardar.
export function describe(r, now = new Date()) {
  if (!r) return "";
  if (r.type === "plata") {
    const p = r.plata;
    const cuando = p.date !== hoyISO(now) ? ` · ${formatRelativo(p.date, now).toLowerCase()}` : "";
    return `${PLATA_LABEL[p.kind]} · ${p.amount ? formatPesos(p.amount) : "sin valor"}${p.desc ? ` · ${p.desc}` : ""}${cuando}`;
  }
  if (r.type === "agenda") {
    const a = r.agenda;
    const hora = a.time === "Por definir" ? "hora por definir" : /^en la/i.test(a.time) ? a.time.toLowerCase() : a.time;
    return `Agenda · ${formatRelativo(a.date, now)} · ${hora}`;
  }
  if (r.type === "vuelta") {
    return r.vuelta.due ? `Vuelta · para ${formatRelativo(r.vuelta.due, now).toLowerCase()}` : "Vuelta · sin fecha";
  }
  if (r.type === "contenido") {
    const c = r.contenido;
    return `Contenido · ${c.platform}${c.due ? ` · ${formatRelativo(c.due, now).toLowerCase()}` : ""}`;
  }
  if (r.type === "idea") return `Idea${r.idea.platform !== "Sin definir" ? ` · ${r.idea.platform}` : ""}`;
  return "";
}
