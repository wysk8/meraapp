import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Las pruebas corren con la hora de Bogotá, como el celular de Mera.
process.env.TZ = "America/Bogota";

export default defineConfig({
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify("test"), __BUILD_DATE__: JSON.stringify("") },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.js"],
    env: { TZ: "America/Bogota", VITE_SUPABASE_URL: "", VITE_SUPABASE_ANON_KEY: "" },
  },
});
