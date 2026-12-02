// Lee montos en pesos como se dicen en Colombia:
// "papas 5000", "$5.000", "almuerzo 15 mil", "20 lucas", "2 palos", "1,5 millones", "50k".

import { norm, removeSpans } from "./text.js";

const MULT = { k: 1e3, mil: 1e3, luca: 1e3, lucas: 1e3, palo: 1e6, palos: 1e6, millon: 1e6, millones: 1e6 };

function toNumber(raw) {
  // Si después del último separador vienen exactamente 3 dígitos, son miles
  // ("5.000", "1,200,000"). Si vienen 1 o 2, es decimal ("1,5", "2.50").
  const m = raw.match(/^(.*?)[.,](\d+)$/);
  if (m && m[2].length !== 3) {
    const entero = m[1].replace(/[.,]/g, "");
    return Number(`${entero}.${m[2]}`);
  }
  return Number(raw.replace(/[.,]/g, ""));
}

// Devuelve { amount, span, desc } o null si no hay un monto creíble.
export function parseAmount(text) {
  const s = norm(text);
  const re = /(^|[^a-z0-9])(\$\s*)?(\d[\d.,]*\d|\d)\s*(k|mil|lucas?|palos?|millon(?:es)?)?(?=$|[^a-z0-9])/g;
  const found = [];
  let m;
  while ((m = re.exec(s))) {
    const start = m.index + m[1].length;
    const end = m.index + m[0].length;
    const raw = m[3];
    const mult = m[4] ? MULT[m[4]] : 1;
    const value = Math.round(toNumber(raw) * mult);
    const digits = raw.replace(/[.,]/g, "");
    // Un número de 9+ dígitos sin "$" ni separadores es un teléfono, no plata.
    const pareceTelefono = digits.length >= 9 && !m[2] && !/[.,]/.test(raw) && !m[4];
    if (!Number.isFinite(value) || value <= 0 || pareceTelefono) continue;
    found.push({ value, start, end, strong: Boolean(m[2] || m[4]) });
  }
  if (!found.length) return null;
  const best = found.find((x) => x.strong) || found.reduce((a, b) => (b.value > a.value ? b : a));
  const span = { start: best.start, end: best.end };
  return { amount: best.value, span, desc: removeSpans(text, [span]) };
}
