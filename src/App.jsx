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
import { hasPin, clearPin, pinOfrecido, marcarPinOfrecido, BLOQUEO_TRAS_MS } from "./lib/pin.js";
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
// La primera vez (sin PIN) se ofrece crear uno, con opción "Ahora no".
export function PinGate({ children, onForgot, forgotLabel }) {
  const [pinActivo, setPinActivo] = useState(hasPin);
  const [modo, setModo] = useState(() => (hasPin() ? "unlock" : pinOfrecido() ? null : "offer"));
  const fuera = useRef(null);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "hidden") fuera.current = Date.now();
      else if (fuera.current && hasPin() && Date.now() - fuera.current > BLOQUEO_TRAS_MS) setModo("unlock");
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const api = useMemo(
    () => ({
      pinActivo,
      bloquear: () => hasPin() && setModo("unlock"),
      crearPin: () => setModo("create"),
      quitarPin: () => {
        clearPin();
        setPinActivo(false);
      },
    }),
    [pinActivo]
  );

  const listo = useCallback(() => {
    setPinActivo(hasPin());
    setModo(null);
  }, []);

  const olvide = useCallback(async () => {
    clearPin();
    setPinActivo(false);
    setModo(null);
    await onForgot?.();
  }, [onForgot]);

  return (
    <LockContext.Provider value={api}>
      {/* La app sigue montada detrás (no se recarga al desbloquear), pero oculta. */}
      <div aria-hidden={modo === "unlock" ? true : undefined} style={modo === "unlock" ? { visibility: "hidden" } : undefined}>
        {children}
      </div>
      {modo === "unlock" && <PinScreen mode="unlock" onDone={listo} onForgot={olvide} forgotLabel={forgotLabel} />}
      {(modo === "offer" || modo === "create") && (
        <PinScreen
          mode="create"
          onDone={() => {
            marcarPinOfrecido();
            listo();
          }}
          onSkip={() => {
            marcarPinOfrecido();
            setModo(null);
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
    // Con cuenta: "Olvidé mi PIN" cierra la sesión y se vuelve a entrar con el correo.
    <PinGate onForgot={authRequired ? signOut : undefined} forgotLabel={authRequired ? "Entrar con correo" : "Olvidé mi PIN"}>
      <DataProvider userId={user?.id ?? null}>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </DataProvider>
    </PinGate>
  );
}
