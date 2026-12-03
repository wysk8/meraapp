// Lógica del agente de contenido (servidor). Separada de api/agente.js para
// poder probarla sin Vercel. Archivos que empiezan con "_" no son rutas.
//
// Qué hace:
// 1. YouTube (si hay YOUTUBE_API_KEY): trae los últimos videos REALES de los
//    canales de Mera y de la competencia, con vistas, likes y comentarios.
// 2. Claude (ANTHROPIC_API_KEY) analiza esos datos + lo que Mera tiene en la
//    app, y busca en la web (TikTok no tiene API pública: se investiga con
//    búsqueda web) para sacar qué funciona y ideas nuevas.
// Nada se inventa: si un dato no se pudo traer, se dice.

export const MODELO = "claude-sonnet-5-5";
const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const YT = "https://www.googleapis.com/youtube/v3";

const recortar = (s, n) => String(s ?? "").trim().slice(0, n);
const lista = (l, max, n = 80) =>
  (Array.isArray(l) ? l : [])
    .map((x) => recortar(x, n))
    .filter(Boolean)
    .slice(0, max);

// Limpia y limita lo que manda la app (nadie puede mandar un libro y gastar de más).
export function limpiarEntrada(body = {}) {
  const c = body.cuentas || {};
  return {
    cuentas: { youtube: lista(c.youtube, 3), tiktok: lista(c.tiktok, 3), kick: lista(c.kick, 3), instagram: lista(c.instagram, 3) },
    competencia: lista(body.competencia, 8),
    enfoque: recortar(body.enfoque, 400),
    misVideos: (Array.isArray(body.misVideos) ? body.misVideos : []).slice(0, 40).map((v) => ({
      titulo: recortar(v.titulo, 120),
      red: recortar(v.red, 20),
      etapa: recortar(v.etapa, 20),
    })),
    ideasActuales: lista(body.ideasActuales, 40, 120),
  };
}

const esCanalYouTube = (s) => /^@|youtube\.com|^UC[\w-]{20,}$/.test(s);

function handleDe(s) {
  const m = s.match(/youtube\.com\/(@[\w.-]+)/i) || s.match(/^(@[\w.-]+)$/);
  if (m) return { forHandle: m[1] };
  const id = s.match(/(UC[\w-]{20,})/);
  if (id) return { id: id[1] };
  return null;
}

// Trae un canal de YouTube y sus últimos videos con números reales.
export async function canalYouTube(entrada, key, fetcher = fetch, max = 12) {
  const q = handleDe(entrada);
  if (!q) return { entrada, error: "No parece un canal de YouTube (usa @nombre o el link)." };
  const p = new URLSearchParams({ part: "snippet,statistics,contentDetails", key, ...q });
  const r1 = await fetcher(`${YT}/channels?${p}`);
  if (!r1.ok) return { entrada, error: `YouTube respondió ${r1.status}` };
  const ch = (await r1.json()).items?.[0];
  if (!ch) return { entrada, error: "Canal no encontrado" };
  const uploads = ch.contentDetails?.relatedPlaylists?.uploads;
  const r2 = await fetcher(`${YT}/playlistItems?${new URLSearchParams({ part: "contentDetails", playlistId: uploads, maxResults: String(max), key })}`);
  const ids = r2.ok ? ((await r2.json()).items || []).map((i) => i.contentDetails.videoId) : [];
  let videos = [];
  if (ids.length) {
    const r3 = await fetcher(`${YT}/videos?${new URLSearchParams({ part: "snippet,statistics,contentDetails", id: ids.join(","), key })}`);
    if (r3.ok)
      videos = ((await r3.json()).items || []).map((v) => ({
        titulo: v.snippet.title,
        fecha: v.snippet.publishedAt?.slice(0, 10),
        duracion: v.contentDetails?.duration,
        vistas: Number(v.statistics?.viewCount ?? 0),
        likes: Number(v.statistics?.likeCount ?? 0),
        comentarios: Number(v.statistics?.commentCount ?? 0),
        url: `https://www.youtube.com/watch?v=${v.id}`,
      }));
  }
  return {
    entrada,
    nombre: ch.snippet.title,
    url: `https://www.youtube.com/${ch.snippet.customUrl || `channel/${ch.id}`}`,
    suscriptores: ch.statistics?.hiddenSubscriberCount ? null : Number(ch.statistics?.subscriberCount ?? 0),
    totalVideos: Number(ch.statistics?.videoCount ?? 0),
    videos,
  };
}

export function armarPrompt(e, yt, hoy) {
  return `Eres el analista de contenido de "Mera Pela" (Mera), creador y streamer de Bogotá, Colombia. Hoy es ${hoy}.
Tu trabajo: analizar su contenido y el de su nicho/competencia, y proponer ideas NUEVAS de videos que tengan buenas probabilidades de funcionar.

REGLAS
- Usa solo datos reales: los de YouTube que te paso abajo y lo que encuentres con la búsqueda web. No inventes cifras, cuentas ni videos. Si algo no lo pudiste verificar, dilo.
- TikTok, Kick e Instagram no tienen datos aquí: investígalos con búsqueda web (perfiles, videos virales del nicho, tendencias en Colombia). Si no encuentras algo, dilo.
- Si no te pasaron competencia, identifica tú 3 a 5 creadores colombianos parecidos a Mera (busca en la web) y explica por qué se parecen.
- No repitas ideas que Mera ya tiene.
- Español de Colombia, directo y sin relleno. Ideas concretas que Mera pueda grabar esta semana con poco presupuesto.

CUENTAS DE MERA
${JSON.stringify(e.cuentas)}

COMPETENCIA / NICHO QUE ÉL ELIGIÓ
${e.competencia.length ? e.competencia.join(", ") : "(ninguna: búscala tú)"}

LO QUE QUIERE ENFOCAR
${e.enfoque || "(nada en especial)"}

SU CONTENIDO EN LA APP (en proceso y publicado)
${e.misVideos.length ? e.misVideos.map((v) => `- [${v.red}/${v.etapa}] ${v.titulo}`).join("\n") : "(vacío)"}

IDEAS QUE YA TIENE (no las repitas)
${e.ideasActuales.length ? e.ideasActuales.map((t) => `- ${t}`).join("\n") : "(ninguna)"}

DATOS REALES DE YOUTUBE (API oficial)
${yt.length ? JSON.stringify(yt) : "(no hay: falta la clave de YouTube o no hay canales de YouTube)"}

Investiga con la búsqueda web lo que necesites (máximo unas 6 búsquedas). Al final responde SOLO con un bloque \`\`\`json con esta forma exacta:
{
  "resumen": "3-4 frases: cómo va Mera y qué está pasando en su nicho",
  "loQueFunciona": ["patrones concretos que se ven en los datos (de Mera y del nicho), cada uno con el dato que lo respalda"],
  "competencia": [{"nombre": "", "red": "", "queHace": "", "leccion": "qué puede tomar Mera de ahí"}],
  "ideas": [{"titulo": "", "red": "TikTok|YouTube|Kick|Instagram", "formato": "short, video largo, stream, reel…", "gancho": "primera frase o primeros 3 segundos", "porque": "por qué puede funcionar, según el análisis"}],
  "noVerificado": ["lo que no se pudo confirmar"]
}
Da entre 6 y 10 ideas.`;
}

// Llama a Claude con búsqueda web. Maneja "pause_turn" (búsquedas largas).
export async function preguntarClaude(prompt, apiKey, fetcher = fetch) {
  const messages = [{ role: "user", content: prompt }];
  let data;
  for (let vuelta = 0; vuelta < 4; vuelta++) {
    const r = await fetcher(ANTHROPIC_URL, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: MODELO,
        max_tokens: 6000,
        messages,
        tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 6, user_location: { type: "approximate", city: "Bogotá", country: "CO", timezone: "America/Bogota" } }],
      }),
    });
    if (!r.ok) {
      const t = await r.text().catch(() => "");
      throw new Error(`Claude respondió ${r.status}${t ? `: ${t.slice(0, 200)}` : ""}`);
    }
    data = await r.json();
    if (data.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: data.content });
  }
  return data;
}

// Saca el JSON final y las fuentes citadas de la respuesta.
export function leerRespuesta(data) {
  const bloques = data?.content || [];
  const texto = bloques.filter((b) => b.type === "text").map((b) => b.text).join("");
  const fuentes = new Map();
  for (const b of bloques) {
    for (const c of b.citations || []) if (c.url) fuentes.set(c.url, c.title || c.url);
  }
  const m = texto.match(/```json\s*([\s\S]*?)```/) || texto.match(/(\{[\s\S]*\})/);
  if (!m) throw new Error("El agente no devolvió el análisis en el formato esperado.");
  let r;
  try {
    r = JSON.parse(m[1]);
  } catch {
    throw new Error("El agente devolvió un análisis que no se pudo leer.");
  }
  const arr = (x) => (Array.isArray(x) ? x : []);
  return {
    resumen: String(r.resumen || ""),
    loQueFunciona: arr(r.loQueFunciona).map(String),
    competencia: arr(r.competencia),
    ideas: arr(r.ideas).filter((i) => i && i.titulo),
    noVerificado: arr(r.noVerificado).map(String),
    fuentes: [...fuentes].map(([url, titulo]) => ({ url, titulo })).slice(0, 20),
    busquedas: data?.usage?.server_tool_use?.web_search_requests ?? 0,
  };
}

export async function analizar(body, env, { fetcher = fetch, hoy = new Date().toISOString().slice(0, 10) } = {}) {
  const e = limpiarEntrada(body);
  const canales = [...e.cuentas.youtube, ...e.competencia.filter(esCanalYouTube)];
  const yt = [];
  if (env.YOUTUBE_API_KEY) {
    for (const c of canales.slice(0, 8)) {
      try {
        yt.push(await canalYouTube(c, env.YOUTUBE_API_KEY, fetcher));
      } catch (err) {
        yt.push({ entrada: c, error: String(err.message || err) });
      }
    }
  }
  const data = await preguntarClaude(armarPrompt(e, yt, hoy), env.ANTHROPIC_API_KEY, fetcher);
  const r = leerRespuesta(data);
  return {
    ...r,
    youtube: yt.map((c) => ({ nombre: c.nombre || c.entrada, url: c.url, suscriptores: c.suscriptores ?? null, videos: c.videos?.length ?? 0, error: c.error })),
    sinYouTube: !env.YOUTUBE_API_KEY,
    fecha: new Date().toISOString(),
  };
}
