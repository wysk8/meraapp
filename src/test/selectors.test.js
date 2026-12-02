import { describe, it, expect } from "vitest";
import { groupTasks, groupEvents, resumenMes, resumenDia, progresoDia } from "../lib/selectors.js";
import { racha, semana } from "../lib/habits.js";
import { toISO, parseISODate, timeToMinutes } from "../lib/date.js";
import { setPin, checkPin, hasPin, clearPin, MAX_FALLOS } from "../lib/pin.js";

describe("fechas locales (Bogotá)", () => {
  it("las 9 pm sigue siendo hoy, no mañana (el error de UTC)", () => {
    expect(toISO(new Date(2026, 9, 31, 21, 30))).toBe("2026-10-31");
  });
  it("'2026-10-01' es 1 de octubre, no 30 de septiembre", () => {
    expect(parseISODate("2026-10-01").getDate()).toBe(1);
  });
  it("orden de horas", () => {
    expect(timeToMinutes("9:00 AM")).toBeLessThan(timeToMinutes("3:00 PM"));
    expect(timeToMinutes("En la noche")).toBeLessThan(timeToMinutes("Por definir"));
  });
});

describe("vueltas", () => {
  const today = "2026-10-31";
  const tasks = [
    { id: 1, title: "normal sin fecha", level: "normal", completed: false, due: null },
    { id: 2, title: "vencida", level: "opcional", completed: false, due: "2026-10-29" },
    { id: 3, title: "urgente", level: "urgente", completed: false, due: null },
    { id: 4, title: "futura", level: "normal", completed: false, due: "2026-11-03" },
    { id: 5, title: "hecha", level: "normal", completed: true, due: null },
  ];
  it("hoy: vencidas primero, luego por nivel; las futuras aparte", () => {
    const g = groupTasks(tasks, today);
    expect(g.hoy.map((t) => t.id)).toEqual([2, 3, 1]);
    expect(g.proximas.map((t) => t.id)).toEqual([4]);
    expect(g.hechas.map((t) => t.id)).toEqual([5]);
  });
});

describe("agenda", () => {
  it("separa hoy, próximos y pasados, ordenado por hora", () => {
    const g = groupEvents(
      [
        { id: "a", date: "2026-10-31", time: "7:00 PM" },
        { id: "b", date: "2026-10-31", time: "10:00 AM" },
        { id: "c", date: "2026-11-02", time: "Por definir" },
        { id: "d", date: "2026-10-20", time: "1:00 PM" },
      ],
      "2026-10-31"
    );
    expect(g.hoy.map((e) => e.id)).toEqual(["b", "a"]);
    expect(g.proximos.map((e) => e.id)).toEqual(["c"]);
    expect(g.pasados.map((e) => e.id)).toEqual(["d"]);
  });
});

describe("plata", () => {
  const f = [
    { id: 1, type: "ingreso", amount: 100000, date: "2026-10-31" },
    { id: 2, type: "gasto", category: "hormiga", amount: 5000, date: "2026-10-31" },
    { id: 3, type: "gasto", category: "manual", amount: 20000, date: "2026-10-01" },
    { id: 4, type: "ingreso", amount: 999, date: "2026-09-30" },
  ];
  it("resumen del mes solo cuenta el mes (incluido el día 1)", () => {
    expect(resumenMes(f, 2026, 9)).toMatchObject({ totalIngresos: 100000, totalGastos: 25000, totalHormiga: 5000, disponible: 75000 });
  });
  it("resumen del día", () => {
    expect(resumenDia(f, "2026-10-31")).toEqual({ ingresos: 100000, gastos: 5000 });
  });
});

describe("hábitos", () => {
  const now = new Date(2026, 9, 31, 21, 0);
  it("racha no se rompe si hoy aún no se marca", () => {
    expect(racha(["2026-10-29", "2026-10-30"], now)).toBe(2);
    expect(racha(["2026-10-29", "2026-10-30", "2026-10-31"], now)).toBe(3);
    expect(racha(["2026-10-28"], now)).toBe(0);
  });
  it("semana de lunes a domingo", () => {
    const s = semana(["2026-10-27"], now);
    expect(s[0].iso).toBe("2026-10-26");
    expect(s[1].hecho).toBe(true);
    expect(s[5].esHoy).toBe(true);
    expect(s[6].futuro).toBe(true);
  });
});

describe("progreso del día", () => {
  it("cuenta vueltas hechas hoy y hábitos", () => {
    expect(progresoDia({ vueltasAbiertasHoy: 2, vueltasHechasHoy: 1, habitosHechos: 1, habitosTotal: 2 })).toEqual({ hechas: 2, total: 5, pct: 40 });
    expect(progresoDia({ vueltasAbiertasHoy: 0, vueltasHechasHoy: 3, habitosHechos: 2, habitosTotal: 2 }).pct).toBe(100);
  });
});

describe("PIN", () => {
  it("se guarda cifrado y se comprueba", async () => {
    expect(hasPin()).toBe(false);
    await setPin("2580");
    expect(hasPin()).toBe(true);
    expect(localStorage.getItem("merapela:pin")).not.toContain("2580");
    expect((await checkPin("2580")).ok).toBe(true);
    expect((await checkPin("1111")).ok).toBe(false);
    clearPin();
    expect(hasPin()).toBe(false);
  });
  it("tras 5 intentos fallidos hay que esperar", async () => {
    await setPin("2580");
    let r;
    for (let i = 0; i < MAX_FALLOS; i++) r = await checkPin("0000", 1000);
    expect(r.esperaMs).toBeGreaterThan(0);
    expect((await checkPin("2580", 2000)).ok).toBe(false); // ni el correcto mientras espera
    expect((await checkPin("2580", 1000 + 31000)).ok).toBe(true);
  });
  it("solo acepta 4 números", async () => {
    await expect(setPin("12a4")).rejects.toThrow();
    await expect(setPin("123")).rejects.toThrow();
  });
});
