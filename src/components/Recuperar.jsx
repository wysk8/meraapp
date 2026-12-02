// Pantallas del código de recuperación (mismo fondo que el PIN):
// - CodigoNuevo: se muestra una vez al crear el PIN. Hay que guardarlo.
// - Recuperar: "Olvidé mi PIN" → escribir el código → crear PIN nuevo.
//   Si también se perdió el código, último recurso: borrar todo (2 pasos).

import { useState } from "react";
import { Copy, Check, ShieldCheck, ArrowLeft, Trash2 } from "lucide-react";
import { checkRecuperacion } from "../lib/pin.js";
import { vibrar } from "../lib/fx.js";
import { Logo, Photo } from "./ui.jsx";

const TXT = "#F3F1EC";
const DIM = "rgba(243,241,236,0.66)";

function Fondo({ label, children }) {
  return (
    <div className="fixed inset-0 z-[90] flex flex-col overflow-y-auto" style={{ background: "#0F0F11", color: TXT }} role="dialog" aria-label={label}>
      <Photo src="/assets/photos/hero-bogota.jpg" position="center 60%" moving fade="rgba(15,15,17,0.97)" />
      <div className="relative flex-1 flex flex-col items-center px-6 text-center" style={{ paddingTop: "max(48px, env(safe-area-inset-top, 0px))", paddingBottom: "max(28px, env(safe-area-inset-bottom, 0px))" }}>
        <div className="w-full max-w-[360px] flex flex-col items-center">{children}</div>
      </div>
    </div>
  );
}

const btn = "w-full h-[54px] rounded-2xl text-[16px] font-extrabold tap flex items-center justify-center gap-2";

export function CodigoNuevo({ codigo, onDone }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado(true);
      vibrar(12);
    } catch {
      /* sin portapapeles: igual se puede anotar */
    }
  };
  return (
    <Fondo label="Tu código de recuperación">
      <span className="w-16 h-16 rounded-3xl flex items-center justify-center pop-in" style={{ background: "rgba(62,224,138,0.16)" }}>
        <ShieldCheck size={34} color="#3EE08A" />
      </span>
      <h1 className="mt-5 text-[26px] font-extrabold" style={{ letterSpacing: "-0.02em" }}>Guarda este código</h1>
      <p className="mt-2 text-[15px]" style={{ color: DIM }}>
        Si un día olvidas el PIN, con este código creas uno nuevo sin perder nada. Tómale captura o anótalo.
      </p>
      <p className="mt-7 w-full rounded-3xl py-5 text-[34px] font-extrabold tracking-[0.14em] select-all" style={{ background: "rgba(243,241,236,0.1)", border: "1px solid rgba(243,241,236,0.14)", fontVariantNumeric: "tabular-nums" }} aria-label={`Código ${codigo.split("").join(" ")}`}>
        {codigo}
      </p>
      <button onClick={copiar} className="mt-3 h-11 px-4 rounded-full text-[14px] font-bold tap flex items-center gap-2" style={{ color: TXT, background: "rgba(243,241,236,0.08)" }}>
        {copiado ? <Check size={16} /> : <Copy size={16} />} {copiado ? "Copiado" : "Copiar código"}
      </button>
      <p className="mt-6 text-[13px]" style={{ color: "rgba(243,241,236,0.5)" }}>Solo se muestra esta vez. Puedes sacar uno nuevo en Mi perfil.</p>
      <button onClick={onDone} className={`${btn} mt-6`} style={{ background: "#FF5A5F", color: "#fff" }}>
        Ya lo guardé
      </button>
    </Fondo>
  );
}

export function Recuperar({ onOk, onVolver, onBorrarTodo }) {
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");
  const [paso, setPaso] = useState("codigo"); // codigo | sinCodigo | confirmar
  const [revisando, setRevisando] = useState(false);

  const probar = async (e) => {
    e.preventDefault();
    if (!codigo.trim()) return;
    setRevisando(true);
    const ok = await checkRecuperacion(codigo);
    setRevisando(false);
    if (ok) {
      vibrar(20);
      onOk();
    } else {
      vibrar([40, 50, 40]);
      setError("Ese código no es. Revisa letras y números.");
    }
  };

  if (paso !== "codigo") {
    return (
      <Fondo label="Empezar de nuevo">
        <span className="w-16 h-16 rounded-3xl flex items-center justify-center" style={{ background: "rgba(255,90,95,0.16)" }}>
          <Trash2 size={30} color="#FF8A8D" />
        </span>
        <h1 className="mt-5 text-[26px] font-extrabold">¿Sin PIN y sin código?</h1>
        <p className="mt-2 text-[15px]" style={{ color: DIM }}>
          La única salida es borrar todo lo de la app en este celular y empezar de cero. Si bajaste una copia de seguridad, la puedes cargar después en Mi perfil.
        </p>
        {paso === "sinCodigo" ? (
          <button onClick={() => setPaso("confirmar")} className={`${btn} mt-8`} style={{ background: "rgba(255,90,95,0.18)", color: "#FF8A8D" }}>
            Borrar todo y empezar de nuevo
          </button>
        ) : (
          <button onClick={onBorrarTodo} className={`${btn} mt-8`} style={{ background: "#FF5A5F", color: "#fff" }}>
            Sí, borrar todo
          </button>
        )}
        <button onClick={() => setPaso("codigo")} className={`${btn} mt-3`} style={{ color: TXT, background: "rgba(243,241,236,0.08)" }}>
          Mejor no, volver
        </button>
      </Fondo>
    );
  }

  return (
    <Fondo label="Recuperar PIN">
      <button onClick={onVolver} aria-label="Volver" className="self-start -ml-2 w-11 h-11 rounded-full flex items-center justify-center tap">
        <ArrowLeft size={22} color={TXT} />
      </button>
      <Logo size={64} className="floaty" />
      <h1 className="mt-5 text-[26px] font-extrabold">¿Olvidaste el PIN?</h1>
      <p className="mt-2 text-[15px]" style={{ color: DIM }}>Escribe el código de recuperación que guardaste al crear el PIN.</p>
      <form onSubmit={probar} className="w-full mt-7 flex flex-col gap-3">
        <input
          value={codigo}
          onChange={(e) => {
            setCodigo(e.target.value.toUpperCase());
            setError("");
          }}
          aria-label="Código de recuperación"
          placeholder="ABCD-1234"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          className="w-full h-[60px] rounded-2xl text-center text-[24px] font-extrabold tracking-[0.12em] outline-none"
          style={{ background: "rgba(243,241,236,0.1)", color: TXT, border: `1.5px solid ${error ? "#FF5A5F" : "rgba(243,241,236,0.16)"}` }}
        />
        <p className="min-h-[20px] text-[14px] font-semibold" style={{ color: "#FF8A8D" }} role="alert">{error}</p>
        <button type="submit" disabled={revisando || !codigo.trim()} className={btn} style={{ background: "#FF5A5F", color: "#fff", opacity: codigo.trim() ? 1 : 0.5 }}>
          Crear PIN nuevo
        </button>
      </form>
      <button onClick={() => setPaso("sinCodigo")} className="mt-6 h-11 px-3 text-[14px] font-bold tap" style={{ color: DIM }}>
        Tampoco tengo el código
      </button>
    </Fondo>
  );
}
