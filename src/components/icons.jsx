// Íconos propios de MeraPela, en el espíritu del ícono de la app:
// figuras redondeadas, de un color cada una (check rojo, $ verde, idea naranja…).
// `filled`: figura llena con el dibujo en blanco (sección activa, títulos).
// Sin `filled`: solo contorno, en el color del texto.

const base = (size) => ({ width: size, height: size, viewBox: "0 0 24 24", fill: "none", "aria-hidden": true, strokeLinecap: "round", strokeLinejoin: "round" });

function paint(filled, color) {
  return {
    shape: filled ? { fill: color, stroke: color, strokeWidth: 1.6 } : { fill: "none", stroke: color, strokeWidth: 1.9 },
    glyph: filled ? "#FFFFFF" : color,
  };
}

export function IconHoy({ size = 24, color = "currentColor", filled = false }) {
  const p = paint(filled, color);
  return (
    <svg {...base(size)}>
      <circle cx="12" cy="12" r="5" {...p.shape} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <line key={a} x1="12" y1="2.6" x2="12" y2="4.4" stroke={color} strokeWidth="2" transform={`rotate(${a} 12 12)`} />
      ))}
      {filled && <path d="M10 12.2l1.4 1.4 2.8-2.9" stroke={p.glyph} strokeWidth="1.9" />}
    </svg>
  );
}

export function IconVueltas({ size = 24, color = "currentColor", filled = false }) {
  const p = paint(filled, color);
  return (
    <svg {...base(size)}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5.5" {...p.shape} />
      <path d="M8 12.4l2.7 2.7L16.2 9.4" stroke={p.glyph} strokeWidth="2.2" />
    </svg>
  );
}

export function IconAgenda({ size = 24, color = "currentColor", filled = false }) {
  const p = paint(filled, color);
  return (
    <svg {...base(size)}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="4.5" {...p.shape} />
      <line x1="8.3" y1="3" x2="8.3" y2="7" stroke={color} strokeWidth="2.2" />
      <line x1="15.7" y1="3" x2="15.7" y2="7" stroke={color} strokeWidth="2.2" />
      <line x1="4" y1="10" x2="20" y2="10" stroke={p.glyph} strokeWidth="1.6" />
      {[[8.2, 13.6], [12, 13.6], [15.8, 13.6], [8.2, 17], [12, 17]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.05" fill={p.glyph} />
      ))}
    </svg>
  );
}

export function IconPlata({ size = 24, color = "currentColor", filled = false }) {
  const p = paint(filled, color);
  return (
    <svg {...base(size)}>
      <circle cx="12" cy="12" r="9" {...p.shape} />
      <path d="M14.6 9.3c-.5-.9-1.5-1.4-2.7-1.4-1.5 0-2.6.8-2.6 2 0 1.3 1.1 1.7 2.7 2 1.6.3 2.8.8 2.8 2.1 0 1.2-1.2 2.1-2.8 2.1-1.3 0-2.3-.6-2.8-1.5M12 6.4v11.2" stroke={p.glyph} strokeWidth="1.9" />
    </svg>
  );
}

export function IconContenido({ size = 24, color = "currentColor", filled = false }) {
  const p = paint(filled, color);
  return (
    <svg {...base(size)}>
      <rect x="2.8" y="5" width="18.4" height="14" rx="4.5" {...p.shape} />
      <path d="M10.3 9.3v5.4l4.6-2.7z" fill={p.glyph} stroke={p.glyph} strokeWidth="1.2" />
    </svg>
  );
}

export function IconIdea({ size = 24, color = "currentColor", filled = false }) {
  const p = paint(filled, color);
  return (
    <svg {...base(size)}>
      <path d="M12 2.8a6.3 6.3 0 0 0-3.8 11.3c.7.5 1.1 1.2 1.1 2.1v.9h5.4v-.9c0-.9.4-1.6 1.1-2.1A6.3 6.3 0 0 0 12 2.8z" {...p.shape} />
      <line x1="9.6" y1="20.4" x2="14.4" y2="20.4" stroke={color} strokeWidth="2" />
      {filled && <path d="M12 7.2v3.6M10.4 9.2h3.2" stroke={p.glyph} strokeWidth="1.8" />}
    </svg>
  );
}

export function IconCandado({ size = 24, color = "currentColor", filled = false }) {
  const p = paint(filled, color);
  return (
    <svg {...base(size)}>
      <path d="M8 10.5V8a4 4 0 1 1 8 0v2.5" stroke={color} strokeWidth="2" />
      <rect x="4.5" y="10.5" width="15" height="10" rx="3.5" {...p.shape} />
      <circle cx="12" cy="15.5" r="1.4" fill={p.glyph} />
    </svg>
  );
}

export function IconSalio({ size = 24, color = "currentColor" }) {
  return (
    <svg {...base(size)}>
      <path d="M12 18V6M7 11l5-5 5 5" stroke={color} strokeWidth="2.4" />
    </svg>
  );
}

export function IconEntro({ size = 24, color = "currentColor" }) {
  return (
    <svg {...base(size)}>
      <path d="M12 6v12M7 13l5 5 5-5" stroke={color} strokeWidth="2.4" />
    </svg>
  );
}

// Ícono dentro de un cuadro redondeado de color.
export function IconTile({ icon: Icon, color, size = 40 }) {
  return (
    <span className="flex items-center justify-center shrink-0" style={{ width: size, height: size, borderRadius: size * 0.32, background: `color-mix(in srgb, ${color} 15%, transparent)` }}>
      <Icon size={size * 0.62} color={color} filled />
    </span>
  );
}
