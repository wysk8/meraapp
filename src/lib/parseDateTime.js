// Entiende día y hora en español natural:
// "grabar mañana 3pm", "reunión el viernes a las 10", "stream esta noche",
// "cita 12 de noviembre a las 4 de la tarde", "llamar a Juan en 3 días".
// Devuelve la fecha en ISO local, la hora como texto ("3:00 PM") y el título
// sin esas palabras. Si no encuentra nada, no inventa: devuelve null.

import { norm, findWord, blank, removeSpans } from "./text.js";
import { toISO, addDays, formatTime } from "./date.js";

const DIAS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const NUM = { una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
const NUM_RE = Object.keys(NUM).join("|");

export const PARTES = { manana: "En la mañana", tarde: "En la tarde", noche: "En la noche" };

function inferHour(h, part) {
  // Con calificador ("de la tarde") manda el calificador.
  if (part === "manana") return h === 12 ? 0 : h;
  if (part === "tarde") return h < 12 ? h + 12 : h;
  if (part === "noche") return h === 12 ? 0 : h <= 4 ? h : h < 12 ? h + 12 : h;
  // Sin calificador: 1 a 7 se asume PM (nadie agenda a las 3 de la mañana sin
  // decirlo); 8 a 11 se deja AM; 12 es mediodía. 13+ ya viene en 24 h.
  if (h >= 13) return h;
  if (h === 12) return 12;
  if (h >= 1 && h <= 7) return h + 12;
  return h;
}

export function parseFechaHora(text, now = new Date()) {
  let s = norm(text);
  const spans = [];
  let date = null;
  let hour = null;
  let minute = 0;
  let part = null;

  const take = (core) => {
    const f = findWord(s, core);
    if (f) {
      spans.push(f);
      s = blank(s, f);
    }
    return f;
  };

  // ---------- HORA ----------
  let f = take(`(?:a las |a la )?(\\d{1,2})(?:[:.](\\d{2}))?\\s*(am|pm|a\\. ?m\\.?|p\\. ?m\\.?)`);
  if (f) {
    let h = Number(f.groups[0]) % 12;
    if (/^p/.test(f.groups[2])) h += 12;
    hour = h;
    minute = Number(f.groups[1] || 0);
  }
  if (hour === null) {
    f = take(`(?:a las|a la)\\s+(\\d{1,2}|${NUM_RE})(?:[:.](\\d{2}))?(?:\\s+y\\s+(media|cuarto))?(?:\\s+(?:de|en|por)\\s+la\\s+(manana|tarde|noche))?`);
    if (f) {
      const raw = f.groups[0];
      const h = NUM[raw] ?? Number(raw);
      if (h <= 23) {
        minute = f.groups[1] ? Number(f.groups[1]) : f.groups[2] === "media" ? 30 : f.groups[2] === "cuarto" ? 15 : 0;
        part = f.groups[3] || null;
        hour = inferHour(h, part);
      }
    }
  }
  if (hour === null) {
    f = take(`(\\d{1,2}):(\\d{2})`);
    if (f && Number(f.groups[0]) <= 23 && Number(f.groups[1]) <= 59) {
      hour = inferHour(Number(f.groups[0]), null);
      minute = Number(f.groups[1]);
    }
  }
  if (hour === null && take(`mediodia|medio dia`)) hour = 12;
  if (hour === null && take(`medianoche|media noche`)) hour = 0;

  // Franja del día. "esta noche" también dice que es hoy.
  f = take(`esta (manana|tarde|noche)`);
  if (f) {
    part = part || f.groups[0];
    date = toISO(now);
  } else {
    f = take(`(?:por|en|de) la (manana|tarde|noche)`);
    if (f) part = part || f.groups[0];
  }

  // ---------- DÍA ----------
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (take(`pasado manana`)) date = toISO(addDays(today, 2));
  else if (take(`manana`)) date = toISO(addDays(today, 1));
  else if (take(`hoy`)) date = toISO(today);
  else if (take(`anteayer|antier`)) date = toISO(addDays(today, -2));
  else if (take(`ayer`)) date = toISO(addDays(today, -1));

  if (!date) {
    f = take(`(?:(el|este|esta|el proximo|proximo|el otro)\\s+)?(${DIAS.join("|")})`);
    if (f) {
      const target = DIAS.indexOf(f.groups[1]);
      let diff = (target - today.getDay() + 7) % 7;
      const esEste = f.groups[0] === "este" || f.groups[0] === "esta";
      if (diff === 0 && !esEste) diff = 7;
      date = toISO(addDays(today, diff));
    }
  }
  if (!date) {
    f = take(`(?:el\\s+)?(\\d{1,2})\\s+de\\s+(${MESES.join("|")})(?:\\s+(?:de|del)\\s+(\\d{4}))?`);
    if (f) {
      const d = Number(f.groups[0]);
      const m = MESES.indexOf(f.groups[1]);
      let y = f.groups[2] ? Number(f.groups[2]) : today.getFullYear();
      let cand = new Date(y, m, d);
      if (!f.groups[2] && cand < today) cand = new Date(y + 1, m, d);
      if (cand.getDate() === d) date = toISO(cand);
    }
  }
  if (!date) {
    f = take(`(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?`);
    if (f) {
      const d = Number(f.groups[0]);
      const m = Number(f.groups[1]) - 1;
      let y = f.groups[2] ? Number(f.groups[2].length === 2 ? "20" + f.groups[2] : f.groups[2]) : today.getFullYear();
      let cand = new Date(y, m, d);
      if (!f.groups[2] && cand < today) cand = new Date(y + 1, m, d);
      if (m >= 0 && m < 12 && cand.getDate() === d) date = toISO(cand);
    }
  }
  if (!date) {
    f = take(`en (\\d{1,2}|${NUM_RE}) dias?`);
    if (f) date = toISO(addDays(today, NUM[f.groups[0]] ?? Number(f.groups[0])));
  }
  if (!date) {
    f = take(`(?:la )?(?:otra|proxima) semana`);
    if (f) date = toISO(addDays(today, ((8 - today.getDay()) % 7) || 7)); // lunes siguiente
  }
  if (!date) {
    f = take(`el (\\d{1,2})`);
    if (f) {
      const d = Number(f.groups[0]);
      if (d >= 1 && d <= 31) {
        let cand = new Date(today.getFullYear(), today.getMonth(), d);
        if (cand < today) cand = new Date(today.getFullYear(), today.getMonth() + 1, d);
        if (cand.getDate() === d) date = toISO(cand);
      }
    }
  }

  let time = null;
  if (hour !== null) time = formatTime(hour, minute);
  else if (part) time = PARTES[part];

  return {
    date,
    time,
    hasDate: Boolean(date),
    hasTime: hour !== null,
    title: spans.length ? removeSpans(text, spans) : String(text ?? "").trim(),
  };
}
