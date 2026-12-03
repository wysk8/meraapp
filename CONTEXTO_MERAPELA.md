# CONTEXTO_MERAPELA.md

## v3.2 (2 dic 2026) — agente de ideas

- Contenido → Ideas: panel **Agente de ideas**. Mera pone sus cuentas (YouTube, TikTok, Kick, IG) y opcionalmente la competencia; el agente analiza y propone 6-10 ideas con gancho y razón. Cada idea se guarda en Ideas con "+".
- Servidor: `api/agente.js` (función de Vercel) + `api/_agente-core.js`. YouTube con datos reales (YouTube Data API, si hay clave). TikTok/Kick/IG no tienen API pública: Claude (`claude-sonnet-5-5`) los investiga con su herramienta de búsqueda web (`web_search_20250305`, máx. 6 búsquedas). Devuelve fuentes y "no se pudo confirmar".
- Variables en Vercel: `ANTHROPIC_API_KEY` (pago por uso), `AGENTE_CLAVE` (palabra secreta que la app pide una vez; evita que otros gasten), `YOUTUBE_API_KEY` (opcional, gratis). Sin ellas, la app dice "todavía no está activado" (nada inventado).
- La clave del agente no va en la copia de seguridad. `vercel.json` ya no reescribe `/api/*`.
- 85 pruebas pasando.

## v3.1 (2 dic 2026) — solo PIN

- Se quitó el correo para entrar: **la única entrada es el PIN** (obligatorio la primera vez, sin "Ahora no").
- Al crear el primer PIN se muestra un **código de recuperación** (8 letras/números, guardado cifrado). "Olvidé mi PIN" pide ese código y deja crear un PIN nuevo sin perder nada. Si no hay código: "Borrar todo y empezar de nuevo" con doble confirmación.
- Mi perfil: Cambiar PIN (se puede cancelar), Código nuevo, Bloquear ahora, **Copia de seguridad** (bajar/cargar .json; no incluye PIN ni código).
- `supabaseClient.js`: Supabase solo se usa con `VITE_SYNC=on`. Así las variables viejas de Vercel (Supabase pausado) ya no fuerzan el login con correo. No se tocó Vercel ni Supabase.
- 77 pruebas pasando.

## ⭐ ESTADO ACTUAL — v3.0.0 (2 dic 2026). LEER ESTO PRIMERO.

Lo de abajo de esta sección es historia. Si algo contradice esta sección, manda esta sección.

### Qué pasó entre octubre y diciembre
- En oct–nov se hicieron v2.0 → v2.3 (app de uso diario, estilo moderno, fotos). **Nunca se subieron a GitHub** y los archivos se perdieron cuando se reinició el espacio de trabajo de Claude. GitHub `main` sigue en `8caa877` (octubre).
- v3 se **reconstruyó** desde la conversación (todo el código estaba escrito ahí) y se mejoró. Está en la rama local `v3` y en el zip `merapela-v3.zip` (copia en `C:\Users\Keibo\Downloads`). ❓ Falta subirla.
- Lección: **entregar siempre el zip al computador de Felipe y/o subir a GitHub** para no depender del espacio de trabajo.

### Pedido de Felipe para v3 (2 dic)
"Más fácil de iniciar, con un PIN, y mejorarla de cielo a tierra para que sea muy llamativa si alguien graba un video sobre ella."

### Producto (igual que v2.3)
5 secciones con menú siempre abajo: **Hoy** (`/`), **Vueltas** (`/pendientes`), **Agenda**, **Plata**, **Contenido** (Ideas / En proceso / Publicado / Seguidores) + **Mi perfil**. Captura única que entiende frases en español (`src/lib/classify.js`). Tocar una fila abre una hoja para editar; borrar tiene "Deshacer" (5 s). Claro/oscuro. Letra Plus Jakarta Sans; colores del ícono (rojo marca, verde plata, naranja contenido, azul agenda). Íconos propios (`src/components/icons.jsx`). Fotos con tratamiento (`Photo` en `ui.jsx`).

### Nuevo en v3
- **PIN de 4 dígitos** (`src/lib/pin.js`, `src/components/PinScreen.jsx`, `PinGate` en `App.jsx`):
  - El correo y la contraseña se ponen una vez (sesión de Supabase guardada). Después se abre con PIN.
  - Se pide al abrir y al volver tras 2 min en segundo plano. "Bloquear ahora" en Mi perfil.
  - Guardado cifrado (SHA-256 + sal) solo en el dispositivo; nunca viaja. 5 intentos fallidos → espera 30 s.
  - Primera vez: ofrece crear PIN ("Ahora no" disponible). Con cuenta, "Entrar con correo" cierra sesión y quita el PIN; sin cuenta (modo local), "Olvidé mi PIN" lo quita.
  - Mi perfil: crear, cambiar, quitar PIN.
- **Llamativa / para video**:
  - Pantalla de PIN y de entrada con Bogotá de noche moviéndose despacio, logo flotando, teclado grande, puntos que se llenan, temblor si está mal.
  - **Anillo "Tu día"** en la portada de Hoy (vueltas hechas hoy + hábitos). Las vueltas completadas hoy se anotan en el dispositivo (`hechas:AAAA-MM-DD`), porque `tasks` no guarda cuándo se completó.
  - **Confeti** (canvas, sin librerías, `src/lib/fx.js`) al marcar una vuelta o un hábito, al completar todo el día y al cumplir la meta de plata (una vez por día). Vibración corta al tocar (si el celular lo permite).
  - Entrada escalonada de bloques, píldora del menú que se desliza, números que suben, llama de la racha animada, brillo en la barra de meta cumplida. Todo se apaga con "reducir movimiento".
  - Plata: botones "Entró plata" / "Gasté" arriba y anillo en la meta del día.
- **Menú abajo solo con las 5 secciones** (pedido de Felipe): Anotar (+ rojo) y Mi perfil pasaron a dos botones redondos arriba a la derecha de cada pantalla (`HeaderActions` en `ui.jsx`). Ya no hay botón flotante.
- 71 pruebas (`npm test`); recorrido de 402 toques en celular sin errores.

### Pendiente
- Subir a GitHub (rama v3 → main) y probar en el celular real (PIN, vibración, dictado).
- Correr `supabase/v2.sql` (hábitos y meta en la nube).
- Lo demás igual que antes: recordatorios, SMTP propio, tiendas, dominio.

---

# HISTORIA ANTERIOR

### Transferencia de contexto del proyecto MeraPela (app personal) para otro Claude

> **Qué es este documento:** todo lo que sé del proyecto a partir de las conversaciones con Felipe. Está escrito para que alguien que no vio esas conversaciones pueda continuar.
> **Qué NO es:** no propone soluciones nuevas ni rediseña nada. Donde algo no se pudo verificar, lo digo.
> **Idioma de trabajo con Felipe:** español (colombiano, informal).

## Leyenda de estados (se usa en todo el documento)

| Marca | Significado |
|---|---|
| ✅ | Implementado **y confirmado** en producción (Felipe lo vio funcionando o se verificó en GitHub/Vercel). |
| 🟡 | Implementado en un zip que yo entregué, pero **no hay confirmación** de que Felipe lo haya subido a GitHub/Vercel. |
| 📝 | Solo planeado / hablado. No existe código. |
| ❓ | Pregunta o decisión sin resolver. |
| ⚠️ | Problema conocido o advertencia. |

## 0. Lo esencial en 12 líneas

1. **MeraPela** es una app web personal (PWA instalable) para **MeraPela ("Mera")**, streamer de Bogotá. Sirve para ver su día, anotar ideas, llevar sus "vueltas" (pendientes), controlar su plata y organizar su contenido.
2. La construye **Felipe Lara** (director creativo y estratégico de Mera) conmigo. Felipe **no es programador**: necesita instrucciones paso a paso, sobre todo con git.
3. Stack: React + Vite + Tailwind, Supabase (base de datos y login), Vercel (hosting), repositorio de GitHub.
4. Producción: `https://meraapp-rust.vercel.app`. Repo: `github.com/wysk8/meraapp` (rama `main`). Deploy automático en cada `git push`.
5. **Último commit confirmado en producción: `a4d10d1` "arreglar crash de pantalla en blanco".** Todo lo posterior (agenda con fecha/hora en lenguaje natural, rediseño "Bogotá Street Editorial" fase 1) lo entregué como zip, pero **no hay confirmación** de que se haya subido (🟡).
6. Felipe reportó dos veces "se ve igual" después de recibir el rediseño. Las preguntas de diagnóstico que le hice quedaron sin respuesta (ver sección 10).
7. **El encargo más reciente de Felipe no está hecho:** rediseñar el Home tomando una imagen de referencia como dirección artística (sección 6.5). Empecé, y el trabajo en curso **se perdió** porque mi entorno se reinició. No hay nada de eso entregado.
8. Hay una regla de oro que Felipe repitió muchas veces: **no inventar datos, no dejar nada obsoleto, no romper lo que ya funciona**.
9. Felipe **no quiere que yo diseñe logos**. El ícono de la app es una imagen que él entregó.
10. Una vez un bug rompió toda la app y `npm run build` no lo detectó. Desde entonces hay pruebas automáticas (`npm test`) que abren cada pantalla. Úsalas.
11. Stats **no está conectado a ninguna API**: se decidió dejarlo manual.
12. Mucho del sufrimiento del proyecto fue de despliegue/git/caché, no de código (sección 12). Verifica siempre qué versión está viendo realmente Felipe.

---

## 1. Qué es el proyecto y para quién se construyó

- **Nombre:** MeraPela. Históricamente se llamó "MeraPela OS — Centro de Control". En el rediseño de Felipe se eliminó "Centro de Control" y el título principal de Inicio pasó a ser **"¿QUÉ MÁS, MERA?"**. Todavía puede haber restos del nombre viejo en el README o en archivos antiguos.
- **Para quién:** MeraPela, a quien Felipe llama **Mera**. Según el resumen inicial del proyecto, su nombre es **Kevin**. Es streamer/creador de contenido en Bogotá (barrio Suba). Plataforma principal: **Kick**. El ecosistema incluye YouTube, Shorts, TikTok, Reels/Instagram. **Todavía no existe cuenta/canal de YouTube** (Felipe lo dijo explícitamente).
- **Quién la gestiona:** Felipe Lara. En el resumen inicial Felipe aparece como "director creativo de MeraPela". Otra fuente de contexto indica que Mera es **hermano de Felipe**.
- **Naturaleza:** "centro de control personal para el creador — no un dashboard corporativo". En el brief de rediseño Felipe lo dijo así: *"Esta es mi aplicación personal para organizar mi día y hacer mis vueltas."* No debe sentirse como "app de IA", SaaS, dashboard empresarial, cyberpunk ni hacker UI.
- **Contexto aparte:** la **estrategia de contenido** de MeraPela (formatos, plataformas, fases) vive en otro proyecto de Claude llamado "DIRECTOR CREATIVO". **Este documento solo cubre la app.**

## 2. Qué problema buscábamos resolver

Lo que Felipe expresó, en sus palabras o casi:

- Que Mera pueda **ver su día**, **anotar ideas rápido**, **controlar su plata** (sobre todo los **gastos hormiga**: gastos chiquitos diarios, "papas 5000") y organizar su **contenido** de la idea a publicado.
- Que anotar sea **inmediato**: escribir o **dictar por voz** en una línea, sin formularios.
- Que se sienta como algo **propio, callejero y de Bogotá**, no como software corporativo.
- Que sea **cómoda en el celular** (uso diario, instalable como app).
- Que **funcione con datos reales**, sin cifras de ejemplo disfrazadas de reales.
- En el brief de rediseño: *"80% funcionalidad, 20% caos gráfico controlado"* y *"que alguien vea la pantalla 2 segundos y piense: eso es MeraPela"*.

---

## 3. Módulos y funcionalidades diseñadas

Rutas actuales (React Router). Nota: **"Vueltas" es el nombre visible de "Pendientes", pero la ruta sigue siendo `/pendientes`.**

| Módulo | Ruta | Para qué sirve | Estado |
|---|---|---|---|
| Inicio (Home) | `/` | Resumen del día. Ver 6.4 y 6.5 | ✅ versión vieja / 🟡 versión rediseñada fase 1 |
| Contenido | `/contenido` | Pipeline de piezas: Idea → Planificado → Grabando → Editando → Revisión → Publicado | ✅ |
| Plata | `/plata` | Gastos hormiga, ingresos, gastos, disponible del mes | ✅ |
| Agenda | `/agenda` | Eventos de hoy y próximos, con día y hora en lenguaje natural | 🟡 (ver 5.5) |
| Vueltas (Pendientes) | `/pendientes` | Lista de pendientes con nivel, completar y borrar | ✅ |
| Ideas | `/ideas` | Notas/ideas con plataforma, formato y potencial | ✅ |
| Stats | `/stats` | Estadísticas por plataforma (nube de burbujas) | ✅ pero con datos de ejemplo + actualización manual |
| IA | `/ia` | Chat con asistente | ✅ solo maqueta (respuestas prefabricadas) |
| Perfil | `/perfil` | Datos de sesión, "nivel", cerrar sesión | ✅ |
| Login | (sin ruta; reemplaza la app si no hay sesión) | Correo y contraseña, crear cuenta, recuperar contraseña | ✅ |
| Reset de contraseña | `/reset-password` | Pantalla para poner contraseña nueva desde el link del correo | ✅ construida; el correo tiene límite (ver 7.4) |

**Funciones transversales:**
- **Captura rápida (`QuickAddRow`)**: una línea de texto + micrófono. Es el **mismo componente** en Inicio, Contenido, Ideas, Pendientes, Agenda, Plata (×3) y Stats.
- **Enfoque (botón en el encabezado, solo desde pantallas ≥ sm)**: oculta partes de Inicio. Es estado en memoria, **no persiste** al recargar.
- **Campana de avisos**: lista pendientes urgentes sin completar + piezas de contenido en "Revisión".
- **PWA instalable** (ícono propio en el celular).

---

## 4. Implementado vs. planeado

### 4.1 ✅ Implementado y confirmado en producción (commit `a4d10d1`)
- Proyecto React/Vite completo con rutas, componentes, ganchos y servicios.
- **Persistencia en Supabase** (login real + base de datos con seguridad por usuario). Si no hay variables de entorno, funciona en **modo local** (localStorage).
- Login, crear cuenta, "¿Olvidaste tu contraseña?", pantalla `/reset-password`.
- Captura rápida con texto y voz en todas las secciones; guarda en Supabase y **espera confirmación** (muestra "…", ✓ o error en rojo; antes mentía diciendo que guardó).
- **Pendientes:** nivel que se cambia tocando la etiqueta, **completar** (checkbox + tachado + sección "Hechos hoy" colapsable) y borrar. Completar ≠ borrar.
- **Ideas:** potencial que se cambia tocando (Por evaluar → Bajo → Medio → Alto), borrar.
- **Contenido:** avanzar de etapa con botón "Siguiente", borrar, filtro por plataforma, reconocimiento de plataforma al escribir.
- **Plata:** filtro por mes real, "Disponible = ingresos del mes − gastos del mes" con la fórmula visible.
- **Agenda:** crear/borrar eventos (la versión con fecha/hora natural está en 🟡).
- **Stats:** actualización manual de seguidores por plataforma.
- **PWA:** manifest, service worker (vite-plugin-pwa), íconos.
- Fotos locales optimizadas en cada banner.
- Íconos de la app = imagen personalizada de Felipe.

### 4.2 🟡 Entregado en zip, SIN confirmación de que esté en producción
Pregunta a Felipe antes de asumir nada. Incluye:
- **Agenda con lenguaje natural** (`src/lib/parseDateTime.js`): "grabar mañana 3pm", sección **"Próximos"**, y "Hoy" filtrado por fecha real.
- **Rediseño "Bogotá Street Editorial", fase 1** (último zip: `merapela-app-real.zip`, el de las 26 pruebas pasando):
  - Nueva paleta y tipografías, sistema de **stickers**, menú editorial, eliminación de códigos técnicos decorativos.
  - Home nuevo con título "¿QUÉ MÁS, MERA?", **Ejercicio y Estudio de un toque con racha semanal**, **Dinero hoy** con meta editable, vueltas, agenda de hoy, contenido en proceso, cajón "Anota algo".
  - Tablas nuevas en `supabase/habitos.sql` (`habit_logs`, `user_settings`). **No sé si Felipe corrió ese SQL.**
  - Pruebas automáticas (`npm test`).
  - Cambio de zona horaria: todo "hoy" ahora es el día **local** (ver 12).
  - Nombre de la PWA cambiado a "MeraPela" (antes "MeraPela — Centro de Control").
  - Configuración de service worker más agresiva para actualizar (`cleanupOutdatedCaches`, `clientsClaim`, `skipWaiting`).
  - Ajustes de comodidad táctil (botones de ≥ 44 px, texto del cajón a 16 px).

### 4.3 📝 Planeado / hablado, sin código
- **Segunda pasada del rediseño del Home** según la imagen de referencia (6.5). **Perdida, no entregada.**
- Rediseñar las demás pantallas (Plata, Agenda, Vueltas, Ideas, Contenido, Stats) con el nuevo estilo ("fase 2"). Felipe pidió expresamente **primero Home, comprobar móvil y escritorio, y recién después extender**.
- Tarjeta de **tiempo de pantalla del celular** (aparece en el brief y en la referencia). **No existe** y una web no puede leerlo automáticamente.
- **IA real** (Claude) conectada vía función de servidor en Supabase.
- Estadísticas **automáticas** (Kick, YouTube, Instagram, TikTok).
- **Notificaciones/recordatorios** (push vs. WhatsApp, nunca decidido).
- **Dominio propio** (`app.merapela.com`).
- **Publicar en tiendas** (Google Play / App Store).
- Sello de **versión visible** (prometí ponerlo en Mi perfil para saber qué versión se ve; **no lo implementé**).
- Tabs Hoy/Semana/Mes en Vueltas y Agenda; "racha de hábitos" en Stats con Contenido y "Sin celular" (aparecen solo en la imagen de referencia).
- Mostrar clima (12 °C) en el Home (aparece solo en la referencia; **no hay fuente de datos**).

---

## 5. Cómo funciona cada módulo

### 5.0 Patrón general de datos
Cada dominio tiene la misma forma:

```
página  →  hook (useX)  →  servicio (xService)  →  Supabase  (si hay env vars)
                                              └→  localStorage con prefijo "merapela:" (si no)
```
- Los **ganchos** devuelven `{ items, add, ... , loading }` y llaman a `useAuth()` para sacar `user.id`, que se pasa a los servicios al insertar (tablas con `user_id` y seguridad por fila).
- Los **servicios** lanzan error si Supabase falla; `QuickAddRow` lo captura y lo muestra.
- **Excepción:** `habitsService` y `settingsService` (las dos tablas nuevas) si la tabla no existe **no fallan**: caen a localStorage del dispositivo y pasan solas a la nube cuando exista.
- ⚠️ El proyecto es **JavaScript sin tipos**. Un desacuerdo entre lo que un hook devuelve y lo que una página desestructura **no da error al compilar**, solo al ejecutar (así se rompió la app una vez; ver 12).

### 5.1 Inicio (`src/pages/Inicio.jsx`)
Tiene **dos versiones** en juego:
- **✅ En producción (a4d10d1):** el Home anterior al rediseño (portada con foto de ~230 px, bloque verde de Plata "disponible", recuadros de alerta/agenda, stats, "Mis notas"). Fue modificado varias veces (ver 5.9).
- **🟡 Último zip:** el Home de la fase 1: portada de ~360 px (**43 % de la pantalla del celular** medida con navegador real), título "¿QUÉ MÁS, MERA?", estado del día, bloque **Dinero hoy**, dos tarjetas de **Ejercicio/Estudio** con semana y racha, **Vueltas** (hasta 4, con check), **Agenda** de hoy (hasta 3), **Contenido** en proceso (hasta 2), cajón **"Anota algo"** (guarda en Ideas).
  - **Estado del día:** "Todavía hay vuelta. Faltan N" (N = hábitos sin marcar + vueltas abiertas) o "Todo hecho hoy. Vamos.". Sticker OJO si hay una vuelta urgente, PILAS si faltan ≥ 4, HECHO/pop si todo está hecho.
  - **Enfoque** oculta la foto, Dinero hoy y "Anota algo".
  - **Dinero hoy** = suma de ingresos con fecha de hoy. Meta editable (por defecto **$150.000**), barra de progreso, conteo animado.
  - **Racha:** días seguidos con el hábito hecho; si hoy aún no se marca, no se rompe (cuenta hasta ayer). Semana de lunes a domingo.

### 5.2 Contenido
- Etapas: `IDEA → PLANIFICADO → GRABANDO → EDITANDO → REVISION → PUBLICADO`.
- Plataformas: Kick, YouTube, Shorts, TikTok, Reels, "Sin definir".
- **Crear:** una línea. `detectPlatform` (`src/lib/detectPlatform.js`) busca el nombre de una plataforma **en cualquier parte de la frase** ("video de carreras kick" → título "video de carreras", plataforma Kick). Si no hay, queda "Sin definir", etapa IDEA, fecha "Sin fecha".
- Cada fila: miniatura (`Thumb` con degradado + insignia de plataforma), título completo (hasta 2 líneas), etapa como sticker, botón **SIGUIENTE** y borrar.
- Filtros por plataforma. Banner de foto arriba y una franja con foto de gaming cuyo sticker refleja el filtro activo (antes decía "Kick · Live", inventado).
- Mensaje vacío distinto según el filtro.
- **No hay forma de editar plataforma o fecha después de crear** (Felipe dijo que prefería crear simple y "editarlo después"; esa edición **nunca se construyó**).

### 5.3 Plata
- **Qué cuenta:** todo es del **mes actual**. Un ítem sin fecha (datos de ejemplo viejos) no se oculta.
- Tres captura rápida: **gasto hormiga**, **ingreso**, **gasto**. Se escribe "papas 5000"; `parseAmount` separa descripción y monto.
- **Gastos hormiga:** total del mes, últimos 5 en lista y "+N más este mes".
- **Ingresos** por fuente con **donut** de distribución. **Disponible = ingresos del mes − gastos del mes**, con la fórmula visible debajo.
- Banner con la foto `plata.jpg` y la frase "Disciplina = libertad".
- ⚠️ Los ítems se guardan con **fecha local explícita** desde el rediseño (🟡). Antes la ponía el servidor en UTC (ver 12).

### 5.4 Vueltas (Pendientes)
- Dos pestañas: **"Tiene que pasar"** (`must = true`) y **"Sería bueno"**. Abre en la que tenga elementos.
- Niveles: urgente, importante, normal, opcional. `cycleLevel` los rota; urgente e importante ⇒ `must = true`.
- Crear: entra como **normal**, `must = false`, tag "General", cuando "Hoy".
- Completar con check (usa la columna `completed` de la tabla). "Hechos hoy" es una sección colapsable. Un pendiente completado **deja de contar** como urgente en la alerta de Inicio y en la campana.
- La ruta es `/pendientes`; en pantalla dice "Vueltas".

### 5.5 Agenda (🟡 salvo lo básico)
- Al crear, `parseAgendaText` (`src/lib/parseDateTime.js`) reconoce en español:
  - **Día:** "hoy", "mañana", "pasado mañana", nombres de día (con o sin "el"/"este"), "12 de septiembre".
  - **Hora:** "3pm", "3:30 pm", "a las 3", "a las 3 de la mañana/tarde/noche", y "por la tarde/mañana/noche" sin hora exacta (queda "Tarde"/"Mañana"/"Noche").
  - Quita esas palabras del título. Sin día ⇒ hoy. Sin hora ⇒ "Por definir".
- ⚠️ **Heurística de AM/PM sin calificador:** horas de 1 a 7 se asumen PM; 8 a 12 se dejan como están (8 ⇒ 8 a.m.). Si es de noche hay que escribir "8pm".
- **Fecha ya pasada este año** ("12 de septiembre" en octubre) ⇒ se manda al **año siguiente**.
- "Hoy" muestra solo eventos de la fecha de hoy. **"Próximos"** muestra futuros ordenados con fecha corta (ej. "SÁB 10 OCT"). Cada evento se puede borrar.
- ⚠️ **Eventos de días pasados no aparecen en ningún lado** (no se borran, quedan ocultos).
- Cubierto por pruebas unitarias (6 casos).

### 5.6 Ideas
- Cada idea: título, plataforma, formato, potencial. Crear usa `detectPlatform` en modo "ideas".
- Se cambia el potencial tocando; se borra con el tacho. En el rediseño la captura quedó **arriba**, como en las demás secciones.

### 5.7 Stats
- Nube de burbujas interactiva con 4 plataformas (Kick, YouTube, TikTok, Instagram), tamaño según vistas, animadas y tocables. **Felipe pidió expresamente no tocar esas burbujas.**
- **Los números (vistas, % de cambio, "Seguidores totales", "Qué está funcionando", etc.) son datos de ejemplo** (`STATS_PLATAFORMAS` en `src/data/seedData.js`) y hay una etiqueta "datos de demostración".
- **Lo único real:** el cajón de captura. Se escribe `kick 1.2M seguidores`: la primera palabra debe ser una plataforma (`kick`, `youtube`, `tiktok`, `instagram`), el resto se guarda como texto en la tabla `platform_stats` y se muestra como "actualizado a mano".
- Los botones **7D/30D/90D/1A** cambian de color pero **no cambian ningún dato** (ver pendientes).

### 5.8 IA
- `src/services/ai.js` exporta `askAI()`, un **mock** con respuestas prefabricadas y botones de preguntas sugeridas. No usa ninguna API.
- En el rediseño fase 1 se **quitó del menú** (por el brief "no parecer app de IA"), pero **la ruta y la página siguen existiendo**.

### 5.9 Perfil, Login y sesión
- **Perfil:** muestra el wordmark y el correo, un **"Nivel"** derivado de datos reales y el conteo de contenido publicado. Nivel = `publicados × 3 + ideas`; "Arrancando" (< 6), "En marcha" (6–14), "Productor" (≥ 15). Botón de cerrar sesión. **No hay racha de días** porque no se rastrea actividad diaria (decisión consciente para no inventar).
- **`App.jsx`:** si la ruta es `/reset-password` muestra esa pantalla antes de cualquier otra cosa; si Supabase está activo y cargando, pantalla vacía; si no hay usuario, `Login`; si no, el router con `Layout`.
- **Login:** correo/contraseña, alternar crear cuenta, "¿Olvidaste tu contraseña?" (`resetPasswordForEmail` con `redirectTo` = origen + `/reset-password`).

### 5.10 Hábitos y meta diaria (🟡)
- `useHabits`: `{ hecho(h), racha(h), semana(h), toggle(h), loading }`. Hábitos: `ejercicio`, `estudio`. Actualización **optimista**; si falla guardar, revierte.
- `useMetaDiaria`: `{ meta, guardar }`. Clave `meta_dinero_dia`.
- Tablas en `supabase/habitos.sql` con seguridad por fila, idempotente.

---

## 6. Decisiones de diseño, experiencia e identidad

### 6.1 Reglas que Felipe dio (vigentes)
- **No glassmorphism, no glow excesivo, no gradientes decorativos, no sombras genéricas.**
- **Sin imágenes externas:** todo local en `public/assets/photos/`. Nada de placeholders ni imágenes generadas por mí.
- **No inventar otro logo.** Felipe: *"no me gustan los logos que tú haces"*. Si hay logo, lo entrega él.
- **Reutilizar componentes existentes** en vez de crear nuevos cuando se pueda.
- **Mantener todas las funciones, datos, lógica y rutas** al rediseñar.
- **Sin selector de rol "MeraPela/Director"**: se quitó a propósito y Felipe lo ratificó ("fue decisión consciente quitarlo").
- **Sin TypeScript** (decisión de arquitectura inicial para no complicar).
- **No dejar código ni archivos obsoletos** (Felipe lo exigió explícitamente cuando se descartó la conexión automática a Kick).
- **No mostrar datos demo como reales**; si son demo, etiquetarlos.

### 6.2 Evolución de la identidad visual (las versiones se pisan; manda la última)
1. **v1** (hasta el QA inicial): negro `#050505`, verde ácido `#CCFF1A`, colores por categoría (plata→lima, contenido→magenta, agenda→azul, ideas→amarillo, stats→morado, alerta→naranja). Bebas Neue, IBM Plex Mono, Space Grotesk. Wordmark en **Rubik Wet Paint**. Sistema de marca con `HangTag`, sello "MP·OFICIAL", código de barras, esquinas tipo mira, etiquetas `CTRL//0x`, coordenadas, textura de grano + viñeta. **Todo esto fue eliminado después.**
2. **Rediseño pedido por Felipe ("Bogotá Street Editorial")** — ver 6.3. **Es la dirección vigente.**
3. **Imagen de referencia + último encargo** — ver 6.5. Más reciente, **sin implementar**.

### 6.3 Brief "MERAPELA — BOGOTÁ STREET EDITORIAL" (texto de Felipe, resumido fielmente)
- **Mezcla de:** agenda personal, revista urbana, cultura callejera de Bogotá, diseño editorial, stickers, marca de ropa/cultura, productividad personal.
- **Personalidad:** Bogotá, Suba, calle, joven, espontánea, creativa, ambiciosa, divertida y ligeramente imperfecta.
- **Paleta:** fondo `#0B0B0B`, texto `#F2F0E8`, principal MeraPela (verde lima) `#BFFF00`, rojo `#FF3158`, azul `#4C6FFF`, naranja `#FF8A00`. **El verde manda**; los otros colores solo diferencian secciones y no se usan muchos a la vez.
- **Tipografía:** titulares en sans condensada pesada (Anton / Bebas Neue / Archivo Black / Oswald); texto en Inter, Geist o DM Sans; monoespaciada **solo** para metadatos pequeños.
- **Eliminar:** `CTRL//01`, `MP//01`, `SYS ONLINE`, coordenadas falsas, labels técnicos innecesarios, "CONTROL CENTER", estética hacker, exceso de bordes/cajas/líneas.
- **Layout:** menos dashboard, más editorial; bloques grandes de color, fotos, titulares enormes, stickers, etiquetas, líneas, números grandes, espacios vacíos. Imperfecciones controladas (elementos algo rotados, stickers superpuestos, títulos que rompen un poco la cuadrícula).
- **Sidebar:** simple, como menú editorial: **INICIO, VUELTAS, PLATA, AGENDA, STATS, IDEAS.**
- **Home:** título **"¿QUÉ MÁS, MERA?"**, fecha, Bogotá, estado del día. Cosas importantes de **HOY**: ejercicio, estudio, dinero, contenido, tareas.
- **Dinero:** convertir el dinero ganado en un elemento visual principal (ej. `DINERO HOY $81.000 / META $150.000` con progreso visual).
- **Ejercicio:** marcarse en un segundo, con **pequeña racha semanal**.
- **Celular:** tiempo de pantalla "visual y con personalidad". Microcopy de ejemplo (usar **con moderación**): *"Todavía hay vuelta."*, *"No se me vaya a enviciar."*, *"Cierre TikTok, ñero."*
- **Stickers:** `HECHO`, `PILAS`, `HOY`, `OJO`, `VAMOS`, `+ PLATA`, `PENDIENTE`; algo inclinados o superpuestos.
- **Fotografía:** reales de Bogotá, Suba, calle, moto, lluvia, edificios, canchas, escritorio, PC. Nada de stock tecnológico genérico; deben funcionar como **elementos editoriales, no banners**.
- **Microinteracciones:** al completar algo ⇒ check + animación corta + sticker HECHO + progreso actualizado; al ganar dinero ⇒ contador animado; racha ⇒ celebración sencilla.
- **Principio:** 80 % funcionalidad, 20 % caos gráfico. Rápida de leer y cómoda en celular.

### 6.4 Lo que se implementó de ese brief en la fase 1 (🟡)
- Paleta, tipografías (Anton para titulares, DM Sans para texto, IBM Plex Mono para metadatos, Rubik Wet Paint solo en wordmark del Login y en `GraffitiMark`), tokens en `src/lib/tokens.js`.
- **Sistema de stickers** (`Sticker` en `src/components/ui.jsx`) con presets de color e inclinación fija por nombre; animación `popIn`.
- Menú lateral editorial (Anton, grande, barra inclinada para la sección activa) y barra inferior en móvil (4 secciones + "Más").
- Eliminación de `CTRL//`, `MP//`, coordenadas, código de barras, `BrandPlate`, sello, mira, `HangTag`, `CodeLabel`, `Texture`, `BrandStamp`.
- `prefers-reduced-motion` respetado.
- Banners de las demás pantallas **siguen con el estilo anterior** (foto + `GraffitiMark`), pendientes de fase 2.

### 6.5 Imagen de referencia y último encargo de Felipe (🟡→📝, sin hacer)
**Qué muestra la imagen** (tablero de diseño que Felipe subió; no es una app existente):
- **Home en móvil:** foto nocturna de Bogotá con el título gigante "¿QUÉ MÁS, MERA?" en blanco/lima, arriba a la derecha "MIÉ 07 OCT · BOGOTÁ · SUBA · 12 °C", frase manuscrita *"hoy hay que hacer la vuelta"*, sticker VAMOS.
  - Tarjeta **HOY** (sticker lima "HOY" + sticker rojo "PENDIENTE") con filas de ícono + título + subtítulo + círculo para marcar: Ejercicio, Estudiar, Hacer $150.000, Crear contenido, Tareas.
  - Bloque lima **DINERO HOY $81.000**, píldora "+ $20.000 desde ayer", META $150.000, barra al 54 %.
  - Dos tarjetas: **MOVIMIENTO** (sticker PILAS naranja, botón "Marcar como hecho", semana L M X J V S D, "RACHA × 03") y **CELULAR** (sticker OJO azul, "2h 14m", "↓ 38 % vs ayer", frase manuscrita "Todavía hay vuelta.").
  - Franja de foto con "SUBA ES OTRO PLANETA" y sticker HOY.
  - Barra inferior de **6 ítems** con ícono y texto: Inicio, Vueltas, Plata, Agenda, Stats, Ideas.
- **Sidebar de escritorio:** logo "MERAPELA OS" dibujado a mano, frase "TU DÍA. TUS VUELTAS. TU APP.", sticker "BOGOTÁ SUBA", tarjeta de perfil, menú con la sección activa en **píldora lima**, "DISCIPLINA TAMBIÉN ES LIBERTAD" a mano, usuario abajo.
- **Otras pantallas (solo referencia):** Vueltas (tabs Hoy/Semana/Mes + lista con checks + foto "LA VUELTA SIEMPRE CONTINÚA"), Plata ($81.000 de $150.000, lista de movimientos con montos), Agenda (línea de tiempo con horas, foto "BOGOTÁ SIEMPRE RINDE"), Stats (racha de hábitos, 03 días, Ejercicio 3/7, Estudio 4/7, Contenido 2/7, Sin celular 5/7, stickers VAS / VAS BIEN).
- **Paleta y tipografía:** las mismas del brief. Elementos gráficos: los stickers HECHO, PENDIENTE, VAMOS, + PLATA, PILAS, OJO, HOY, flechas y garabatos dibujados. Mono para detalles tipo "BOG / 07 OCT".

**Encargo textual de Felipe (el más reciente, sin completar):**
> *Rediseña la interfaz actual de MeraPela tomando la imagen de referencia como dirección artística y la captura actual como referencia de la aplicación existente. No copies literalmente el mockup. Conserva el negro carbón #0B0B0B, el verde lima #BFFF00 y la tipografía urbana condensada. Reduce la altura de la portada en móvil para que la foto no ocupe casi toda la primera pantalla. Prioriza tareas de hoy, dinero disponible, notas y pendientes. Elimina coordenadas falsas, códigos técnicos decorativos y bordes innecesarios. Usa stickers y fotografías urbanas con moderación. Mantén la navegación inferior en móvil. En escritorio usa una composición editorial con sidebar. Conserva todas las funciones, datos, lógica y rutas existentes. Primero rediseña el Home en móvil y escritorio y comprueba ambos tamaños antes de extender el estilo.*

**Cómo lo estaba interpretando (interpretaciones MÍAS, Felipe NO las confirmó):**
- Orden en móvil: tareas de hoy → dinero → notas → pendientes → racha → contenido.
- Portada de ~200 px en móvil (la actual mide 43 % de la pantalla; objetivo ~25 %).
- "Dinero disponible" = mostrarlo dentro de la tarjeta de dinero junto a "dinero hoy / meta".
- **No** incluir la tarjeta de Celular (no hay forma de leerlo) ni el clima (no hay fuente).
- Mantener la barra inferior como está (4 + Más) en vez de pasar a 6 ítems.
- Tarjeta única **HOY** con hábitos + agenda de hoy; las vueltas en su propia sección.
Todo esto era plan, no código entregado.

---

## 7. Tecnología, arquitectura y almacenamiento

### 7.1 Stack
- **React 18 + Vite 5** (JavaScript, sin TypeScript), **Tailwind CSS** (config básica, utilidades core), **React Router**, **lucide-react** (íconos).
- **PWA:** `vite-plugin-pwa` (Workbox `generateSW`, `registerType: "autoUpdate"`), manifest en `vite.config.js`.
- **Pruebas:** `vitest@2` + `jsdom` + `@testing-library/react`; configuración aparte en `vitest.config.js` (no carga el plugin PWA). Comando: `npm test`.
- **Fuentes** desde Google Fonts vía `@import` en `src/styles/globals.css` (Anton, DM Sans, IBM Plex Mono, Rubik Wet Paint; Caveat se añadió en el trabajo perdido). Dependencia de internet.
- **Node** v22 en mi entorno; en Felipe, Windows + PowerShell.

### 7.2 Estructura de carpetas (última versión entregada)
```
src/
  App.jsx, main.jsx
  components/  Layout, ContentRow, PendienteRow, HabitCard*, DineroHoy*, ui, brand, marks
  pages/       Inicio, Contenido, Plata, Agenda, Pendientes, Ideas, Stats, IA, Perfil, Login, ResetPassword
  hooks/       useAuth, useContentItems, useCountUp, useEvents, useFinances, useHabits*,
               useIdeas, useMetaDiaria*, usePlatformStats, useSpeechToText, useTasks
  services/    ai (mock), calendarService, contentService, financesService, habitsService*,
               ideasService, platformStatsService, settingsService*, store, tasksService
  lib/         date, detectPlatform, habits*, nav, parseDateTime, supabaseClient, tokens
  data/        seedData.js   (datos de ejemplo del modo local y de Stats)
  styles/      globals.css
  test/        setup, smoke.test.jsx, inicio.test.jsx, parseDateTime.test.js, habits.test.js
public/        pwa-192/512/maskable-512.png, apple-touch-icon.png, assets/photos/*.jpg, assets/README.md
supabase/      schema.sql, habitos.sql*
```
`*` = solo en el zip entregado (🟡), no confirmado en producción.

### 7.3 Almacenamiento
**Supabase** (proyecto "MeraPela", región East US – N. Virginia / `us-east-1`, plan **Free**, organización "wysk8's Org"):
- URL del proyecto: `https://csyogzvoafizhpfosrct.supabase.co` (la clave `anon` está en variables de entorno, **no está en este documento**).
- Tablas (según los servicios y el esquema): `profiles`, `content`, `tasks`, `ideas`, `calendar_events`, `finances`, `platform_stats`. Nuevas (🟡): `habit_logs`, `user_settings`.
- **Seguridad por fila (RLS):** cada tabla tiene `user_id` y una política `auth.uid() = user_id`. **Cada cuenta ve solo lo suyo.**
- Columnas relevantes que usa el código:
  - `tasks`: `title, tag, level, must, when_text, completed`.
  - `calendar_events`: `title, date` (default `current_date`), `time` (texto, default "Por definir"), `type`.
  - `finances`: `type` (ingreso/gasto), `category` (p. ej. "hormiga"), `description` (el código lo normaliza a `desc`), `amount`, `date`.
  - `ideas`: `title, platform, format, potential`.
  - `content`: `title, platform, stage, when_text, note`.
  - `platform_stats`: `platform, views_k, followers` (**texto**), `change_pct, fetched_at`.
- **Modo local:** si faltan `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, la app **no pide login** y guarda en `localStorage` con prefijo `merapela:` (ej. `merapela:tasks`).
- Límites del plan Free relevantes: 500 MB de base, 1 GB de archivos, 50.000 usuarios mensuales, 2 proyectos, **el proyecto se pausa tras 7 días sin actividad** (hay que reactivarlo a mano), **sin respaldos automáticos**.
- No hay Supabase Storage conectado (las fotos son archivos estáticos del repo).

### 7.4 Autenticación
- Correo + contraseña. **"Confirm email" está APAGADO** (se apagó para evitar el límite de correos).
- ⚠️ Los correos de Supabase por defecto tienen límite de **2 por hora**. Eso bloqueó el reseteo de contraseña. No hay SMTP propio.
- Felipe configuró **Site URL / Redirect URLs** de Supabase con su dominio de Vercel (me dijo que lo cambió; **no lo verifiqué**).
- Felipe olvidó su contraseña y **creó una cuenta nueva**. Por la seguridad por fila, **los datos de la cuenta vieja siguen en la base pero no se ven desde la nueva** (huérfanos).

### 7.5 Despliegue
- **GitHub:** `wysk8/meraapp`, rama `main`.
- **Vercel:** proyecto `meraapp`, equipo "AL OTRO LADO DEL ALGORITMO" (Hobby). Dominio de producción: **`meraapp-rust.vercel.app`**. También existen URLs por despliegue con sufijo raro: no usar esas.
- **Variables de entorno** en Vercel: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. El archivo `.env` local está en `.gitignore`.
- Cada `git push` a `main` despliega solo (1–2 min). Si el build falla, **Vercel sigue mostrando la versión anterior** (por eso "se ve igual").
- ⚠️ "Vercel Authentication / Deployment Protection" una vez bloqueó el sitio mostrando login de Vercel; se **desactivó**.
- ⚠️ El service worker de la PWA guardó versiones viejas varias veces (ver 12).

### 7.6 Verificación visual
En mi entorno levanté un navegador real (`puppeteer-core` + `@sparticuz/chromium`, **no está en el repo**) y saqué capturas a 390×844 y 1280×800, midiendo alturas y buscando errores de consola. Como Google Fonts estaba bloqueado, inyecté las fuentes desde `@fontsource`. Las letras de Rubik Wet Paint salían en serif solo en mis capturas, no en el producto.

---

## 8. Ideas, automatizaciones e integraciones consideradas

| Idea | Qué se habló | Estado / decisión |
|---|---|---|
| **IA real (Claude)** | Conectar `askAI()` a Claude mediante una **Supabase Edge Function** con la clave `ANTHROPIC_API_KEY` como secreto (nunca en el frontend). | 📝 No hecho. |
| **Stats automáticas** | Investigué cada plataforma. **YouTube:** dato público con clave de API, sencillo, pero no hay canal. **Kick:** API pública oficial (`api.kick.com/public/v1`, OAuth `client_credentials` en `id.kick.com`, app registrada en el portal de desarrolladores). **Instagram/TikTok:** exigen OAuth y revisión de la app (Meta/TikTok), puede tardar semanas. | Felipe eligió primero Kick automático; construí una Edge Function y **la borré por completo** cuando Felipe pidió "manual o quítalo, no dejes nada obsoleto". **Decisión vigente: Stats manual.** Nunca se probó contra la API real de Kick. |
| **Notificaciones/recordatorios** | Push vs. WhatsApp. | ❓ Nunca decidido. |
| **Dominio propio** | `app.merapela.com`. | 📝 Planeado como último paso del plan. |
| **Tiendas** | **Google Play:** $25 USD una sola vez, verificación de identidad y 12 probadores durante 14 días antes de salir; una PWA se puede empaquetar (TWA/PWABuilder). **App Store:** $99 USD/año y Apple suele rechazar webs envueltas sin funciones nativas. | Solo investigación. Mi recomendación fue Android cuando Felipe quiera y no hacer Apple por ahora; **Felipe no decidió**. Ya se instala en iPhone/iPad con "Añadir a pantalla de inicio" y en Android con "Instalar". |
| **Tiempo de pantalla** | Del brief y la referencia. | Una web no puede leerlo. **Solo sería posible escribirlo a mano.** Nunca se construyó. |
| **Clima** | Aparece en la referencia (12 °C). | Sin fuente de datos decidida. |
| **Otro Claude (extensión de Chrome)** | Felipe usó "Claude para Chrome" para probar la app y generó un prompt largo por fases. Me pidió **no aplicarlo a ciegas, solo analizarlo**. | Apliqué 7 hallazgos reales (ver 12). Rechacé los que contradecían decisiones de Felipe (reducir la portada, quitar el branding) — **ojo: más tarde Felipe mismo pidió ambas cosas**, así que la prioridad es lo último que dijo. Todo lo demás del prompt (captura única global con clasificador, editar en sitio, límite de gastos hormiga, tira de 7 días, aria-labels, FEATURE_IA) **no se hizo**. |
| **Captura única global** | Un solo cajón que clasifique el texto en plata/agenda/contenido/vuelta/idea. | Estaba en ese prompt; **nunca se pidió ni se hizo**. |
| **ChatGPT** | Felipe lo usa para generar las imágenes de referencia/fotos y para revisar código ("mi amigo chat"). Le entregué un `.txt` con todo el código para pegarle. | Informativo. |

**Roadmap acordado al inicio** (según el plan): (1) app real + base de datos + login + CRUD → hecho; (2) IA conectada + estadísticas + archivos; (3) dominio propio.

---

## 9. Quién es quién

- **Felipe Lara — gestor del proyecto.** Director creativo/estratégico de Mera. Decide la dirección visual, aprueba o rechaza ideas, aporta fotos/logos/imágenes de referencia, hace las pruebas reales, ejecuta git y Vercel y Supabase en sus computadores. Habla por **dictado de voz** (los mensajes llegan con errores de transcripción) y a menudo sube capturas (a veces no llegan; hay que pedirlas de nuevo).
- **MeraPela ("Mera", Kevin) — usuario final.** Streamer; es quien usará la app a diario desde el celular. No intervino directamente en las conversaciones. **No sé si ya recibió el link ni si lo está usando.**
- **Claude (yo) — desarrollo.** Escribo y empaqueto el código. Felipe es quien lo sube al repositorio.
- ❓ **No está definido cómo se relacionan las cuentas de Felipe y Mera en la app.** Hoy no hay roles ni datos compartidos: quien inicie sesión ve solo sus propios datos.

---

## 10. Pendientes, problemas y decisiones sin resolver

### 10.1 Lo más urgente: qué ve Felipe
- ❓ **¿Qué versión está viendo?** Dijo "se ve igual" tras recibir el rediseño. Le pedí (1) la salida de `git push`, (2) el estado del último despliegue en Vercel (verde/rojo y mensaje de commit), (3) qué barra inferior y título ve. **No contestó.** Verifiqué que el zip compila desde cero con `npm ci` (como lo hace Vercel), así que el zip es desplegable.
- ❓ ¿Corrió `supabase/habitos.sql`? Sin eso, hábitos y meta diaria quedan solo en el dispositivo.

### 10.2 Trabajo interrumpido
- ⚠️ **El segundo rediseño del Home (referencia) no existe.** Mi copia de trabajo se reinició. Lo que sí se había hecho y se perdió: componentes `HoyCard`, `DineroCard`, `RachaCard`, nuevo `Inicio`, píldora lima en el menú, fuente manuscrita (Caveat), sello de versión. **Lo único entregado de rediseño es la fase 1.**
- ❓ Felipe pidió comprobar móvil **y** escritorio antes de extender el estilo a otras pantallas. Nada de eso se hizo todavía con la referencia.

### 10.3 Decisiones abiertas de producto
- ❓ **Logo dentro de la app:** le pregunté si quería usar su imagen (patineta + corona + MP) también en login y menú; **nunca respondió**. Hoy la imagen solo es el ícono instalado; dentro de la app el wordmark es texto ("MERA/PELA" en Anton; el Login usa Rubik Wet Paint).
- ❓ **Pestañas 7D/30D/90D/1A de Stats** no hacen nada con los datos. Le ofrecí dejar solo 7D; sin respuesta.
- ❓ **Sección "Pasados" en Agenda**: los eventos de días anteriores quedan invisibles. Lo ofrecí; sin respuesta.
- ❓ **Celular (tiempo de pantalla)** y **clima**: qué hacer.
- ❓ **IA:** la página sigue existiendo sin enlace en el menú. ¿Se borra, se conecta o se deja?
- ❓ **Contenido y Perfil** quedaron como enlaces secundarios (pie del menú en escritorio, hoja "Más" en el celular) porque la lista de menú del brief no los incluía.
- ❓ **Barra inferior:** hoy es 4 secciones + "Más"; la referencia muestra 6 ítems. Felipe dijo "mantén la navegación inferior".
- ❓ **"Dinero hoy" vs. "dinero disponible"**: el brief habla de "dinero hoy" con meta; el último encargo dice "dinero disponible". Ambos números existen en el código (`ingresosHoy`, `disponible`).
- ❓ **Editar plataforma/fecha de una pieza de Contenido** después de crearla (Felipe prefirió "simple al crear, editar después"; la edición no existe).
- ❓ **Recordatorios/notificaciones:** push vs. WhatsApp.
- ❓ **Tiendas de apps:** Android sí/no/cuándo.
- ❓ **Datos huérfanos** de la cuenta vieja de Felipe en Supabase.
- ❓ **Compartir datos entre Felipe y Mera** (hoy imposible por diseño de seguridad).

### 10.4 Riesgos de infraestructura conocidos
- ⚠️ **Correos de login** limitados a 2/hora por Supabase por defecto: cualquier recuperación de contraseña de Mera puede fallar. No hay SMTP propio.
- ⚠️ **Sin respaldos automáticos** en Supabase Free; el proyecto **se pausa a los 7 días sin uso**.
- ⚠️ **Service worker:** puede servir una versión vieja. Ya pasó varias veces. Remedio manual: F12 → Application → Service Workers → Unregister, y "Clear site data" (o desinstalar y reinstalar la PWA).
- ⚠️ **Git en los computadores de Felipe:** ver 11.
- ⚠️ **Stats sigue con cifras de ejemplo**; el `.env.example` se borró del repo en el commit `a4d10d1` (Felipe lo había renombrado a `.env`); el zip lo vuelve a incluir.
- ⚠️ **Datos viejos de finanzas**: las filas anteriores al arreglo de zona horaria pueden tener la fecha en UTC (una cifra anotada pasadas las 7 pm quedó como "mañana").
- ⚠️ **Descarga de fuentes** desde Google: si falla, la app cae a fuentes del sistema.

---

## 11. Repositorio, computadores y flujo de trabajo

### 11.1 Historial de commits conocido
- `c6a2d77` — estado anterior al rearme.
- `7013ed4` "fase 1 y logo real" — los 7 arreglos de la auditoría + íconos reales (subido desde el PC nuevo).
- **`a4d10d1` "arreglar crash de pantalla en blanco"** — arreglo del bug de `usePlatformStats` (**último confirmado**, subido desde una clonación limpia llamada `meraapp`).
- Lo posterior es 🟡.

### 11.2 Computadores y carpetas (esto causó muchos problemas)
- Felipe usa **al menos dos PC con Windows**, PowerShell, y el navegador **Brave** (los "Shields" fueron sospechosos de dar pantalla en blanco, no era eso).
- Rutas vistas: `C:\Users\Keibo\OneDrive\Escritorio\…` y `C:\Users\user\OneDrive\Desktop\…` (**dentro de OneDrive**, que puede interferir al copiar muchos archivos).
- Carpetas confusas en el escritorio: `merapela-app` (la original; **su historial de git quedó enredado**: merge a medias, archivo de intercambio de Vim), `meraapp` (**clon limpio, la buena**) y `meraap` (sobra, error de tecleo). Nombre de carpeta ≠ nombre del repo.
- **Flujo que funcionó:** descomprimir mi zip encima de la carpeta limpia `meraapp` y correr `git add .`, `git commit -m "mensaje"` y `git push`.
- **No usar** `git commit` sin `-m` (abre Vim y Felipe no sabe salir). `-m` va solo en `commit`, nunca en `add`.
- En cada PC nuevo hay que configurar `git config --global user.email/user.name` (sin eso el commit falla en silencio y el push dice "Everything up-to-date").
- Las advertencias "LF will be replaced by CRLF" son inofensivas.
- **El archivo `.env` no viaja con git.** En un clon nuevo hay que recrearlo con la URL y la clave `anon` de Supabase (Project Settings → API).

### 11.3 Cómo entregaba yo el trabajo
- Un zip del proyecto completo (`merapela-app-real.zip`) sin `node_modules` ni `dist`. Felipe lo copia encima del clon limpio y lo sube.
- Cada cambio mío: `npm run build` y, desde el rediseño, `npm test`.

---

## 12. Incidentes pasados y lecciones (hechos, para no repetirlos)

1. **Pantalla en blanco para todos al iniciar sesión.** En Inicio escribí `const { items: statsReales } = usePlatformStats()`, pero el gancho devolvía `{ byPlatform, update, loading }`, sin `items`. Resultado: `statsReales.length` ⇒ error ⇒ toda la app se caía. **`npm run build` no lo detectó** (JS sin tipos). Se arregló devolviendo `items` y protegiendo la línea. De ahí salió `npm test`, que abre cada pantalla y **sí reproduce ese error exacto** (lo comprobé rompiéndolo a propósito).
2. **"No cambió nada".** Después del arreglo anterior, Felipe seguía viendo la versión rota: el nombre del archivo en el error (`index-CTHb5czJ.js`) no cambiaba ⇒ era el **service worker** sirviendo caché vieja. Se resolvió con Unregister + Clear site data.
3. **Falta de identidad de git** (sección 11.2) hizo que commits "fallaran en silencio" varias veces.
4. **Merge a medias + Vim**: un `git pull` abrió Vim, Felipe cerró la terminal y quedó un merge sin terminar. Se resolvió empezando de cero con un clon limpio.
5. **Fechas y zona horaria (Colombia, UTC−5):** (a) `new Date().toISOString()` da el día **UTC**, que desde las 7 pm ya es "mañana"; (b) `new Date("2026-10-01")` se lee como UTC y en Colombia cae en el 30 de septiembre, lo que rompía el filtro de mes el día 1; (c) la columna `date default current_date` la rellena el servidor en UTC. Ahora hay `src/lib/date.js` con `toISO`, `hoyISO`, `parseISODate`, `semanaISO`, y las finanzas envían la fecha local explícita. ⚠️ En 🟡.
6. **El botón de avanzar etapa** parecía no existir porque era idéntico al de borrar (círculos grises). Ahora son botones distintos.
7. **Miniaturas de Contenido** cortaban la insignia de plataforma (un `overflow-hidden` en el contenedor). Se separó la capa que recorta.
8. **Insignias de plataforma:** estaban en cuadrados degradados tipo ícono de app; se rediseñaron a parche oscuro con borde de color; el ícono de TikTok quedaba descentrado hacia abajo (se corrigió **renderizándolo y mirándolo**, no a ojo).
9. **Creé a ciegas una utilidad `parsePlatform.js`** que duplicaba a `detectPlatform.js` (ya existía y funcionaba mejor); la borré. Revisa lo que existe antes de crear.
10. **Logo "MP" que hice yo:** el trazo de la "P" parecía un palo; lo rehice dos veces; Felipe terminó aportando su propia imagen. **No diseñar logos.**
11. **Mi `pkill -f` se mató a sí mismo** y mi entorno se reinició dos veces, perdiendo trabajo sin empaquetar. **Empaqueta/entrega por tramos.**
12. **Auditoría de 7 hallazgos (todos hechos, 🟡/✅):** racha "12" inventada (quitada), dato demo de Stats mostrado como real en Inicio (reemplazado por dato real o invitación), pendientes sin poder completar (hecho), Plata sin filtro de mes (hecho), banner/mensaje de Contenido que ignoraban el filtro (hecho), alerta "0" y agenda vacía feas en Inicio (hecho), botones de avanzar/potencial invisibles (hecho).
13. **Notas de honestidad:** varias veces dije "compila limpio" y eso no garantizaba nada. Las capturas con navegador real y las pruebas de interacción sí aportaron verdad.
14. **La captura de voz:** Felipe confirmó que el **micrófono funciona** (la "duplicación de texto" que reportó el otro Claude vino de probar con palabras sueltas, no es un bug confirmado).

---

## 13. Cómo trabaja Felipe (para colaborar bien)

- Quiere respuestas **claras, directas y accionables**, sin relleno. Si algo falla, prefiere **analizar la causa** y retomar de inmediato, sin juicios.
- Le sirve que **le diga directo** si ve dispersión, exceso de investigación o pérdida de foco.
- Valora que se **verifique con evidencia** (capturas, el nombre del archivo en consola, ver el archivo en GitHub) antes de afirmar que "ya quedó".
- **Se frustra con los bucles largos** y con que le pregunte cosas que ya contestó. Cuando algo no llega, vuelve a pedírselo breve y con una sola pregunta.
- Pide que **no se invente información** y que **se diferencie lo hecho de lo planeado**.
- Prefiere **ver opciones concretas** (por ejemplo, 3 variantes de un ícono lado a lado) antes que que yo adivine un gusto.
- Para tareas de git o consola: **comandos exactos, uno por uno, con qué esperar**, y pedirle que pegue la salida.
- Dice a menudo "No sé si me explico": hay que **reflejar lo entendido** y confirmar solo lo ambiguo.

---

## 14. Datos útiles de referencia rápida

- **Medida real de la portada del Home (fase 1) en 390×844:** 360 px = 43 % de la pantalla.
- **Pruebas:** 26 pasando en el último zip (humo de las 9 rutas, interacciones del Home, parser de agenda, racha y fechas).
- **Fotos** (`public/assets/photos/`): `hero-bogota.jpg` (Inicio), `creator-studio.jpg` y `gaming.jpg` (Contenido), `streaming.jpg` (Agenda), `social-mobile.jpg` (Ideas), `plata.jpg` (Plata). Todas optimizadas a ~200–300 KB. Parecen generadas con IA (el archivo de Plata se llamaba "ChatGPT_Image…").
- **Íconos de la app** (`public/`): `pwa-192.png`, `pwa-512.png`, `pwa-maskable-512.png`, `apple-touch-icon.png`, generados a partir de la imagen de Felipe (patineta + corona roja + "MP" en grafiti + skyline + 4 íconos pequeños). La versión *maskable* tiene margen extra.
- **Menú actual:** NAV = Inicio, Vueltas, Plata, Agenda, Stats, Ideas. Secundario = Contenido, Mi perfil. Barra inferior móvil = Inicio, Vueltas, Plata, Agenda + "Más".
- **Colores de nivel de vuelta:** urgente = rojo, importante = naranja, normal = azul, opcional = gris.

*Fin del documento. Si algo de aquí contradice lo que Felipe diga hoy, manda lo que Felipe diga hoy.*
