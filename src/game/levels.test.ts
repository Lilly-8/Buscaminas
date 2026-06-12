import { describe, expect, it } from "vitest";
import {
  customLevelFromSaved,
  customMines,
  DEFAULT_CUSTOM,
  isCustomLevelId,
  LEVELS,
  makeCustomLevel,
} from "./levels";

describe("customMines", () => {
  it("calcula las minas según la densidad elegida", () => {
    expect(customMines(10, 8, "relaxed")).toBe(10); // 80 · 0.12 ≈ 10
    expect(customMines(10, 8, "classic")).toBe(13); // 80 · 0.16 ≈ 13
    expect(customMines(10, 8, "tense")).toBe(16); // 80 · 0.20 = 16
  });

  it("nunca baja de 1 ni invade la zona segura del primer toque", () => {
    expect(customMines(5, 5, "relaxed")).toBeGreaterThanOrEqual(1);
    // Tope: total de casillas menos las 9 del primer toque.
    expect(customMines(5, 5, "tense")).toBeLessThanOrEqual(5 * 5 - 9);
  });
});

describe("makeCustomLevel", () => {
  it("codifica la configuración en el id (un récord por tablero)", () => {
    const level = makeCustomLevel({ rows: 10, cols: 8, density: "classic" });
    expect(level.id).toBe("custom-10x8-13");
    expect(level.board).toEqual({ rows: 10, cols: 8, mines: 13 });
    expect(isCustomLevelId(level.id)).toBe(true);
  });

  it("no interfiere con la progresión: ordinal fuera de los niveles fijos", () => {
    const level = makeCustomLevel(DEFAULT_CUSTOM);
    expect(level.ordinal).toBeGreaterThan(LEVELS.length);
    expect(LEVELS.some((l) => l.id === level.id)).toBe(false);
    expect(level.tutorEnabled).toBe(false);
    expect(level.hintsEnabled).toBe(true);
  });
});

describe("customLevelFromSaved", () => {
  it("reconstruye el nivel conservando id y tablero del guardado", () => {
    const board = { rows: 12, cols: 9, mines: 17 };
    const level = customLevelFromSaved("custom-12x9-17", board);
    expect(level.id).toBe("custom-12x9-17");
    expect(level.board).toEqual(board);
  });
});

describe("isCustomLevelId", () => {
  it("distingue niveles custom de los oficiales", () => {
    expect(isCustomLevelId("custom-8x8-10")).toBe(true);
    for (const level of LEVELS) {
      expect(isCustomLevelId(level.id)).toBe(false);
    }
  });
});
