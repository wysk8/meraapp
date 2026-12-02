// Abre cada pantalla de verdad (modo local, sin Supabase) y prueba los flujos
// de uso diario. Esto atrapa errores que `npm run build` NO atrapa.
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within, waitFor, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { DataProvider, UNDO_MS } from "../data/DataProvider.jsx";
import { AppRoutes, PinGate } from "../App.jsx";
import { setPin, hasPin } from "../lib/pin.js";

function renderAt(path, { gate = false } = {}) {
  const app = (
    <DataProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </DataProvider>
  );
  return render(gate ? <PinGate>{app}</PinGate> : app);
}

const stored = (k) => JSON.parse(localStorage.getItem(`merapela:${k}`) || "[]");
const seed = (k, v) => localStorage.setItem(`merapela:${k}`, JSON.stringify(v));
const hoy = () => new Date().toLocaleDateString("sv-SE");

async function anotar(texto, idx = 0) {
  const input = screen.getAllByLabelText("Anotar")[idx];
  fireEvent.change(input, { target: { value: texto } });
  fireEvent.click(screen.getAllByLabelText("Guardar")[idx]);
  await screen.findByText(/Guardado/);
}

const teclear = (pin) => [...pin].forEach((d) => fireEvent.click(screen.getByRole("button", { name: d })));

describe("todas las pantallas abren", () => {
  it.each([
    ["/", /Mera$/],
    ["/pendientes", "Vueltas"],
    ["/agenda", "Agenda"],
    ["/plata", "Plata"],
    ["/contenido", "Contenido"],
    ["/perfil", "Mi perfil"],
  ])("%s", async (path, title) => {
    renderAt(path);
    expect(await screen.findByRole("heading", { level: 1, name: title })).toBeTruthy();
  });

  it.each([
    ["/ideas", "Contenido"],
    ["/stats", "Contenido"],
    ["/ia", /Mera$/],
    ["/vueltas", "Vueltas"],
    ["/no-existe", /Mera$/],
  ])("ruta vieja %s redirige", async (path, title) => {
    renderAt(path);
    expect(await screen.findByRole("heading", { level: 1, name: title })).toBeTruthy();
  });
});

describe("PIN", () => {
  it("la primera vez ofrece crear PIN y se puede saltar", async () => {
    renderAt("/", { gate: true });
    expect(await screen.findByRole("dialog", { name: "Crea tu PIN" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Ahora no" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Crea tu PIN" })).toBeNull());
    expect(hasPin()).toBe(false);
  });

  it("crear PIN: escribirlo dos veces", async () => {
    renderAt("/", { gate: true });
    await screen.findByRole("dialog", { name: "Crea tu PIN" });
    teclear("2580");
    expect(await screen.findByRole("dialog", { name: "Repite tu PIN" })).toBeTruthy();
    teclear("2580");
    await waitFor(() => expect(hasPin()).toBe(true));
  });

  it("si no coinciden, vuelve a empezar", async () => {
    renderAt("/", { gate: true });
    await screen.findByRole("dialog", { name: "Crea tu PIN" });
    teclear("2580");
    await screen.findByRole("dialog", { name: "Repite tu PIN" });
    teclear("1111");
    expect(await screen.findByText("No coinciden. Escríbelo otra vez.")).toBeTruthy();
    expect(hasPin()).toBe(false);
  });

  it("con PIN, la app pide el PIN y entra con el correcto", async () => {
    await setPin("2580");
    renderAt("/", { gate: true });
    const dlg = await screen.findByRole("dialog", { name: /Mera$/ });
    teclear("1111");
    expect(await within(dlg).findByText(/PIN incorrecto/)).toBeTruthy();
    await new Promise((r) => setTimeout(r, 450));
    teclear("2580");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /Mera$/ })).toBeNull(), { timeout: 2000 });
    expect(screen.getByRole("heading", { level: 1, name: /Mera$/ })).toBeTruthy();
  });

  it("'Olvidé mi PIN' (modo local) quita el PIN y entra", async () => {
    await setPin("2580");
    renderAt("/", { gate: true });
    await screen.findByRole("dialog", { name: /Mera$/ });
    fireEvent.click(screen.getByRole("button", { name: "Olvidé mi PIN" }));
    await waitFor(() => expect(hasPin()).toBe(false));
  });

  it("Mi perfil: bloquear ahora", async () => {
    await setPin("2580");
    localStorage.setItem("merapela:pin_ofrecido", "true");
    renderAt("/perfil", { gate: true });
    await screen.findByRole("dialog", { name: /Mera$/ });
    teclear("2580");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /Mera$/ })).toBeNull(), { timeout: 2000 });
    fireEvent.click(screen.getByRole("button", { name: /Bloquear ahora/ }));
    expect(await screen.findByRole("dialog", { name: /Mera$/ })).toBeTruthy();
  });
});

describe("flujos de uso diario", () => {
  it("anotar una vuelta en Hoy, aparece, se completa y sube el anillo", async () => {
    renderAt("/");
    await anotar("comprar pila del control");
    const row = await screen.findByRole("button", { name: /Editar vuelta: Comprar pila del control/ });
    fireEvent.click(within(row).getByLabelText("Marcar como hecho"));
    await waitFor(() => expect(screen.queryByText("Comprar pila del control")).toBeNull());
    expect(stored("tasks")[0].completed).toBe(true);
    expect(screen.getByLabelText(/Tu día va al 33%/)).toBeTruthy(); // 1 vuelta hecha de 1 + 2 hábitos
  });

  it("Hoy muestra cuánto entró y salió hoy", async () => {
    seed("finances", [
      { id: "a", type: "ingreso", category: "manual", desc: "Donaciones", amount: 81000, date: hoy() },
      { id: "b", type: "gasto", category: "hormiga", desc: "Papas", amount: 5000, date: hoy() },
    ]);
    renderAt("/");
    expect(await screen.findByText("Entró hoy")).toBeTruthy();
    await waitFor(() => expect(screen.getByText("$81.000")).toBeTruthy());
    await waitFor(() => expect(screen.getByText("$5.000")).toBeTruthy());
  });

  it("botón Anotar abre la hoja, guarda y avisa", async () => {
    renderAt("/plata");
    fireEvent.click(screen.getByLabelText("Anotar algo"));
    const dialog = await screen.findByRole("dialog", { name: "Anotar" });
    fireEvent.change(within(dialog).getByLabelText("Anotar"), { target: { value: "grabar mañana 3pm" } });
    fireEvent.click(within(dialog).getByLabelText("Guardar"));
    expect(await screen.findByText("Guardado en Agenda")).toBeTruthy();
    expect(stored("calendar_events")[0]).toMatchObject({ title: "Grabar", time: "3:00 PM" });
  });

  it("botón 'Entró plata' guarda un ingreso", async () => {
    renderAt("/");
    fireEvent.click((await screen.findAllByRole("button", { name: /Entró plata/ }))[0]);
    const dialog = await screen.findByRole("dialog", { name: "Anotar" });
    fireEvent.change(within(dialog).getByLabelText("Anotar"), { target: { value: "donaciones 50 mil" } });
    fireEvent.click(within(dialog).getByLabelText("Guardar"));
    expect(await screen.findByText("Guardado en Plata")).toBeTruthy();
    expect(stored("finances")[0]).toMatchObject({ type: "ingreso", amount: 50000 });
  });

  it("botón 'Gasté' nunca guarda como ingreso", async () => {
    renderAt("/plata");
    fireEvent.click(await screen.findByRole("button", { name: /Gasté/ }));
    const dialog = await screen.findByRole("dialog", { name: "Anotar" });
    fireEvent.change(within(dialog).getByLabelText("Anotar"), { target: { value: "le pagué al editor 200 mil" } });
    fireEvent.click(within(dialog).getByLabelText("Guardar"));
    await screen.findByText("Guardado en Plata");
    expect(stored("finances")[0]).toMatchObject({ type: "gasto", category: "manual", amount: 200000 });
  });

  it("ejemplo de la hoja llena la caja", async () => {
    renderAt("/");
    fireEvent.click(screen.getByLabelText("Anotar algo"));
    const dialog = await screen.findByRole("dialog", { name: "Anotar" });
    fireEvent.click(within(dialog).getByRole("button", { name: "papas 5000" }));
    expect(within(dialog).getByLabelText("Anotar").value).toBe("papas 5000");
  });

  it("editar una vuelta: fecha, nivel y título", async () => {
    seed("tasks", [{ id: "t1", title: "Llamar", level: "normal", completed: false, when_text: "Sin fecha" }]);
    renderAt("/pendientes");
    fireEvent.click(await screen.findByRole("button", { name: /Editar vuelta: Llamar/ }));
    const sheet = await screen.findByRole("dialog", { name: "Editar vuelta" });
    fireEvent.change(within(sheet).getByLabelText("Título"), { target: { value: "Llamar a mamá" } });
    fireEvent.click(within(sheet).getByRole("button", { name: "Mañana" }));
    fireEvent.click(within(sheet).getByRole("button", { name: "Urgente" }));
    fireEvent.click(within(sheet).getByRole("button", { name: /Guardar/ }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(stored("tasks")[0]).toMatchObject({ title: "Llamar a mamá", level: "urgente", must: true });
    fireEvent.click(screen.getByRole("tab", { name: /Próximas/ }));
    expect(await screen.findByText("Llamar a mamá")).toBeTruthy();
  });

  it("borrar con Deshacer: vuelve y no se borra", async () => {
    seed("finances", [{ id: "f1", type: "ingreso", category: "manual", desc: "Kick", amount: 80000, date: hoy() }]);
    renderAt("/plata");
    fireEvent.click(await screen.findByRole("button", { name: /Editar movimiento: Kick/ }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: /Borrar/ }));
    await waitFor(() => expect(screen.queryByText("Kick")).toBeNull());
    fireEvent.click(await screen.findByRole("button", { name: "Deshacer" }));
    expect(await screen.findByText("Kick")).toBeTruthy();
    expect(stored("finances")).toHaveLength(1);
  });

  it("borrar sin deshacer: se borra de verdad a los segundos", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      seed("calendar_events", [{ id: "e1", title: "Cita", date: hoy(), time: "10:00 AM", type: "meet" }]);
      renderAt("/agenda");
      fireEvent.click(await screen.findByRole("button", { name: /Editar evento: Cita/ }));
      fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: /Borrar/ }));
      expect(stored("calendar_events")).toHaveLength(1);
      await act(async () => {
        vi.advanceTimersByTime(UNDO_MS + 100);
      });
      await waitFor(() => expect(stored("calendar_events")).toHaveLength(0));
    } finally {
      vi.useRealTimers();
    }
  });

  it("editar un movimiento: cambiar a ingreso y valor", async () => {
    seed("finances", [{ id: "f1", type: "gasto", category: "hormiga", desc: "Papas", amount: 5000, date: hoy() }]);
    renderAt("/plata");
    fireEvent.click(await screen.findByRole("button", { name: /Editar movimiento: Papas/ }));
    const sheet = await screen.findByRole("dialog");
    fireEvent.click(within(sheet).getByRole("button", { name: "Ingreso" }));
    fireEvent.change(within(sheet).getByLabelText("Valor en pesos"), { target: { value: "20 mil" } });
    fireEvent.click(within(sheet).getByRole("button", { name: /Guardar/ }));
    await waitFor(() => expect(stored("finances")[0]).toMatchObject({ type: "ingreso", category: "manual", amount: 20000 }));
  });

  it("guardar con el valor vacío avisa y no cierra", async () => {
    seed("finances", [{ id: "f1", type: "gasto", category: "hormiga", desc: "Papas", amount: 5000, date: hoy() }]);
    renderAt("/plata");
    fireEvent.click(await screen.findByRole("button", { name: /Editar movimiento: Papas/ }));
    const sheet = await screen.findByRole("dialog");
    fireEvent.change(within(sheet).getByLabelText("Valor en pesos"), { target: { value: "" } });
    fireEvent.click(within(sheet).getByRole("button", { name: /Guardar/ }));
    expect(await within(sheet).findByRole("alert")).toBeTruthy();
    expect(stored("finances")[0].amount).toBe(5000);
  });

  it("hábito de un toque", async () => {
    renderAt("/");
    fireEvent.click(await screen.findByRole("button", { name: /Ejercicio: toca para marcar/ }));
    expect(await screen.findByRole("button", { name: /Ejercicio: hecho hoy/ })).toBeTruthy();
    expect(localStorage.getItem("merapela:habit_logs")).toContain("ejercicio");
  });

  it("completar todo el día celebra", async () => {
    renderAt("/");
    fireEvent.click(await screen.findByRole("button", { name: /Ejercicio: toca para marcar/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Estudio: toca para marcar/ }));
    expect(await screen.findByText(/Día completo/)).toBeTruthy();
  });

  it("idea pasa a contenido y avanza de etapa", async () => {
    renderAt("/contenido?tab=ideas");
    await anotar("stream de terror kick");
    fireEvent.click(await screen.findByRole("button", { name: /Editar idea: Stream de terror/ }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: /Pasar a contenido/ }));
    fireEvent.click(await screen.findByRole("tab", { name: /En proceso/ }));
    expect(await screen.findByText("Stream de terror")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Pasar a Grabando"));
    await waitFor(() => expect(stored("content")[0].stage).toBe("GRABANDO"));
  });

  it("editar pieza: cambiar red y etapa", async () => {
    seed("content", [{ id: "c1", title: "Vlog Suba", platform: "Sin definir", stage: "IDEA", when_text: "Sin fecha" }]);
    renderAt("/contenido");
    fireEvent.click(await screen.findByRole("button", { name: /Editar pieza: Vlog Suba/ }));
    const sheet = await screen.findByRole("dialog");
    fireEvent.click(within(sheet).getByRole("button", { name: "YouTube" }));
    fireEvent.click(within(sheet).getByRole("button", { name: "Editando" }));
    fireEvent.click(within(sheet).getByRole("button", { name: /Guardar/ }));
    await waitFor(() => expect(stored("content")[0]).toMatchObject({ platform: "YouTube", stage: "EDITANDO" }));
  });

  it("editar evento: hora y tipo", async () => {
    seed("calendar_events", [{ id: "e1", title: "Stream", date: hoy(), time: "Por definir", type: "life" }]);
    renderAt("/agenda");
    fireEvent.click(await screen.findByRole("button", { name: /Editar evento: Stream/ }));
    const sheet = await screen.findByRole("dialog");
    fireEvent.change(within(sheet).getByLabelText("Hora del evento"), { target: { value: "20:30" } });
    fireEvent.click(within(sheet).getByRole("button", { name: "Stream" }));
    fireEvent.click(within(sheet).getByRole("button", { name: /Guardar/ }));
    await waitFor(() => expect(stored("calendar_events")[0]).toMatchObject({ time: "8:30 PM", type: "stream" }));
  });

  it("borrar las hechas con deshacer", async () => {
    seed("tasks", [
      { id: "a", title: "Uno", level: "normal", completed: true, when_text: "Sin fecha" },
      { id: "b", title: "Dos", level: "normal", completed: true, when_text: "Sin fecha" },
    ]);
    renderAt("/pendientes");
    fireEvent.click(await screen.findByRole("tab", { name: /Hechas/ }));
    fireEvent.click(screen.getByRole("button", { name: /Borrar las hechas/ }));
    expect(await screen.findByText("2 vueltas hechas borradas")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Deshacer" }));
    expect(await screen.findByText("Uno")).toBeTruthy();
  });

  it("seguidores: no hay cifras inventadas y se anotan a mano", async () => {
    renderAt("/contenido?tab=numeros");
    expect((await screen.findAllByText("Sin dato todavía")).length).toBe(4);
    fireEvent.click(screen.getByRole("button", { name: "Anotar seguidores de Kick" }));
    fireEvent.change(screen.getByLabelText("Seguidores en Kick"), { target: { value: "1.200 seguidores" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Guardar" }).find((b) => b.textContent === "Guardar"));
    expect(await screen.findByText("1.200 seguidores")).toBeTruthy();
  });

  it("meta del día se cambia", async () => {
    renderAt("/plata");
    fireEvent.click(await screen.findByRole("button", { name: /Cambiar/ }));
    fireEvent.change(screen.getByLabelText("Meta diaria"), { target: { value: "200 mil" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Guardar" }).find((b) => b.textContent === "Guardar"));
    expect(await screen.findByText(/de \$200\.000/)).toBeTruthy();
  });

  it("tema claro / oscuro desde Mi perfil", async () => {
    renderAt("/perfil");
    fireEvent.click(await screen.findByRole("tab", { name: "Oscuro" }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    fireEvent.click(screen.getByRole("tab", { name: "Automático" }));
    expect(document.documentElement.getAttribute("data-theme")).toBeNull();
  });

  it("se puede cambiar el tipo antes de guardar", async () => {
    renderAt("/");
    fireEvent.change(screen.getByLabelText("Anotar"), { target: { value: "stream de terror" } });
    fireEvent.click(screen.getByRole("button", { name: "Idea" }));
    fireEvent.click(screen.getByLabelText("Guardar"));
    await screen.findByText(/Guardado/);
    expect(localStorage.getItem("merapela:ideas")).toContain("Stream de terror");
  });
});
