// Piezas visuales compartidas. Todo con zonas de toque de 44 px o más.

import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Check, User, RotateCcw, X, Plus } from "lucide-react";
import { T, PLATFORM_COLOR } from "../lib/tokens.js";
import { subscribeToasts } from "../lib/toast.js";
import { vibrar, confetiDesde } from "../lib/fx.js";
import { IconTile } from "./icons.jsx";

export const LOGO = "/pwa-192.png";

// ---------- Marca ----------
export function Logo({ size = 36, className = "" }) {
  return <img src={LOGO} alt="MeraPela" width={size} height={size} className={`shrink-0 ${className}`} style={{ width: size, height: size, borderRadius: size * 0.26 }} />;
}

// Foto de fondo con el tratamiento de la app: zoom (las fotos traen manchas de
// grafiti en los bordes), menos color y un degradado oscuro abajo.
export function Photo({ src, position = "center", zoom = 1.18, className = "", fade = "rgba(15,15,17,0.92)", moving = false }) {
  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      <img
        src={src}
        alt=""
        className={`w-full h-full object-cover ${moving ? "kenburns" : ""}`}
        style={{ objectPosition: position, transform: moving ? undefined : `scale(${zoom})`, filter: "saturate(0.6) brightness(0.8) contrast(1.05)" }}
      />
      <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, rgba(15,15,17,0.15) 0%, rgba(15,15,17,0.35) 45%, ${fade} 100%)` }} />
    </div>
  );
}


// Botones de arriba a la derecha en todas las pantallas: Anotar (+) y Mi perfil.
// onDark: sobre foto o portada oscura.
export function HeaderActions({ onDark = false, sinPerfil = false }) {
  const { openCapture } = useOutletContext() || {};
  const glass = { background: "rgba(15,15,17,0.45)", backdropFilter: "blur(8px)", border: "1px solid rgba(243,241,236,0.14)" };
  return (
    <div className="flex items-center gap-2 shrink-0">
      {openCapture && (
        <button
          onClick={() => openCapture()}
          aria-label="Anotar algo"
          className="w-11 h-11 rounded-full flex items-center justify-center tap"
          style={{ background: T.brand, boxShadow: "0 6px 18px color-mix(in srgb, var(--brand) 40%, transparent)" }}
        >
          <Plus size={23} color="#fff" strokeWidth={2.8} />
        </button>
      )}
      {!sinPerfil && (
        <Link to="/perfil" aria-label="Mi perfil" className={`w-11 h-11 rounded-full flex items-center justify-center tap ${onDark ? "" : "card"}`} style={onDark ? glass : { borderRadius: 999 }}>
          <User size={19} color={onDark ? "#F3F1EC" : "var(--dim)"} />
        </Link>
      )}
    </div>
  );
}

// ---------- Títulos ----------
export function PageHeader({ title, subtitle, icon: Icon, color = T.brand, photo, photoPosition, children, sinPerfil = false }) {
  if (photo) {
    return (
      <header className="relative rounded-[28px] overflow-hidden min-h-[172px] md:min-h-[196px] flex flex-col justify-end p-4 pt-16 mt-1" style={{ background: "var(--hero)" }}>
        <Photo src={photo} position={photoPosition} moving />
        <div className="absolute top-3 right-3 flex items-center gap-2">
          {children}
          <HeaderActions onDark sinPerfil={sinPerfil} />
        </div>
        <div className="relative flex items-center gap-2.5">
          {Icon && (
            <span className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0" style={{ background: "rgba(243,241,236,0.14)", backdropFilter: "blur(6px)" }}>
              <Icon size={27} color={color} filled />
            </span>
          )}
          <h1 className="text-[32px] md:text-[36px] font-extrabold leading-tight" style={{ color: "#F3F1EC", letterSpacing: "-0.025em" }}>
            {title}
          </h1>
        </div>
        {subtitle && <p className="relative mt-1 text-[15px] font-medium" style={{ color: "rgba(243,241,236,0.78)" }}>{subtitle}</p>}
      </header>
    );
  }
  return (
    <header className="flex items-start justify-between gap-3 pt-1">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          {Icon && <IconTile icon={Icon} color={color} size={40} />}
          <h1 className="text-[28px] md:text-[32px] font-extrabold leading-tight" style={{ color: T.text, letterSpacing: "-0.02em" }}>
            {title}
          </h1>
        </div>
        {subtitle && <p className="mt-1 text-[15px]" style={{ color: T.dim }}>{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {children}
        <HeaderActions sinPerfil={sinPerfil} />
      </div>
    </header>
  );
}

export function ProfileButton({ className = "" }) {
  return (
    <Link to="/perfil" aria-label="Mi perfil" className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 tap card ${className}`} style={{ borderRadius: 999 }}>
      <User size={19} color={T.dim} />
    </Link>
  );
}

export function SectionTitle({ children, right, className = "" }) {
  return (
    <div className={`flex items-center justify-between gap-3 mb-2 ${className}`}>
      <h2 className="text-[18px] font-extrabold" style={{ color: T.text, letterSpacing: "-0.015em" }}>{children}</h2>
      {right}
    </div>
  );
}

// ---------- Botones ----------
export function Button({ children, onClick, variant = "primary", type = "button", disabled, className = "", full = false, ...rest }) {
  const styles = {
    primary: { background: T.brand, color: T.onBrand, boxShadow: "0 6px 18px color-mix(in srgb, var(--brand) 30%, transparent)" },
    soft: { background: T.surface2, color: T.text },
    ghost: { background: "transparent", color: T.dim, border: `1.5px solid ${T.line}` },
    danger: { background: T.brandSoft, color: T.brand },
  }[variant];
  return (
    <button
      type={type}
      onClick={(e) => {
        vibrar(8);
        onClick?.(e);
      }}
      disabled={disabled}
      className={`h-12 px-5 rounded-2xl text-[15px] font-bold flex items-center justify-center gap-2 tap ${full ? "w-full" : ""} ${className}`}
      style={{ ...styles, opacity: disabled ? 0.5 : 1 }}
      {...rest}
    >
      {children}
    </button>
  );
}

export function CheckButton({ done, onClick, label, color = T.green }) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        if (!done) {
          vibrar(18);
          confetiDesde(e.currentTarget, { cantidad: 26, fuerza: 0.55 });
        }
        onClick();
      }}
      aria-label={label || (done ? "Marcar como no hecho" : "Marcar como hecho")}
      aria-pressed={done}
      className="w-12 h-12 -ml-2 flex items-center justify-center shrink-0 tap"
    >
      <span
        className={`w-[27px] h-[27px] rounded-full flex items-center justify-center transition-colors ${done ? "pop-in" : ""}`}
        style={{ border: `2px solid ${done ? color : T.faint}`, background: done ? color : "transparent" }}
      >
        {done && <Check size={15} color="#fff" strokeWidth={3.2} />}
      </span>
    </button>
  );
}

// Control segmentado (pestañas)
export function Tabs({ value, onChange, options }) {
  return (
    <div className="flex p-1 rounded-2xl gap-1 overflow-x-auto no-scrollbar" style={{ background: T.surface2 }} role="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="tab"
            aria-selected={active}
            onClick={() => {
              vibrar(6);
              onChange(o.value);
            }}
            className="flex-1 shrink-0 h-10 px-3 rounded-xl text-[14px] font-bold tap whitespace-nowrap"
            style={{ background: active ? T.surface : "transparent", color: active ? T.text : T.dim, boxShadow: active ? "var(--shadow)" : "none" }}
          >
            {o.label}
            {o.count != null && o.count > 0 && (
              <span className="ml-1.5 text-[12px] font-bold" style={{ color: active ? T.brand : T.faint }}>
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Chip({ active, onClick, children, color = T.brand, dot }) {
  return (
    <button
      onClick={() => {
        vibrar(6);
        onClick?.();
      }}
      aria-pressed={active}
      className="shrink-0 h-10 px-3.5 rounded-full text-[14px] font-semibold flex items-center gap-1.5 tap whitespace-nowrap"
      style={{
        background: active ? `color-mix(in srgb, ${color} 14%, transparent)` : T.surface,
        color: active ? color : T.dim,
        border: `1.5px solid ${active ? color : T.line}`,
      }}
    >
      {dot && <span className="w-2 h-2 rounded-full" style={{ background: dot }} />}
      {children}
    </button>
  );
}

export function ChipRow({ children, className = "" }) {
  return <div className={`flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-0 md:flex-wrap ${className}`}>{children}</div>;
}

// Plataforma: punto de color + nombre (no reproducimos los logos de las marcas).
export function PlatformPill({ platform }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold" style={{ color: T.dim }}>
      <span className="w-2 h-2 rounded-full shrink-0" style={{ background: PLATFORM_COLOR[platform] || T.faint }} />
      {platform === "Sin definir" ? "Sin red" : platform}
    </span>
  );
}

export function Badge({ children, color = T.dim }) {
  return (
    <span className="inline-flex items-center h-6 px-2 rounded-lg text-[12px] font-bold whitespace-nowrap" style={{ color, background: `color-mix(in srgb, ${color} 12%, transparent)` }}>
      {children}
    </span>
  );
}

// ---------- Estados ----------
export function Empty({ icon: Icon, children }) {
  return (
    <div className="py-8 flex flex-col items-center text-center gap-2">
      {Icon && <Icon size={26} color={T.faint} strokeWidth={1.8} />}
      <p className="text-[15px] max-w-[30ch]" style={{ color: T.dim }}>{children}</p>
    </div>
  );
}

export function LoadError({ what, onRetry }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl" style={{ background: T.brandSoft }}>
      <p className="text-[14px] font-medium" style={{ color: T.text }}>No se pudo cargar {what}.</p>
      <button onClick={onRetry} className="flex items-center gap-1.5 h-10 px-3 rounded-xl text-[14px] font-bold tap" style={{ background: T.brand, color: T.onBrand }}>
        <RotateCcw size={15} /> Reintentar
      </button>
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex flex-col gap-2 py-2" aria-label="Cargando">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-14 rounded-2xl shimmer" style={{ background: T.surface2 }} />
      ))}
    </div>
  );
}

export function CollectionState({ coll, what, children }) {
  if (coll.status === "loading") return <Loading />;
  if (coll.status === "error" && !coll.items.length) return <LoadError what={what} onRetry={coll.reload} />;
  return children;
}

// Lista agrupada dentro de una tarjeta, con separadores finos.
export function List({ children, className = "" }) {
  return <div className={`card overflow-hidden divide-y divide-[color:var(--line)] ${className}`}>{children}</div>;
}

// ---------- Hoja inferior (editar) ----------
export function Sheet({ open, onClose, title, children, footer }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center md:justify-center fade-in" style={{ background: "rgba(10,10,12,0.55)", backdropFilter: "blur(3px)" }} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full md:max-w-md max-h-[88vh] overflow-y-auto sheet-up rounded-t-[30px] md:rounded-[30px]"
        style={{ background: T.surface, paddingBottom: "calc(16px + env(safe-area-inset-bottom, 0px))" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 px-5 pt-2.5 pb-2" style={{ background: T.surface }}>
          <div className="mx-auto w-10 h-1.5 rounded-full md:hidden" style={{ background: T.line }} />
          <div className="flex items-center justify-between mt-2">
            <h2 className="text-[20px] font-extrabold" style={{ color: T.text }}>{title}</h2>
            <button onClick={onClose} aria-label="Cerrar" className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center tap">
              <X size={21} color={T.dim} />
            </button>
          </div>
        </div>
        <div className="px-5 flex flex-col gap-5">{children}</div>
        {footer && <div className="px-5 mt-6 flex flex-col gap-2.5">{footer}</div>}
      </div>
    </div>
  );
}

// Un grupo con título. No es <label>: dentro hay varios botones, y un
// <label> mandaría cada toque al primero de ellos.
export function Field({ label, children }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <span className="text-[13px] font-bold" style={{ color: T.dim }}>{label}</span>
      {children}
    </div>
  );
}

export function TextInput({ value, onChange, ...rest }) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-12 px-4 rounded-2xl outline-none w-full"
      style={{ background: T.surface2, color: T.text, fontSize: 16, border: "1.5px solid transparent" }}
      onFocus={(e) => (e.target.style.borderColor = "var(--brand)")}
      onBlur={(e) => (e.target.style.borderColor = "transparent")}
      {...rest}
    />
  );
}

// ---------- Avisos ----------
export function Toaster() {
  const [items, setItems] = useState([]);
  useEffect(
    () =>
      subscribeToasts((t) => {
        setItems((l) => [...l.slice(-2), t]);
        setTimeout(() => setItems((l) => l.filter((x) => x.id !== t.id)), t.duration);
      }),
    []
  );
  if (!items.length) return null;
  return (
    <div className="fixed inset-x-0 z-[60] flex flex-col items-center gap-2 px-4 pointer-events-none bottom-[calc(92px+env(safe-area-inset-bottom,0px))] md:bottom-28" aria-live="polite">
      {items.map((t) => (
        <div
          key={t.id}
          role="status"
          className="pointer-events-auto w-full max-w-md flex items-center gap-3 pl-4 pr-2 min-h-[54px] rounded-2xl sheet-up"
          style={{ background: t.tone === "error" ? "#B3161B" : t.tone === "win" ? "#127A3F" : "#1D1D21", color: "#F3F1EC", boxShadow: "0 10px 30px rgba(0,0,0,0.3)" }}
        >
          <p className="flex-1 text-[14px] font-semibold py-2">{t.message}</p>
          {t.action && (
            <button
              onClick={() => {
                t.onAction?.();
                setItems((l) => l.filter((x) => x.id !== t.id));
              }}
              className="h-10 px-3 rounded-xl text-[14px] font-extrabold tap"
              style={{ color: t.tone === "win" ? "#BFF5D4" : "#FF8A8D" }}
            >
              {t.action}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
