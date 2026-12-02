// Anillo de progreso animado (el "cómo va el día").

import { useCountUp } from "../hooks/useCountUp.js";

export default function Ring({ pct = 0, size = 92, stroke = 9, color = "#3EE08A", track = "rgba(243,241,236,0.14)", children }) {
  const anim = useCountUp(pct, 900);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c * (1 - Math.min(100, Math.max(0, anim)) / 100);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={off} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children ?? <span className="text-[22px] font-extrabold">{Math.round(anim)}%</span>}</div>
    </div>
  );
}
