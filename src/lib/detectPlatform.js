// Detecta la plataforma mencionada en una frase.
// "video de carreras kick" → { platform: "Kick", title: "video de carreras" }
// Los nombres de red se quitan del título; las palabras de formato
// ("short", "reel") se dejan porque dicen qué es la pieza.

import { norm, findWord, removeSpans } from "./text.js";

// El orden importa: una red explícita gana sobre un formato
// ("short del bug para tiktok" → TikTok).
const KEYWORDS = [
  { core: "tiktok|tik tok", contenido: "TikTok", texto: "TikTok", strip: true },
  { core: "kick", contenido: "Kick", texto: "Kick", strip: true },
  { core: "instagram|insta|ig", contenido: "Reels", texto: "Instagram", strip: true },
  { core: "shorts?", contenido: "Shorts", texto: "YouTube", strip: false },
  { core: "reels?", contenido: "Reels", texto: "Instagram", strip: false },
  { core: "youtube|yt", contenido: "YouTube", texto: "YouTube", strip: true },
];

// variant "contenido": Kick / YouTube / Shorts / TikTok / Reels (columna content.platform).
// variant "texto": Kick / YouTube / TikTok / Instagram (para Ideas).
export function detectPlatform(text, variant = "contenido") {
  const s = norm(text);
  for (const k of KEYWORDS) {
    const f = findWord(s, k.core);
    if (!f) continue;
    let platform = k[variant];
    if (k.core.startsWith("youtube") && variant === "contenido" && findWord(s, "shorts?")) platform = "Shorts";
    const title = k.strip ? removeSpans(text, [f]) : String(text).trim();
    return { platform, title: title || String(text).trim() };
  }
  return null;
}
