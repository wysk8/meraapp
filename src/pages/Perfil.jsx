import { useRef, useState } from "react";
import { LogOut, Sun, Moon, Smartphone, AlertTriangle, Lock, KeyRound, Download } from "lucide-react";
import { descargarCopia, restaurarCopia } from "../lib/backup.js";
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
  const [restaurando, setRestaurando] = useState(null); // texto del archivo elegido, esperando confirmar
  const archivo = useRef(null);

  const elegirArchivo = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setRestaurando(await f.text());
  };
  const confirmarRestaurar = () => {
    try {
      const n = restaurarCopia(restaurando);
      toast(`Copia cargada (${n} ${n === 1 ? "parte" : "partes"}). Recargando…`, { tone: "win" });
      setTimeout(() => window.location.reload(), 900);
    } catch (err) {
      toast(err.message, { tone: "error" });
    }
    setRestaurando(null);
  };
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
          <p className="text-[14px] break-all" style={{ color: T.dim }}>{authRequired ? user?.email ?? "Sesión activa" : "Entras con tu PIN · datos en este celular"}</p>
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
              {lock.pinActivo ? "Se pide al abrir la app y tras 2 minutos fuera." : "Abre la app con 4 números."}
            </p>
          </div>
        </div>
        {lock.pinActivo ? (
          <div className="grid grid-cols-2 gap-2">
            <Button variant="soft" onClick={() => lock.crearPin()}>Cambiar PIN</Button>
            {lock.obligatorio ? (
              <Button variant="ghost" onClick={() => lock.nuevoCodigo()}>
                <span className="whitespace-nowrap">Código nuevo</span>
              </Button>
            ) : quitando ? (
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

      {lock.obligatorio && (
        <p className="text-[13px] -mt-3 px-1" style={{ color: T.dim }}>
          ¿Olvidaste el PIN? En la pantalla del PIN toca "Olvidé mi PIN" y usa tu código de recuperación. "Código nuevo" saca otro y el anterior deja de servir.
        </p>
      )}

      {/* Copia de seguridad */}
      <section className="card p-4 flex flex-col gap-3">
        <div>
          <p className="text-[16px] font-extrabold" style={{ color: T.text }}>Copia de seguridad</p>
          <p className="text-[13px]" style={{ color: T.dim }}>
            {authRequired
              ? "Tus datos están en tu cuenta. Igual puedes bajar una copia de lo que hay en este celular."
              : "Todo se guarda en este celular. Baja una copia de vez en cuando (por ejemplo, cada semana) por si cambias de celular o se borra el navegador."}
          </p>
        </div>
        {restaurando ? (
          <div className="rounded-2xl p-3 flex flex-col gap-2.5" style={{ background: T.orangeSoft }}>
            <p className="text-[14px]" style={{ color: T.text }}>Lo de la copia reemplaza lo que hay ahora en este celular. ¿Seguro?</p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="ghost" onClick={() => setRestaurando(null)}>Cancelar</Button>
              <Button onClick={confirmarRestaurar}>Sí, cargar</Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="soft"
              onClick={() => {
                const n = descargarCopia();
                toast(n ? "Copia descargada" : "Todavía no hay nada que copiar");
              }}
            >
              <Download size={17} /> <span className="whitespace-nowrap">Bajar copia</span>
            </Button>
            <Button variant="ghost" onClick={() => archivo.current?.click()}>
              <span className="whitespace-nowrap">Cargar copia</span>
            </Button>
          </div>
        )}
        <input ref={archivo} type="file" accept="application/json,.json" className="hidden" aria-label="Archivo de copia" onChange={elegirArchivo} />
      </section>

      {authRequired && <p className="text-[14px]" style={{ color: T.dim }}>Tus datos se guardan en tu cuenta y solo tú los ves.</p>}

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
