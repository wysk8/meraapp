# MeraPela

App personal (PWA instalable) para organizar el día de Mera: vueltas, agenda, plata y contenido, con una sola caja para anotar todo y entrada con PIN.

**Producción:** https://meraapp-rust.vercel.app · **Repo:** github.com/wysk8/meraapp (rama `main`, Vercel despliega solo en cada push).

## Secciones (v3)

| Sección | Ruta | Para qué |
|---|---|---|
| Hoy | `/` | Portada con saludo, anillo "Tu día", entró/salió hoy, botones rápidos; anotar, hábitos, lo de hoy, mañana, contenido en marcha |
| Vueltas | `/pendientes` | Pendientes con o sin fecha; Hoy / Próximas / Hechas |
| Agenda | `/agenda` | Citas, grabaciones y streams con día y hora |
| Plata | `/plata` | Disponible del mes, meta del día, movimientos, gastos hormiga |
| Contenido | `/contenido` | Ideas → En proceso → Publicado, y seguidores de cada red (a mano) |
| Mi perfil | `/perfil` | PIN, apariencia, cuenta, versión |

Rutas viejas que redirigen: `/ideas`, `/stats`, `/vueltas`, `/ia`.

## Entrar (v3.1: solo PIN)
Se entra **solo con PIN** de 4 números. La primera vez se crea y se muestra un **código de recuperación** (ej. `XUV4-C4ZR`) para cuando se olvide el PIN. Los datos viven en el celular; en Mi perfil hay **Copia de seguridad** (bajar / cargar un archivo `.json`). Ver `src/lib/pin.js` y `src/lib/backup.js`.

La sincronización con Supabase (correo + nube) queda apagada. Solo se prende si en Vercel existen `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` **y** `VITE_SYNC=on`.

## Correr en tu computador

```
npm install
npm run dev     # http://localhost:5173
npm test        # pruebas automáticas
npm run build   # lo mismo que hace Vercel
```

Por defecto la app funciona en **modo local** (PIN, guarda en el navegador). Para usar Supabase hace falta `.env` con URL, clave `anon` y `VITE_SYNC=on`.

## Estructura

```
src/
  App.jsx                 rutas + PinGate (bloqueo con PIN)
  data/DataProvider.jsx   todos los datos en un solo lugar
  services/               una tabla = un servicio (Supabase o navegador)
  lib/                    fechas, frases en español, montos, PIN, efectos (confeti/vibración)
  components/             Layout (menú abajo), CaptureBox, filas, hojas, PinScreen, Ring, íconos
  pages/                  Hoy (Inicio), Pendientes, Agenda, Plata, Contenido, Perfil, Login
  test/                   pruebas (vitest)
supabase/
  schema.sql              tablas originales (no cambian)
  v2.sql                  tablas de hábitos y ajustes (solo agrega)
```

## Reglas
- Fechas siempre en hora local (`src/lib/date.js`).
- Nada de datos inventados.
- Antes de entregar: `npm test` y `npm run build`.
