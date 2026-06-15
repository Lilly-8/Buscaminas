import type { Move } from "./replay";
import type { Board } from "./types";

export interface SavedGame {
  levelId: string;
  board: Board;
  seconds: number;
  /** Jugadas de la partida, para que el replay sobreviva al guardado. */
  moves?: Move[];
}

const STORAGE_KEY = "minesweeper-academy-game";

/**
 * Android mata WebViews en segundo plano sin avisar: la partida en curso
 * se guarda en cada movimiento y se restaura al reabrir la app.
 */
export function saveGame(game: SavedGame): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
  } catch {
    // Sin almacenamiento: la partida solo vive en memoria.
  }
}

export function loadSavedGame(): SavedGame | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const game = JSON.parse(raw) as SavedGame;
    // Validación mínima: un guardado corrupto o de otra versión se descarta.
    if (!game.levelId || !Array.isArray(game.board) || !game.board.length) {
      return null;
    }
    return game;
  } catch {
    return null;
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nada que limpiar.
  }
}
