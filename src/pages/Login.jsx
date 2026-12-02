import { useState } from "react";
import { useAuth } from "../hooks/useAuth.js";
import { Logo, Photo } from "../components/ui.jsx";

// Traduce los errores más comunes de Supabase.
function mensaje(error) {
  const m = error?.message || "";
  if (/invalid login/i.test(m)) return "Correo o contraseña incorrectos.";
  if (/already registered/i.test(m)) return "Ese correo ya tiene cuenta. Entra con tu contraseña.";
  if (/rate limit|too many/i.test(m)) return "Se enviaron muchos correos. Espera una hora e intenta de nuevo.";
  if (/password should be/i.test(m)) return "La contraseña debe tener al menos 6 caracteres.";
  if (/fetch|network/i.test(m)) return "Sin conexión. Revisa el internet.";
  return m || "Algo falló. Intenta otra vez.";
}

const TXT = "#F3F1EC";
const DIM = "rgba(243,241,236,0.66)";

// Solo se usa la primera vez (o tras cerrar sesión). Después se entra con PIN.
export default function Login() {
  const { signInWithPassword, signUp, resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState("in"); // in | up | recover
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const cambiar = (m) => {
    setMode(m);
    setError("");
    setInfo("");
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    try {
      if (mode === "recover") {
        const { error } = await resetPassword(email);
        if (error) setError(mensaje(error));
        else setInfo("Listo. Revisa tu correo (también spam) para poner una contraseña nueva.");
      } else {
        const { error } = mode === "in" ? await signInWithPassword(email, password) : await signUp(email, password);
        if (error) setError(mensaje(error));
      }
    } catch (err) {
      setError(mensaje(err));
    }
    setBusy(false);
  };

  const input = "h-[52px] px-4 rounded-2xl outline-none w-full";
  const inputStyle = { background: "rgba(243,241,236,0.10)", border: "1.5px solid rgba(243,241,236,0.16)", color: TXT, fontSize: 16, backdropFilter: "blur(10px)" };

  return (
    <div className="min-h-screen relative flex flex-col justify-end md:justify-center md:items-center overflow-hidden" style={{ background: "#0F0F11", color: TXT }}>
      <Photo src="/assets/photos/hero-bogota.jpg" position="center 60%" moving fade="rgba(15,15,17,0.97)" />
      <form onSubmit={submit} className="relative w-full max-w-sm mx-auto flex flex-col gap-3 px-6 rise" style={{ paddingBottom: "max(32px, env(safe-area-inset-bottom, 0px))" }}>
        <Logo size={78} className="floaty" />
        <h1 className="mt-3 text-[34px] font-extrabold leading-tight" style={{ letterSpacing: "-0.03em" }}>
          {mode === "up" ? "Crea tu cuenta" : mode === "recover" ? "Recupera tu cuenta" : "Bienvenido a MeraPela"}
        </h1>
        <p className="mb-3 text-[15px]" style={{ color: DIM }}>
          {mode === "in" ? "Entra una vez con tu correo. Después abres la app con tu PIN." : mode === "up" ? "Con tu correo y una contraseña." : "Te mandamos un link para cambiar la contraseña."}
        </p>

        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Correo" type="email" autoComplete="email" required className={input} style={inputStyle} />
        {mode !== "recover" && (
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Contraseña"
            type="password"
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            minLength={6}
            required
            className={input}
            style={inputStyle}
          />
        )}

        {error && <p className="text-[14px] font-semibold" style={{ color: "#FF8A8D" }} role="alert">{error}</p>}
        {info && <p className="text-[14px] font-semibold" style={{ color: "#3EE08A" }} role="status">{info}</p>}

        <button type="submit" disabled={busy} className="h-[54px] rounded-2xl text-[16px] font-extrabold tap" style={{ background: "#FF4146", color: "#fff", opacity: busy ? 0.6 : 1, boxShadow: "0 10px 28px rgba(255,65,70,0.35)" }}>
          {busy ? "…" : mode === "in" ? "Entrar" : mode === "up" ? "Crear cuenta" : "Enviar link"}
        </button>

        <div className="flex flex-col items-start mt-1">
          {mode === "in" && (
            <>
              <button type="button" onClick={() => cambiar("recover")} className="h-11 text-[14px] font-semibold tap" style={{ color: DIM }}>¿Olvidaste tu contraseña?</button>
              <button type="button" onClick={() => cambiar("up")} className="h-11 text-[14px] font-semibold tap" style={{ color: DIM }}>¿No tienes cuenta? Créala</button>
            </>
          )}
          {mode !== "in" && (
            <button type="button" onClick={() => cambiar("in")} className="h-11 text-[14px] font-semibold tap" style={{ color: DIM }}>← Volver a entrar</button>
          )}
        </div>
      </form>
    </div>
  );
}
