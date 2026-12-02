import { createContext, useContext } from "react";

// Lo que Mi perfil necesita del bloqueo con PIN.
export const LockContext = createContext({ pinActivo: false, bloquear: () => {}, crearPin: () => {}, quitarPin: () => {} });
export const useLock = () => useContext(LockContext);
