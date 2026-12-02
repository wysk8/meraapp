// Sistema visual de MeraPela v3 — sale del ícono de la app:
// negro, corona roja, "MP" crema, y los íconos de plata (verde),
// idea (naranja), agenda y vuelta. Claro y oscuro siguen al celular.
// Los valores reales están en src/styles/globals.css; aquí solo se nombran.

export const T = {
  bg: "var(--bg)",
  surface: "var(--surface)",
  surface2: "var(--surface-2)",
  line: "var(--line)",
  text: "var(--text)",
  dim: "var(--dim)",
  faint: "var(--faint)",
  brand: "var(--brand)", // rojo de la corona: acción principal
  brandSoft: "var(--brand-soft)",
  onBrand: "#FFFFFF",
  green: "var(--green)", // plata
  greenSoft: "var(--green-soft)",
  orange: "var(--orange)", // ideas / contenido
  orangeSoft: "var(--orange-soft)",
  blue: "var(--blue)", // agenda
  blueSoft: "var(--blue-soft)",
  font: "'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
};

// Colores fijos para el confeti y la portada (se ven igual en claro y oscuro).
export const FX_COLORS = ["#FF4146", "#2FD27A", "#FF9A3C", "#6F8FFF", "#F3F1EC"];

export const STAGES = ["IDEA", "PLANIFICADO", "GRABANDO", "EDITANDO", "REVISION", "PUBLICADO"];
export const STAGE_LABEL = {
  IDEA: "Idea",
  PLANIFICADO: "Planeado",
  GRABANDO: "Grabando",
  EDITANDO: "Editando",
  REVISION: "Revisión",
  PUBLICADO: "Publicado",
};
export const STAGE_COLOR = {
  IDEA: T.faint,
  PLANIFICADO: T.blue,
  GRABANDO: T.brand,
  EDITANDO: T.orange,
  REVISION: T.orange,
  PUBLICADO: T.green,
};

export const LEVELS = ["urgente", "importante", "normal", "opcional"];
export const LEVEL_META = {
  urgente: { label: "Urgente", color: T.brand, weight: 0 },
  importante: { label: "Importante", color: T.orange, weight: 1 },
  normal: { label: "Normal", color: T.blue, weight: 2 },
  opcional: { label: "Opcional", color: T.faint, weight: 3 },
};

// Plataformas de contenido. "Shorts" y "Reels" son formatos, pero así se
// guardaron siempre en la tabla `content`, así que se conservan.
export const PLATFORMS = ["Kick", "YouTube", "Shorts", "TikTok", "Reels", "Sin definir"];
// Solo para el punto de color junto al nombre (no reproducimos logos de las marcas).
export const PLATFORM_COLOR = {
  Kick: "#3FD811",
  YouTube: "#FF2D2D",
  Shorts: "#FF2D2D",
  TikTok: "#25F4EE",
  Reels: "#E1306C",
  Instagram: "#E1306C",
  "Sin definir": "#9A979E",
};
export const IDEA_PLATFORMS = ["Kick", "YouTube", "TikTok", "Instagram", "Sin definir"];

export const POTENCIALES = ["Por evaluar", "Bajo", "Medio", "Alto"];

export const HABITS = [
  { key: "ejercicio", label: "Ejercicio" },
  { key: "estudio", label: "Estudio" },
];

export const META_DINERO_DEFAULT = 150000;
