import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyBackup, buildBackup, serializeBackup } from "./backup";

/** localStorage de mentira respaldado por un Map, con length y key(). */
function fakeLocalStorage() {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    key: (i: number) => [...store.keys()][i] ?? null,
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
    _store: store,
  };
}

describe("backup", () => {
  let storage: ReturnType<typeof fakeLocalStorage>;

  beforeEach(() => {
    storage = fakeLocalStorage();
    vi.stubGlobal("localStorage", storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("recoge solo las claves de la app", () => {
    storage.setItem("minesweeper-academy-stats", '{"wins":3}');
    storage.setItem("minesweeper-academy-theme", "light");
    storage.setItem("otra-app-cosa", "ignorar");

    const backup = buildBackup();
    expect(backup.app).toBe("minesweeper-academy");
    expect(Object.keys(backup.data).sort()).toEqual([
      "minesweeper-academy-stats",
      "minesweeper-academy-theme",
    ]);
    expect(backup.data["otra-app-cosa"]).toBeUndefined();
  });

  it("un respaldo se restaura tal cual en otra instalación", () => {
    storage.setItem("minesweeper-academy-stats", '{"wins":7}');
    storage.setItem("minesweeper-academy-theme", "dark");
    const snapshot = serializeBackup();

    // Simula reinstalar: estado nuevo y distinto.
    storage._store.clear();
    storage.setItem("minesweeper-academy-stats", '{"wins":0}');

    const result = applyBackup(snapshot);
    expect(result.ok).toBe(true);
    expect(result.keys).toBe(2);
    expect(storage.getItem("minesweeper-academy-stats")).toBe('{"wins":7}');
    expect(storage.getItem("minesweeper-academy-theme")).toBe("dark");
  });

  it("borra el estado previo de la app antes de restaurar", () => {
    storage.setItem("minesweeper-academy-stats", '{"wins":7}');
    const snapshot = serializeBackup();

    // Una clave que no está en el respaldo no debe sobrevivir.
    storage.setItem("minesweeper-academy-game", "{partida vieja}");
    applyBackup(snapshot);
    expect(storage.getItem("minesweeper-academy-game")).toBeNull();
  });

  it("rechaza JSON inválido", () => {
    expect(applyBackup("{no es json").ok).toBe(false);
  });

  it("rechaza un JSON que no es un respaldo de la app", () => {
    const result = applyBackup('{"app":"otra-cosa","data":{}}');
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/respaldo/i);
  });
});
