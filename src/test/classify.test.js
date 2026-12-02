import { describe, it, expect } from "vitest";
import { classify } from "../lib/classify.js";
import { parseFechaHora } from "../lib/parseDateTime.js";
import { parseAmount } from "../lib/money.js";

const now = new Date(2026, 9, 31, 21, 0); // sábado 31 oct 2026, 9:00 pm (Bogotá)
const c = (t, o = {}) => classify(t, { now, ...o });

describe("captura única: qué tipo es", () => {
  it("gasto hormiga", () => {
    const r = c("papas 5000");
    expect(r.type).toBe("plata");
    expect(r.plata).toMatchObject({ kind: "hormiga", amount: 5000, desc: "Papas", date: "2026-10-31" });
  });
  it("ingreso con palabras de plata", () => {
    expect(c("me pagaron del stream 80 mil").plata).toMatchObject({ kind: "ingreso", amount: 80000, desc: "Stream" });
    expect(c("donación 50k").plata).toMatchObject({ kind: "ingreso", amount: 50000 });
  });
  it("gasto grande no es hormiga", () => {
    expect(c("equipo de streaming 1,2 millones").plata).toMatchObject({ kind: "gasto", amount: 1200000 });
    expect(c("2 palos micrófono").plata.amount).toBe(2000000);
  });
  it("gasto de ayer queda con la fecha de ayer", () => {
    expect(c("gasté ayer 20 lucas en taxi").plata).toMatchObject({ amount: 20000, desc: "Taxi", date: "2026-10-30" });
  });
  it("con hora es agenda", () => {
    const r = c("grabar con Andrés mañana 3pm");
    expect(r.type).toBe("agenda");
    expect(r.agenda).toEqual({ title: "Grabar con Andrés", date: "2026-11-01", time: "3:00 PM", type: "record" });
  });
  it("franja del día también es agenda", () => {
    expect(c("stream esta noche").agenda).toMatchObject({ date: "2026-10-31", time: "En la noche", type: "stream" });
  });
  it("con día pero sin hora es vuelta con fecha", () => {
    expect(c("pagar arriendo el viernes")).toMatchObject({ type: "vuelta", vuelta: { title: "Pagar arriendo", due: "2026-11-06" } });
  });
  it("verbo de pendiente + monto sigue siendo vuelta", () => {
    expect(c("pagar 800000 arriendo").type).toBe("vuelta");
  });
  it("un teléfono no es plata", () => {
    expect(c("llamar al 3001234567").type).toBe("vuelta");
  });
  it("contenido detecta la red", () => {
    expect(c("short del bug de GTA tiktok").contenido).toMatchObject({ title: "Short del bug de GTA", platform: "TikTok" });
  });
  it("prefijo idea", () => {
    expect(c("idea: stream de terror kick")).toMatchObject({ type: "idea", idea: { title: "Stream de terror", platform: "Kick" } });
  });
  it("tipo forzado y validaciones", () => {
    expect(c("papas", { forced: "plata" })).toMatchObject({ valid: false });
    expect(c("mañana")).toMatchObject({ valid: false });
    expect(c("papas 5000", { forced: "vuelta" }).type).toBe("vuelta");
  });
});

describe("fecha y hora en español", () => {
  const p = (t) => parseFechaHora(t, now);
  it("hora sin am/pm: 1–7 es tarde, 8–11 es mañana", () => {
    expect(p("reunión a las 3").time).toBe("3:00 PM");
    expect(p("reunión a las 8").time).toBe("8:00 AM");
    expect(p("a las 8 de la noche").time).toBe("8:00 PM");
    expect(p("a las tres y media").time).toBe("3:30 PM");
    expect(p("15:30").time).toBe("3:30 PM");
  });
  it("días", () => {
    expect(p("pasado mañana").date).toBe("2026-11-02");
    expect(p("el sábado").date).toBe("2026-11-07");
    expect(p("este sábado").date).toBe("2026-10-31");
    expect(p("12 de septiembre").date).toBe("2027-09-12");
    expect(p("el 15").date).toBe("2026-11-15");
    expect(p("en 3 días").date).toBe("2026-11-03");
  });
  it("'mañana por la mañana' no se confunde", () => {
    expect(p("gym mañana por la mañana")).toMatchObject({ date: "2026-11-01", time: "En la mañana", title: "gym" });
  });
});

describe("montos", () => {
  it.each([
    ["papas 5.000", 5000],
    ["$1.200.000 equipo", 1200000],
    ["almuerzo 15 mil", 15000],
    ["1,5 millones", 1500000],
    ["50k", 50000],
  ])("%s → %d", (t, v) => expect(parseAmount(t).amount).toBe(v));
});
