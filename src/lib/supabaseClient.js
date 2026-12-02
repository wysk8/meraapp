import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// La app funciona en MODO LOCAL: se entra solo con PIN y los datos quedan
// guardados en el celular (con copia de seguridad descargable en Mi perfil).
//
// La sincronización con Supabase (correo + contraseña, datos en la nube) solo
// se activa si además de las dos variables existe VITE_SYNC=on. Así, aunque
// Vercel tenga las variables viejas, la app no depende de un Supabase apagado.
export const supabaseEnabled = Boolean(url && anonKey && import.meta.env.VITE_SYNC === "on");

export const supabase = supabaseEnabled ? createClient(url, anonKey) : null;
