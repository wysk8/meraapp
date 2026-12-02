// Estructura de la app: una sola columna centrada y el menú SIEMPRE abajo
// (en el celular, barra fija; en pantallas grandes, barra flotante centrada).
// La sección activa se marca con una píldora que se desliza al cambiar.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Plus, X, User } from "lucide-react";
import { T } from "../lib/tokens.js";
import { toast } from "../lib/toast.js";
import { vibrar } from "../lib/fx.js";
import CaptureBox, { ROUTE, SAVED_IN } from "./CaptureBox.jsx";
import { Toaster } from "./ui.jsx";
import { IconHoy, IconVueltas, IconAgenda, IconPlata, IconContenido } from "./icons.jsx";

export const NAV = [
  { path: "/", label: "Hoy", icon: IconHoy, color: T.orange },
  { path: "/pendientes", label: "Vueltas", icon: IconVueltas, color: T.brand },
  { path: "/agenda", label: "Agenda", icon: IconAgenda, color: T.blue },
  { path: "/plata", label: "Plata", icon: IconPlata, color: T.green },
  { path: "/contenido", label: "Contenido", icon: IconContenido, color: T.orange },
];

const SHEET_TITLE = { ingreso: "Entró plata", salida: "Gasté" };

export default function Layout() {
  const [sheet, setSheet] = useState(null); // null | { forced, kind }
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const openCapture = useCallback((opts = {}) => {
    vibrar(10);
    setSheet(opts);
  }, []);

  const onSaved = (r) => {
    setSheet(null);
    const route = ROUTE[r.type];
    const aqui = pathname === route.split("?")[0];
    toast(`Guardado en ${SAVED_IN[r.type]}`, aqui ? {} : { action: "Ver", onAction: () => navigate(route) });
  };

  useEffect(() => {
    setSheet(null);
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (!sheet) return;
    const onKey = (e) => e.key === "Escape" && setSheet(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sheet]);

  // ---------- píldora que se desliza ----------
  const navRef = useRef(null);
  const [pill, setPill] = useState(null);
  const activeIndex = NAV.findIndex((n) => (n.path === "/" ? pathname === "/" : pathname.startsWith(n.path)));
  useLayoutEffect(() => {
    const measure = () => {
      const nav = navRef.current;
      const el = nav?.querySelector(`[data-nav="${activeIndex}"]`);
      if (!nav || !el) return setPill(null);
      const a = nav.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      setPill({ left: b.left - a.left, width: b.width, color: NAV[activeIndex].color });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [activeIndex]);

  return (
    <div className="min-h-screen" style={{ background: T.bg }}>
      <main
        className="max-w-[640px] mx-auto px-4 md:px-6 pb-[168px] md:pb-32 screen-in"
        key={pathname}
        style={{ paddingTop: pathname === "/" ? 0 : "max(16px, env(safe-area-inset-top, 0px))" }}
      >
        <Outlet context={{ openCapture }} />
      </main>

      {/* ---------- Celular: botón anotar ---------- */}
      <button
        onClick={() => openCapture()}
        aria-label="Anotar algo"
        className="md:hidden fixed right-4 z-20 h-14 pl-4 pr-5 rounded-full flex items-center gap-2 text-[15px] font-bold tap"
        style={{ bottom: "calc(88px + env(safe-area-inset-bottom, 0px))", background: T.brand, color: T.onBrand, boxShadow: "0 10px 28px color-mix(in srgb, var(--brand) 40%, transparent)" }}
      >
        <Plus size={22} strokeWidth={2.6} /> Anotar
      </button>

      {/* ---------- Menú abajo ---------- */}
      <nav
        aria-label="Secciones"
        className="fixed z-20 inset-x-0 bottom-0 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:bottom-5 md:rounded-[28px] md:card"
        style={{ background: T.surface, borderTop: `1px solid ${T.line}`, paddingBottom: "max(6px, env(safe-area-inset-bottom, 0px))", boxShadow: "0 10px 30px rgba(0,0,0,0.12)" }}
      >
        <div ref={navRef} className="relative flex items-center gap-1 px-1.5 pt-1.5 md:p-1.5">
          {pill && (
            <span
              aria-hidden
              className="absolute top-1.5 md:top-1.5 h-[60px] rounded-2xl"
              style={{ left: pill.left, width: pill.width, background: `color-mix(in srgb, ${pill.color} 13%, transparent)`, transition: "left 320ms cubic-bezier(0.34, 1.4, 0.5, 1), width 320ms, background-color 320ms" }}
            />
          )}
          {NAV.map((n, i) => (
            <NavLink key={n.path} to={n.path} end={n.path === "/"} data-nav={i} onClick={() => vibrar(8)} className="relative flex-1 md:flex-none tap rounded-2xl">
              {({ isActive }) => (
                <span className="flex flex-col items-center justify-center gap-1 h-[60px] md:w-[92px]">
                  <span className={isActive ? "pop-in" : ""} key={isActive ? "on" : "off"}>
                    <n.icon size={25} filled={isActive} color={isActive ? n.color : "var(--faint)"} />
                  </span>
                  <span className="text-[11px] font-bold" style={{ color: isActive ? T.text : T.dim }}>{n.label}</span>
                </span>
              )}
            </NavLink>
          ))}
          <span className="hidden md:block w-px h-9 mx-1" style={{ background: T.line }} />
          <NavLink to="/perfil" aria-label="Mi perfil" className="hidden md:flex tap rounded-2xl">
            {({ isActive }) => (
              <span className="flex flex-col items-center justify-center gap-1 h-[60px] w-[72px] rounded-2xl" style={{ background: isActive ? T.surface2 : "transparent" }}>
                <User size={22} color={isActive ? "var(--text)" : "var(--faint)"} />
                <span className="text-[11px] font-bold" style={{ color: isActive ? T.text : T.dim }}>Perfil</span>
              </span>
            )}
          </NavLink>
          <button onClick={() => openCapture()} className="hidden md:flex h-[52px] ml-1 pl-4 pr-5 rounded-[20px] items-center gap-2 text-[15px] font-bold tap" style={{ background: T.brand, color: T.onBrand }}>
            <Plus size={20} strokeWidth={2.6} /> Anotar
          </button>
        </div>
      </nav>

      {/* ---------- Hoja para anotar (arriba, para que el teclado no la tape) ---------- */}
      {sheet && (
        <div className="fixed inset-0 z-40 flex items-start md:justify-center md:pt-[14vh] fade-in" style={{ background: "rgba(10,10,12,0.55)", backdropFilter: "blur(3px)" }} onClick={() => setSheet(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Anotar"
            className="w-full md:max-w-xl px-4 pb-5 rounded-b-[30px] md:rounded-[30px] sheet-down"
            style={{ background: T.bg, paddingTop: "calc(12px + env(safe-area-inset-top, 0px))" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <p className="text-[21px] font-extrabold" style={{ color: T.text }}>{SHEET_TITLE[sheet.kind] || "Anotar"}</p>
              <button onClick={() => setSheet(null)} aria-label="Cerrar" className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center tap">
                <X size={22} color={T.dim} />
              </button>
            </div>
            <CaptureBox
              autoFocus
              examples={!sheet.forced && !sheet.kind}
              forced={sheet.forced || null}
              initialKind={sheet.kind || null}
              placeholder={sheet.kind === "ingreso" ? "Ej: donaciones del stream 50 mil" : sheet.kind ? "Ej: almuerzo 15000" : undefined}
              hint={sheet.kind ? "Escribe en qué y cuánto. Lo puedes cambiar antes de guardar." : undefined}
              onSaved={onSaved}
            />
          </div>
        </div>
      )}

      <Toaster />
    </div>
  );
}
