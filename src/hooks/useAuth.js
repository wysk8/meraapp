import { useEffect, useState } from "react";
import { supabase, supabaseEnabled } from "../lib/supabaseClient.js";

// Sin Supabase configurado, la app funciona sin login (modo local, un solo
// usuario). Con las variables de entorno de Supabase, exige sesión real.
// La sesión queda guardada en el celular: el correo se pone una sola vez y
// después se entra con el PIN (ver lib/pin.js).
export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(supabaseEnabled);

  useEffect(() => {
    if (!supabaseEnabled) return;
    supabase.auth
      .getSession()
      .then(({ data }) => setUser(data.session?.user ?? null))
      .catch((e) => console.error("Sesión:", e))
      .finally(() => setLoading(false));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signInWithPassword = (email, password) => supabase.auth.signInWithPassword({ email, password });
  const signUp = (email, password) => supabase.auth.signUp({ email, password });
  const signOut = () => (supabaseEnabled ? supabase.auth.signOut() : Promise.resolve());
  const resetPassword = (email) => supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
  const updatePassword = (newPassword) => supabase.auth.updateUser({ password: newPassword });

  return { user, loading, authRequired: supabaseEnabled, signInWithPassword, signUp, signOut, resetPassword, updatePassword };
}
