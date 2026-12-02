// Efectos para que la app se sienta viva (y se vea bien en video):
// vibración corta al tocar y confeti al terminar cosas.
// Todo se apaga solo si el celular tiene "reducir movimiento".

import { FX_COLORS } from "./tokens.js";

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function vibrar(ms = 12) {
  try {
    if (!reduced()) navigator.vibrate?.(ms);
  } catch {
    /* no todos los celulares lo permiten */
  }
}

// Confeti con canvas, sin librerías. origin en píxeles de la pantalla.
export function confeti({ x, y, cantidad = 90, fuerza = 1 } = {}) {
  if (typeof document === "undefined" || reduced()) return;
  const canvas = document.createElement("canvas");
  if (!canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: 80 });
  document.body.appendChild(canvas);
  ctx.scale(dpr, dpr);

  const ox = x ?? W / 2;
  const oy = y ?? H * 0.35;
  const piezas = Array.from({ length: cantidad }, () => {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3;
    const vel = (6 + Math.random() * 9) * fuerza;
    return {
      x: ox,
      y: oy,
      vx: Math.cos(ang) * vel,
      vy: Math.sin(ang) * vel,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.35,
      c: FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)],
      redondo: Math.random() < 0.3,
    };
  });

  const inicio = performance.now();
  const DUR = 1900;
  const frame = (t) => {
    const p = (t - inicio) / DUR;
    ctx.clearRect(0, 0, W, H);
    for (const q of piezas) {
      q.vy += 0.32;
      q.vx *= 0.985;
      q.x += q.vx;
      q.y += q.vy;
      q.r += q.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p * p);
      ctx.translate(q.x, q.y);
      ctx.rotate(q.r);
      ctx.fillStyle = q.c;
      if (q.redondo) {
        ctx.beginPath();
        ctx.arc(0, 0, q.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else ctx.fillRect(-q.w / 2, -q.h / 2, q.w, q.h * 0.6);
      ctx.restore();
    }
    if (p < 1) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

// Confeti saliendo de un elemento (p. ej. el check que se tocó).
export function confetiDesde(el, opts = {}) {
  const r = el?.getBoundingClientRect?.();
  if (!r) return confeti(opts);
  confeti({ x: r.left + r.width / 2, y: r.top + r.height / 2, ...opts });
}
