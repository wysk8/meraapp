import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

// jsdom no trae estas APIs del navegador.
window.scrollTo = () => {};
if (!window.matchMedia) window.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
// Sin canvas en jsdom: el confeti simplemente no se dibuja.
HTMLCanvasElement.prototype.getContext = () => null;

// Sin internet en las pruebas: /api/agente "no existe" salvo que una prueba lo simule.
import { vi as _vi, beforeEach as _be } from "vitest";
_be(() => {
  globalThis.fetch = _vi.fn(async () => ({ ok: false, status: 404, json: async () => ({}), text: async () => "" }));
});
