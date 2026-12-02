import { useState } from "react";
import { useAuth } from "../hooks/useAuth.js";
import { Logo, Photo } from "../components/ui.jsx";

const TXT = "#F3F1EC";

export default function ResetPassword() {
  const { updatePassword } = useAuth();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const { error } = await updatePassword(password);
    if (error) setError(/session/i.test(error.message) ? "El link ya venció o se abrió en otro navegador. Pide uno nuevo." : error.message);
    else setDone(true);
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center px-6 overflow-hidden" style={{ background: "#0F0F11", color: TXT }}>
      <Photo src="/assets/photos/hero-bogota.jpg" position="center 60%" fade="rgba(15,15,17,0.97)" />
      <form onSubmit={submit} className="relative w-full max-w-sm flex flex-col gap-3">
        <Logo size={68} />
        <h1 className="mt-3 text-[28px] font-extrabold">Contraseña nueva</h1>
        <p className="mb-3 text-[15px]" style={{ color: "rgba(243,241,236,0.66)" }}>Mínimo 6 caracteres.</p>
        {!done && (
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Contraseña nueva"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            className="h-[52px] px-4 rounded-2xl outline-none"
            style={{ background: "rgba(243,241,236,0.10)", border: "1.5px solid rgba(243,241,236,0.16)", color: TXT, fontSize: 16 }}
          />
        )}
        {error && <p className="text-[14px] font-semibold" style={{ color: "#FF8A8D" }}>{error}</p>}
        {done ? (
          <>
            <p className="text-[14px] font-semibold" style={{ color: "#3EE08A" }}>Listo, tu contraseña quedó cambiada.</p>
            <a href="/" className="h-[52px] rounded-2xl text-[16px] font-extrabold flex items-center justify-center" style={{ background: "#FF4146", color: "#fff" }}>Entrar a MeraPela</a>
          </>
        ) : (
          <button type="submit" className="h-[52px] rounded-2xl text-[16px] font-extrabold tap" style={{ background: "#FF4146", color: "#fff" }}>Guardar contraseña</button>
        )}
      </form>
    </div>
  );
}
