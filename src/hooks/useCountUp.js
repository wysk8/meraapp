import { useEffect, useRef, useState } from "react";

// Número que sube (o baja) animado hasta `target`. Arranca desde el valor
// anterior, así un cambio pequeño no reinicia desde cero.
export function useCountUp(target, duration = 800) {
  const [val, setVal] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      from.current = target;
      setVal(target);
      return;
    }
    let raf;
    let start;
    const a = from.current;
    const step = (ts) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = a + (target - a) * eased;
      setVal(p === 1 ? target : v);
      from.current = v;
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}
