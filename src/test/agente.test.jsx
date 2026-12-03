import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { DataProvider } from "../data/DataProvider.jsx";
import { AppRoutes } from "../App.jsx";
import { analizar, limpiarEntrada, leerRespuesta, canalYouTube } from "../../api/_agente-core.js";
import { armarCopia } from "../lib/backup.js";

const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) });

const RESPUESTA = {
  resumen: "Mera crece con videos de calle.",
  loQueFunciona: ["Videos del barrio: 3x más vistas"],
  competencia: [{ nombre: "Creador X", red: "TikTok", queHace: "retos", leccion: "ganchos cortos" }],
  ideas: [{ titulo: "Probando comida de la calle 26", red: "TikTok", formato: "short", gancho: "¿Cuánto cuesta…?", porque: "lo de comida pega" }],
  noVerificado: ["Seguidores de Kick"],
};
const claudeOk = {
  stop_reason: "end_turn",
  usage: { server_tool_use: { web_search_requests: 3 } },
  content: [
    { type: "server_tool_use", name: "web_search", input: { query: "x" } },
    { type: "text", text: "Encontré esto", citations: [{ type: "web_search_result_location", url: "https://ej.com/a", title: "Fuente A" }] },
    { type: "text", text: "```json\n" + JSON.stringify(RESPUESTA) + "\n```" },
  ],
};

describe("agente (servidor)", () => {
  it("limita lo que entra", () => {
    const e = limpiarEntrada({ competencia: Array(30).fill("a"), cuentas: { youtube: ["@a", "@b", "@c", "@d"] }, enfoque: "x".repeat(2000) });
    expect(e.competencia).toHaveLength(8);
    expect(e.cuentas.youtube).toHaveLength(3);
    expect(e.enfoque.length).toBe(400);
  });

  it("lee el JSON y las fuentes citadas", () => {
    const r = leerRespuesta(claudeOk);
    expect(r.ideas[0].titulo).toMatch(/calle 26/);
    expect(r.fuentes).toEqual([{ url: "https://ej.com/a", titulo: "Fuente A" }]);
    expect(r.busquedas).toBe(3);
    expect(() => leerRespuesta({ content: [{ type: "text", text: "nada" }] })).toThrow(/formato/);
  });

  it("YouTube: trae canal y videos con números reales", async () => {
    const f = vi.fn(async (url) => {
      if (url.includes("/channels?")) {
        expect(url).toContain("forHandle=%40merapela");
        return json({ items: [{ id: "UCx", snippet: { title: "Mera Pela", customUrl: "@merapela" }, statistics: { subscriberCount: "1200", videoCount: "40" }, contentDetails: { relatedPlaylists: { uploads: "UUx" } } }] });
      }
      if (url.includes("/playlistItems?")) return json({ items: [{ contentDetails: { videoId: "v1" } }] });
      return json({ items: [{ id: "v1", snippet: { title: "Probando cervezas", publishedAt: "2026-11-20T00:00:00Z" }, statistics: { viewCount: "5300", likeCount: "400", commentCount: "35" }, contentDetails: { duration: "PT9M" } }] });
    });
    const c = await canalYouTube("https://www.youtube.com/@merapela", "k", f);
    expect(c.suscriptores).toBe(1200);
    expect(c.videos[0]).toMatchObject({ titulo: "Probando cervezas", vistas: 5300 });
  });

  it("análisis completo: pasa datos de YouTube a Claude y usa búsqueda web", async () => {
    let enviado;
    const f = vi.fn(async (url, opts) => {
      if (url.startsWith("https://api.anthropic.com")) {
        enviado = JSON.parse(opts.body);
        expect(opts.headers["x-api-key"]).toBe("sk-test");
        return json(claudeOk);
      }
      if (url.includes("/channels?")) return json({ items: [] });
      return json({ items: [] });
    });
    const r = await analizar({ cuentas: { youtube: ["@merapela"], tiktok: ["@mera"] } }, { ANTHROPIC_API_KEY: "sk-test", YOUTUBE_API_KEY: "yt" }, { fetcher: f, hoy: "2026-12-02" });
    expect(enviado.tools[0]).toMatchObject({ type: "web_search_20250305", name: "web_search" });
    expect(enviado.messages[0].content).toContain("@mera");
    expect(enviado.messages[0].content).toContain("Canal no encontrado");
    expect(r.ideas).toHaveLength(1);
    expect(r.youtube[0].error).toBe("Canal no encontrado");
  });

  it("si Claude pausa la búsqueda (pause_turn), sigue", async () => {
    let n = 0;
    const f = vi.fn(async () => (++n === 1 ? json({ stop_reason: "pause_turn", content: [{ type: "text", text: "buscando" }] }) : json(claudeOk)));
    const r = await analizar({ cuentas: { tiktok: ["@mera"] } }, { ANTHROPIC_API_KEY: "k" }, { fetcher: f });
    expect(n).toBe(2);
    expect(r.sinYouTube).toBe(true);
  });
});

function abrirIdeas() {
  return render(
    <DataProvider>
      <MemoryRouter initialEntries={["/contenido?tab=ideas"]}>
        <AppRoutes />
      </MemoryRouter>
    </DataProvider>
  );
}

describe("agente (en la app)", () => {
  it("sin servidor dice que no está activado (nada inventado)", async () => {
    abrirIdeas();
    expect(await screen.findByText(/todavía no está activado/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Analizar/ })).toBeNull();
  });

  it("pide la clave, analiza y guarda una idea en Ideas", async () => {
    globalThis.fetch = vi.fn(async (url, opts = {}) => {
      if (opts.method === "GET") return json({ listo: true, youtube: false });
      expect(opts.headers["x-agente-clave"]).toBe("secreta");
      const body = JSON.parse(opts.body);
      expect(body.cuentas.tiktok).toEqual(["@mera", "@mera2"]);
      return json({ ...leerRespuesta(claudeOk), youtube: [], sinYouTube: true, fecha: "2026-12-02T20:00:00Z" });
    });
    abrirIdeas();
    fireEvent.change(await screen.findByLabelText("Clave del agente"), { target: { value: "secreta" } });
    fireEvent.click(screen.getByRole("button", { name: /Guardar clave/ }));
    const boton = await screen.findByRole("button", { name: /Analizar y sacar ideas/ });
    expect(boton.disabled).toBe(true); // sin cuentas no deja
    fireEvent.change(screen.getByLabelText("Cuenta de TikTok"), { target: { value: "@mera, @mera2" } });
    fireEvent.click(boton);
    expect(await screen.findByText("Probando comida de la calle 26")).toBeTruthy();
    expect(screen.getByText(/Seguidores de Kick/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Guardar idea: Probando comida/ }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem("merapela:ideas"))[0]).toMatchObject({ title: "Probando comida de la calle 26", platform: "TikTok" }));
    expect(Object.keys(armarCopia().datos)).not.toContain("agente_clave");
  });

  it("clave mala: avisa y la vuelve a pedir", async () => {
    localStorage.setItem("merapela:agente_clave", JSON.stringify("mala"));
    localStorage.setItem("merapela:agente_cfg", JSON.stringify({ cuentas: { tiktok: "@mera" } }));
    globalThis.fetch = vi.fn(async (url, opts = {}) => (opts.method === "GET" ? json({ listo: true }) : json({ error: "Clave del agente incorrecta." }, 401)));
    abrirIdeas();
    fireEvent.click(await screen.findByRole("button", { name: /Analizar y sacar ideas/ }));
    expect(await screen.findByText("Clave del agente incorrecta.")).toBeTruthy();
    expect(await screen.findByLabelText("Clave del agente")).toBeTruthy();
  });
});
