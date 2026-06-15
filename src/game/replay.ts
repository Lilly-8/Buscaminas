import {
  chordTargets,
  createEmptyBoard,
  neighborsOf,
  revealAllMines,
  revealCell,
  toggleFlag,
} from "./engine";
import type { Board, Pos } from "./types";

/**
 * Grabación de partidas: cada acción del jugador se registra como un
 * movimiento con su instante de juego. Como el motor es puro, reproducir
 * una partida es re-ejecutar los movimientos sobre el tablero inicial.
 */

export type MoveKind = "reveal" | "flag" | "chord";

export interface Move {
  kind: MoveKind;
  row: number;
  col: number;
  /** Milisegundos de partida transcurridos al hacer la jugada (sin pausas). */
  ms: number;
}

export interface Replay {
  levelId: string;
  rows: number;
  cols: number;
  /** Disposición de las minas, fijada tras el primer clic. */
  mines: Pos[];
  moves: Move[];
  outcome: "won" | "lost";
  seconds: number;
  /** Fecha de la partida (Date.now()). */
  recordedAt: number;
}

/** Tablero inicial del replay: minas colocadas y números calculados. */
export function initialBoardOf(replay: Replay): Board {
  const board = createEmptyBoard({
    rows: replay.rows,
    cols: replay.cols,
    mines: replay.mines.length,
  });
  for (const { row, col } of replay.mines) {
    const cell = board[row]?.[col];
    if (cell) cell.isMine = true;
  }
  for (const cell of board.flat()) {
    cell.adjacentMines = neighborsOf(board, cell.row, cell.col).filter(
      (n) => n.isMine,
    ).length;
  }
  return board;
}

/**
 * Aplica un movimiento con la misma semántica que la partida real:
 * revelar (o acordar sobre) una mina destapa todas las minas.
 */
export function applyMove(board: Board, move: Move): Board {
  switch (move.kind) {
    case "flag":
      return toggleFlag(board, move.row, move.col);
    case "reveal": {
      const cell = board[move.row]?.[move.col];
      if (!cell || cell.isRevealed || cell.isFlagged) return board;
      if (cell.isMine) return revealAllMines(board);
      return revealCell(board, move.row, move.col).board;
    }
    case "chord": {
      const targets = chordTargets(board, move.row, move.col);
      if (targets.some((t) => board[t.row][t.col].isMine)) {
        return revealAllMines(board);
      }
      let working = board;
      for (const t of targets) {
        working = revealCell(working, t.row, t.col).board;
      }
      return working;
    }
  }
}

/** Tablero tras los primeros `count` movimientos del replay. */
export function boardAtMove(replay: Replay, count: number): Board {
  let board = initialBoardOf(replay);
  for (const move of replay.moves.slice(0, count)) {
    board = applyMove(board, move);
  }
  return board;
}

// ---------------------------------------------------------------------------
// Persistencia: el último replay (para el post-mortem) y el de la mejor
// marca de cada nivel (para el futuro modo "sombra").
// ---------------------------------------------------------------------------

const LAST_KEY = "minesweeper-academy-replay-last";
const BEST_KEY = "minesweeper-academy-replay-best";

function isValidReplay(replay: Replay | null | undefined): replay is Replay {
  return Boolean(
    replay &&
      replay.levelId &&
      replay.rows > 0 &&
      replay.cols > 0 &&
      Array.isArray(replay.mines) &&
      Array.isArray(replay.moves),
  );
}

export function saveLastReplay(replay: Replay): void {
  try {
    localStorage.setItem(LAST_KEY, JSON.stringify(replay));
  } catch {
    // Sin almacenamiento: el replay solo vive en memoria.
  }
}

export function loadLastReplay(): Replay | null {
  try {
    const raw = localStorage.getItem(LAST_KEY);
    if (!raw) return null;
    const replay = JSON.parse(raw) as Replay;
    return isValidReplay(replay) ? replay : null;
  } catch {
    return null;
  }
}

/** Guarda el replay como mejor marca de su nivel (sobrescribe el anterior). */
export function saveBestReplay(replay: Replay): void {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, Replay>) : {};
    all[replay.levelId] = replay;
    localStorage.setItem(BEST_KEY, JSON.stringify(all));
  } catch {
    // Sin almacenamiento: el replay solo vive en memoria.
  }
}

export function loadBestReplay(levelId: string): Replay | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    const replay = (JSON.parse(raw) as Record<string, Replay>)[levelId];
    return isValidReplay(replay) ? replay : null;
  } catch {
    return null;
  }
}
