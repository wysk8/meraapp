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
