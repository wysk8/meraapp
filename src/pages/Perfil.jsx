import { useState } from "react";
import { LogOut, Sun, Moon, Smartphone, AlertTriangle, Lock, KeyRound } from "lucide-react";
import { T } from "../lib/tokens.js";
import { useAuth } from "../hooks/useAuth.js";
import { useData } from "../data/DataProvider.jsx";
import { useLock } from "../lib/lockContext.js";
import { getTheme, setTheme } from "../lib/theme.js";
import { toast } from "../lib/toast.js";
import { PageHeader, Logo, Tabs, Button } from "../components/ui.jsx";

/* global __APP_VERSION__, __BUILD_DATE__ */
const VERSION = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "dev";
const BUILD = typeof __BUILD_DATE__ !== "undefined" ? __BUILD_DATE__ : "";

export default function Perfil() {
  const { user, authRequired, signOut } = useAuth();
  const { habits, settings } = useData();
  const lock = useLock();
  const [tema, setTema] = useState(getTheme);
  const [quitando, setQuitando] = useState(false);
  const todoEnNube = habits.cloud && settings.cloud;

  const cambiarTema = (t) => {
    setTema(t);
    setTheme(t);
  };

  return (
    <div className="flex flex-col gap-5 rise">
      <PageHeader title="Mi perfil" photo="/assets/photos/gaming.jpg" photoPosition="center 40%" sinPerfil />

      <section className="card p-4 flex items-center gap-3.5">
        <Logo size={54} />
        <div className="min-w-0">
          <p className="text-[18px] font-extrabold" style={{ color: T.text }}>MeraPela</p>
          <p className="text-[14px] break-all" style={{ color: T.dim }}>{authRequired ? user?.email ?? "Sesión activa" : "Modo local, sin cuenta"}</p>
        </div>
      </section>

      {/* PIN */}
      <section className="card p-4 flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ background: lock.pinActivo ? T.greenSoft : T.surface2 }}>
            <KeyRound size={20} color={lock.pinActivo ? "var(--green)" : "var(--dim)"} />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[16px] font-extrabold" style={{ color: T.text }}>Entrar con PIN</p>
            <p className="text-[13px]" style={{ color: T.dim }}>
              {lock.pinActivo ? "Activado en este celular. Se pide al abrir la app y tras 2 minutos fuera." : "Abre la app con 4 números en vez del correo."}
            </p>
          </div>
        </div>
        {lock.pinActivo ? (
          <div className="grid grid-cols-2 gap-2">
            <Button variant="soft" onClick={() => lock.crearPin()}>Cambiar PIN</Button>
            {quitando ? (
              <Button
                variant="danger"
                onClick={() => {
                  lock.quitarPin();
                  setQuitando(false);
                  toast("PIN quitado de este celular");
                }}
              >
                ¿Seguro? Quitar
              </Button>
            ) : (
              <Button variant="ghost" onClick={() => setQuitando(true)}>Quitar PIN</Button>
            )}
            <Button full className="col-span-2" onClick={() => lock.bloquear()}>
              <Lock size={17} /> Bloquear ahora
            </Button>
          </div>
        ) : (
          <Button full onClick={() => lock.crearPin()}>
            <KeyRound size={17} /> Crear PIN
          </Button>
        )}
      </section>

      <section className="flex flex-col gap-2.5">
        <p className="text-[14px] font-bold" style={{ color: T.dim }}>Apariencia</p>
        <Tabs
          value={tema}
          onChange={cambiarTema}
          options={[
            { value: "auto", label: "Automático" },
            { value: "light", label: "Claro" },
            { value: "dark", label: "Oscuro" },
          ]}
        />
        <p className="text-[13px] flex items-center gap-1.5" style={{ color: T.dim }}>
          {tema === "auto" ? <Smartphone size={14} /> : tema === "light" ? <Sun size={14} /> : <Moon size={14} />}
          {tema === "auto" ? "Sigue el modo claro u oscuro del celular." : tema === "light" ? "Siempre claro." : "Siempre oscuro."}
        </p>
      </section>

      <p className="text-[14px]" style={{ color: T.dim }}>
        {authRequired ? "Tus datos se guardan en tu cuenta y solo tú los ves." : "Sin Supabase configurado: los datos quedan solo en este navegador."}
      </p>

      {authRequired && !todoEnNube && (
        <section className="rounded-2xl p-4 flex gap-3" style={{ background: T.orangeSoft }}>
          <AlertTriangle size={20} color="var(--orange)" className="shrink-0 mt-0.5" />
          <p className="text-[14px]" style={{ color: T.text }}>
            {!habits.cloud && "Los hábitos "}
            {!habits.cloud && !settings.cloud && "y "}
            {!settings.cloud && "la meta diaria "}
            se están guardando solo en este celular. Falta crear sus tablas en Supabase (archivo <code>supabase/v2.sql</code>).
          </p>
        </section>
      )}

      {authRequired && (
        <Button variant="danger" onClick={signOut} className="self-start">
          <LogOut size={17} /> Cerrar sesión
        </Button>
      )}

      <p className="mt-2 text-[13px]" style={{ color: T.faint }}>
        Versión {VERSION}
        {BUILD && ` · ${BUILD}`}
      </p>
    </div>
  );
}
