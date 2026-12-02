import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import PinScreen from "./components/PinScreen.jsx";
import Login from "./pages/Login.jsx";
import Inicio from "./pages/Inicio.jsx";
import Pendientes from "./pages/Pendientes.jsx";
import Agenda from "./pages/Agenda.jsx";
import Plata from "./pages/Plata.jsx";
import Contenido from "./pages/Contenido.jsx";
import Perfil from "./pages/Perfil.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import { useAuth } from "./hooks/useAuth.js";
import { DataProvider } from "./data/DataProvider.jsx";
import { LockContext } from "./lib/lockContext.js";
import { hasPin, clearPin, pinOfrecido, marcarPinOfrecido, hasRecuperacion, crearRecuperacion, borrarTodo, BLOQUEO_TRAS_MS } from "./lib/pin.js";
import { CodigoNuevo, Recuperar } from "./components/Recuperar.jsx";
import { T } from "./lib/tokens.js";

// Rutas (las de antes siguen funcionando: links guardados, accesos directos).
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Inicio />} />
        <Route path="/pendientes" element={<Pendientes />} />
        <Route path="/vueltas" element={<Navigate to="/pendientes" replace />} />
        <Route path="/agenda" element={<Agenda />} />
        <Route path="/plata" element={<Plata />} />
        <Route path="/contenido" element={<Contenido />} />
        <Route path="/ideas" element={<Navigate to="/contenido?tab=ideas" replace />} />
        <Route path="/stats" element={<Navigate to="/contenido?tab=numeros" replace />} />
        <Route path="/ia" element={<Navigate to="/" replace />} />
        <Route path="/perfil" element={<Perfil />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

// Bloqueo con PIN: se pide al abrir la app y al volver tras un rato fuera.
// obligatorio (modo local): la primera vez hay que crear el PIN, se muestra el
// código de recuperación y "Olvidé mi PIN" pide ese código.
// Con cuenta (VITE_SYNC=on): el PIN es opcional ("Ahora no") y olvidarlo
// devuelve al correo.
export function PinGate({ children, obligatorio = false, onForgot, forgotLabel }) {
  const [pinActivo, setPinActivo] = useState(hasPin);
  const [modo, setModo] = useState(() => (hasPin() ? "unlock" : obligatorio ? "first" : pinOfrecido() ? null : "offer"));
  const [codigo, setCodigo] = useState(null);
  const fuera = useRef(null);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "hidden") fuera.current = Date.now();
      else if (fuera.current && hasPin() && Date.now() - fuera.current > BLOQUEO_TRAS_MS) setModo((m) => m ?? "unlock");
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const nuevoCodigo = useCallback(async () => {
    setCodigo(await crearRecuperacion());
    setModo("codigo");
  }, []);

  const api = useMemo(
    () => ({
      pinActivo,
      obligatorio,
      bloquear: () => hasPin() && setModo("unlock"),
      crearPin: () => setModo("create"),
      nuevoCodigo,
      quitarPin: () => {
        if (obligatorio) return;
        clearPin();
        setPinActivo(false);
      },
    }),
    [pinActivo, obligatorio, nuevoCodigo]
  );

  const creado = useCallback(async () => {
    setPinActivo(hasPin());
    marcarPinOfrecido();
    // Primer PIN en modo local (o tras recuperar sin código guardado): mostrar código.
    if (obligatorio && !hasRecuperacion()) return nuevoCodigo();
    setModo(null);
  }, [obligatorio, nuevoCodigo]);

  const olvide = useCallback(async () => {
    if (obligatorio) return setModo("recuperar");
    clearPin();
    setPinActivo(false);
    setModo(null);
    await onForgot?.();
  }, [obligatorio, onForgot]);

  const tapado = modo && modo !== "create";
  return (
    <LockContext.Provider value={api}>
      {/* La app sigue montada detrás (no se recarga al desbloquear), pero oculta. */}
      <div aria-hidden={tapado ? true : undefined} style={tapado ? { visibility: "hidden" } : undefined}>
        {children}
      </div>
      {modo === "unlock" && <PinScreen mode="unlock" onDone={() => setModo(null)} onForgot={olvide} forgotLabel={forgotLabel} />}
      {(modo === "first" || modo === "offer" || modo === "create" || modo === "repin") && (
        <PinScreen
          mode="create"
          primeraVez={modo === "first"}
          onDone={creado}
          onSkip={
            modo === "offer"
              ? () => {
                  marcarPinOfrecido();
                  setModo(null);
                }
              : modo === "create"
                ? () => setModo(null)
                : undefined
          }
          skipLabel={modo === "create" ? "Cancelar" : "Ahora no"}
        />
      )}
      {modo === "codigo" && codigo && (
        <CodigoNuevo
          codigo={codigo}
          onDone={() => {
            setCodigo(null);
            setModo(null);
          }}
        />
      )}
      {modo === "recuperar" && (
        <Recuperar
          onOk={() => {
            clearPin();
            setModo("repin");
          }}
          onVolver={() => setModo("unlock")}
          onBorrarTodo={() => {
            borrarTodo();
            window.location.reload();
          }}
        />
      )}
    </LockContext.Provider>
  );
}

export default function App() {
  const { user, loading, authRequired, signOut } = useAuth();

  // El link de recuperación de contraseña va primero, aunque no haya sesión lista.
  if (window.location.pathname === "/reset-password") return <ResetPassword />;
  if (authRequired && loading) return <div style={{ background: T.bg, minHeight: "100vh" }} />;
  if (authRequired && !user) return <Login />;

  return (
    // Modo local (normal): solo PIN, obligatorio. Con cuenta: "Olvidé mi PIN" vuelve al correo.
    <PinGate obligatorio={!authRequired} onForgot={authRequired ? signOut : undefined} forgotLabel={authRequired ? "Entrar con correo" : "Olvidé mi PIN"}>
      <DataProvider userId={user?.id ?? null}>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </DataProvider>
    </PinGate>
  );
}
