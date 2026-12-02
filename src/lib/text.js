// Utilidades de texto para entender frases en español escritas o dictadas.

const ACC = { á: "a", é: "e", í: "i", ó: "o", ú: "u", ü: "u", ñ: "n", à: "a", è: "e", ì: "i", ò: "o", ù: "u" };

// Minúsculas y sin tildes, CONSERVANDO la longitud del texto original,
// para poder ubicar en el original lo que se encontró en la versión limpia.
export function norm(text) {
  const src = String(text ?? "").normalize("NFC");
  let out = "";
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    let low = ch.toLowerCase();
    if (low.length !== 1) low = ch;
    out += ACC[low] ?? low;
  }
  return out;
}

// Busca `core` (regex en texto normalizado) como palabra completa.
// Devuelve { start, end, groups } o null. No usa lookbehind (rompe Safari viejo).
export function findWord(s, core) {
  const re = new RegExp(`(^|[^a-z0-9])(${core})(?=$|[^a-z0-9])`);
  const m = re.exec(s);
  if (!m) return null;
  const start = m.index + m[1].length;
  return { start, end: start + m[2].length, groups: m.slice(3) };
}

// Tapa con espacios un tramo ya usado, para que no lo vuelvan a leer.
export function blank(s, span) {
  return s.slice(0, span.start) + " ".repeat(span.end - span.start) + s.slice(span.end);
}

// Quita del texto original los tramos detectados y limpia conectores sueltos.
export function removeSpans(original, spans) {
  const src = String(original ?? "").normalize("NFC");
  const sorted = [...spans].sort((a, b) => b.start - a.start);
  let out = src;
  for (const sp of sorted) out = out.slice(0, sp.start) + " " + out.slice(sp.end);
  return cleanEdges(out);
}

const EDGE_WORDS = ["a", "al", "el", "la", "las", "los", "de", "del", "en", "para", "por", "y", "con", "este", "esta", "que"];

export function cleanEdges(text) {
  let words = text.replace(/[\s,;:]+/g, " ").trim().split(" ").filter(Boolean);
  const isEdge = (w) => EDGE_WORDS.includes(norm(w)) || /^[-–—·.,]+$/.test(w);
  while (words.length && isEdge(words[words.length - 1])) words.pop();
  while (words.length > 1 && isEdge(words[0]) && !["el", "la", "los", "las"].includes(norm(words[0]))) words.shift();
  return words.join(" ").replace(/\s+([.,!?])/g, "$1").trim();
}

export function capitalize(text) {
  if (!text) return text;
  return text[0].toUpperCase() + text.slice(1);
}

export function formatPesos(n) {
  const v = Math.round(Number(n) || 0);
  const sign = v < 0 ? "−" : "";
  return `${sign}$${Math.abs(v).toLocaleString("es-CO")}`;
}
