// Pantalla del PIN: para abrir la app (unlock) o para crear uno nuevo
// (create → confirmar). Teclado grande, puntos que se llenan, vibra y
// tiembla si el PIN está mal. Fondo: Bogotá de noche, moviéndose despacio.

import { useCallback, useEffect, useState } from "react";
import { Delete } from "lucide-react";
import { PIN_LENGTH, checkPin, setPin, esperaRestante } from "../lib/pin.js";
import { saludo } from "../lib/date.js";
import { vibrar, confeti } from "../lib/fx.js";
import { Logo, Photo } from "./ui.jsx";

const TXT = "#F3F1EC";
const DIM = "rgba(243,241,236,0.66)";

export default function PinScreen({ mode = "unlock", primeraVez = false, onDone, onSkip, skipLabel = "Ahora no", onForgot, forgotLabel = "Olvidé mi PIN" }) {
  const [step, setStep] = useState(mode === "create" ? "create" : "unlock"); // unlock | create | confirm
  const [pin, setPinValue] = useState("");
  const [primero, setPrimero] = useState("");
  const [error, setError] = useState("");
  const [shake, setShake] = useState(0);
  const [espera, setEspera] = useState(() => esperaRestante());
  const [ok, setOk] = useState(false);

  // Cuenta regresiva si hubo muchos intentos fallidos.
  useEffect(() => {
    if (espera <= 0) return;
    const id = setInterval(() => setEspera(esperaRestante()), 500);
    return () => clearInterval(id);
  }, [espera]);

  const fallar = (msg) => {
    vibrar([40, 50, 40]);
    setError(msg);
    setShake((n) => n + 1);
    setTimeout(() => setPinValue(""), 380);
  };

  const completo = useCallback(
    async (valor) => {
      if (step === "unlock") {
        const r = await checkPin(valor);
        if (r.ok) {
          setOk(true);
          vibrar(20);
          setTimeout(() => onDone?.(), 260);
        } else if (r.esperaMs) {
          setEspera(r.esperaMs);
          fallar("Demasiados intentos. Espera un momento.");
        } else fallar(`PIN incorrecto · te quedan ${r.intentosRestantes} ${r.intentosRestantes === 1 ? "intento" : "intentos"}`);
      } else if (step === "create") {
        setPrimero(valor);
        setStep("confirm");
        setPinValue("");
        setError("");
      } else if (valor === primero) {
        await setPin(valor);
        setOk(true);
        vibrar(25);
        confeti({ cantidad: 70 });
        setTimeout(() => onDone?.(), 700);
      } else {
        setStep("create");
        setPrimero("");
        fallar("No coinciden. Escríbelo otra vez.");
      }
    },
    [step, primero, onDone]
  );

  const tecla = (d) => {
    if (espera > 0 || ok || pin.length >= PIN_LENGTH) return;
    vibrar(8);
    setError("");
    const next = pin + d;
    setPinValue(next);
    if (next.length === PIN_LENGTH) setTimeout(() => completo(next), 120);
  };
  const borrar = () => {
    vibrar(6);
    setPinValue((p) => p.slice(0, -1));
  };

  // Teclado físico (computador).
  useEffect(() => {
    const onKey = (e) => {
      if (/^\d$/.test(e.key)) tecla(e.key);
      else if (e.key === "Backspace") borrar();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const titulo = step === "unlock" ? `${saludo()}, Mera` : step === "create" ? (primeraVez ? "Bienvenido a MeraPela" : "Crea tu PIN") : "Repite tu PIN";
  const sub =
    espera > 0
      ? `Espera ${Math.ceil(espera / 1000)} s para intentar otra vez`
      : step === "unlock"
        ? "Escribe tu PIN para entrar"
        : step === "create"
          ? primeraVez
            ? "Crea un PIN de 4 números para entrar"
            : "4 números para abrir la app"
          : "Para confirmar";

  return (
    <div className="fixed inset-0 z-[90] flex flex-col overflow-hidden" style={{ background: "#0F0F11", color: TXT }} role="dialog" aria-label={titulo}>
      <Photo src="/assets/photos/hero-bogota.jpg" position="center 60%" moving fade="rgba(15,15,17,0.96)" />
      <div className="relative flex-1 flex flex-col items-center justify-between px-6" style={{ paddingTop: "max(40px, env(safe-area-inset-top, 0px))", paddingBottom: "max(24px, env(safe-area-inset-bottom, 0px))" }}>
        <div className="flex flex-col items-center text-center mt-[4vh]">
          <Logo size={76} className={`floaty ${ok ? "pop-in" : ""}`} />
          <h1 className="mt-5 text-[28px] font-extrabold" style={{ letterSpacing: "-0.02em" }}>{titulo}</h1>
          <p className="mt-1 text-[15px] font-medium" style={{ color: DIM }}>{sub}</p>

          <div key={shake} className={`mt-7 flex gap-4 ${shake ? "shake" : ""}`} aria-label={`${pin.length} de ${PIN_LENGTH} números`}>
            {Array.from({ length: PIN_LENGTH }, (_, i) => {
              const lleno = i < pin.length;
              return (
                <span
                  key={i}
                  className={`w-4 h-4 rounded-full transition-all duration-150 ${lleno ? "pop-in" : ""}`}
                  style={{
                    background: ok ? "#3EE08A" : lleno ? TXT : "transparent",
                    border: `2px solid ${ok ? "#3EE08A" : error ? "#FF5A5F" : "rgba(243,241,236,0.55)"}`,
                    transform: lleno ? "scale(1.1)" : "scale(1)",
                  }}
                />
              );
            })}
          </div>
          <p className="mt-4 min-h-[20px] text-[14px] font-semibold" style={{ color: "#FF8A8D" }} role="alert">{error}</p>
        </div>

        <div className="w-full max-w-[320px]">
          <div className="grid grid-cols-3 gap-x-6 gap-y-3.5">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
              <Key key={d} onClick={() => tecla(d)} label={d} disabled={espera > 0} />
            ))}
            <div className="flex items-center justify-center">
              {(step === "unlock" && onForgot) || (step !== "unlock" && onSkip) ? (
                <button onClick={step === "unlock" ? onForgot : onSkip} className="h-[74px] w-full text-[13px] font-bold tap" style={{ color: DIM }}>
                  {step === "unlock" ? forgotLabel : skipLabel}
                </button>
              ) : null}
            </div>
            <Key onClick={() => tecla("0")} label="0" disabled={espera > 0} />
            <div className="flex items-center justify-center">
              <button onClick={borrar} aria-label="Borrar número" disabled={!pin.length} className="h-[74px] w-[74px] rounded-full flex items-center justify-center tap" style={{ opacity: pin.length ? 1 : 0.35 }}>
                <Delete size={26} color={TXT} />
              </button>
            </div>
          </div>
          {step !== "unlock" && (
            <p className="mt-5 text-center text-[12px] leading-relaxed" style={{ color: "rgba(243,241,236,0.5)" }}>
              El PIN se guarda cifrado solo en este celular y nunca sale de aquí.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Key({ label, onClick, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="mx-auto h-[74px] w-[74px] rounded-full flex items-center justify-center text-[30px] font-semibold tap"
      style={{ background: "rgba(243,241,236,0.11)", color: TXT, backdropFilter: "blur(10px)", border: "1px solid rgba(243,241,236,0.08)", opacity: disabled ? 0.4 : 1 }}
    >
      {label}
    </button>
  );
}
