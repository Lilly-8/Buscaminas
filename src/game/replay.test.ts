import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isWin } from "./engine";
import {
  applyMove,
  boardAtMove,
  initialBoardOf,
  loadBestReplay,
  loadLastReplay,
  saveBestReplay,
  saveLastReplay,
  type Replay,
} from "./replay";

/** Replay de 3×3 con una sola mina en la esquina (0,0). */
function replayWith(moves: Replay["moves"], outcome: Replay["outcome"]): Replay {
  return {
    levelId: "initiation",
    rows: 3,
    cols: 3,
    mines: [{ row: 0, col: 0 }],
    moves,
    outcome,
    seconds: 10,
    recordedAt: 0,
  };
}

describe("initialBoardOf", () => {
  it("reconstruye el tablero con minas y números de adyacencia", () => {
    const board = initialBoardOf(replayWith([], "won"));
    expect(board[0][0].isMine).toBe(true);
    expect(board[0][1].adjacentMines).toBe(1);
    expect(board[1][1].adjacentMines).toBe(1);
    expect(board[2][2].adjacentMines).toBe(0);
    for (const cell of board.flat()) {
      expect(cell.isRevealed).toBe(false);
      expect(cell.isFlagged).toBe(false);
    }
  });
});

describe("applyMove", () => {
  it("un revelado seguro expande en cascada igual que el motor", () => {
    const board = initialBoardOf(replayWith([], "won"));
    const next = applyMove(board, { kind: "reveal", row: 2, col: 2, ms: 0 });
    // La cascada desde la esquina opuesta limpia todo menos la mina.
    expect(isWin(next)).toBe(true);
    expect(next[0][0].isRevealed).toBe(false);
  });

  it("revelar una mina destapa todas las minas (jugada fatal)", () => {
    const board = initialBoardOf(replayWith([], "lost"));
    const next = applyMove(board, { kind: "reveal", row: 0, col: 0, ms: 0 });
    expect(next[0][0].isRevealed).toBe(true);
  });

  it("la bandera alterna igual que en la partida", () => {
    const board = initialBoardOf(replayWith([], "won"));
    const flagged = applyMove(board, { kind: "flag", row: 0, col: 0, ms: 0 });
    expect(flagged[0][0].isFlagged).toBe(true);
    const unflagged = applyMove(flagged, { kind: "flag", row: 0, col: 0, ms: 0 });
    expect(unflagged[0][0].isFlagged).toBe(false);
  });

  it("el acorde revela las vecinas de un número satisfecho", () => {
    let board = initialBoardOf(replayWith([], "won"));
    board = applyMove(board, { kind: "reveal", row: 1, col: 1, ms: 0 });
    board = applyMove(board, { kind: "flag", row: 0, col: 0, ms: 0 });
    board = applyMove(board, { kind: "chord", row: 1, col: 1, ms: 0 });
    expect(isWin(board)).toBe(true);
  });

  it("un acorde sobre bandera mal puesta destapa las minas", () => {
    let board = initialBoardOf(replayWith([], "lost"));
    board = applyMove(board, { kind: "reveal", row: 1, col: 1, ms: 0 });
    board = applyMove(board, { kind: "flag", row: 0, col: 1, ms: 0 });
    board = applyMove(board, { kind: "chord", row: 1, col: 1, ms: 0 });
    expect(board[0][0].isRevealed).toBe(true);
  });
});

describe("boardAtMove", () => {
  const replay = replayWith(
    [
      { kind: "reveal", row: 1, col: 1, ms: 0 },
      { kind: "flag", row: 0, col: 0, ms: 1200 },
      { kind: "chord", row: 1, col: 1, ms: 2500 },
    ],
    "won",
  );

  it("con count 0 devuelve el tablero inicial intacto", () => {
    const board = boardAtMove(replay, 0);
    expect(board.flat().some((c) => c.isRevealed || c.isFlagged)).toBe(false);
  });

  it("reproduce la partida hasta el movimiento pedido", () => {
    const board = boardAtMove(replay, 2);
    expect(board[1][1].isRevealed).toBe(true);
    expect(board[0][0].isFlagged).toBe(true);
    expect(isWin(board)).toBe(false);
  });

  it("reproducir todos los movimientos llega al desenlace grabado", () => {
    expect(isWin(boardAtMove(replay, replay.moves.length))).toBe(true);
  });
});

describe("persistencia de replays", () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("guarda y recupera el último replay", () => {
    const replay = replayWith([{ kind: "reveal", row: 2, col: 2, ms: 0 }], "won");
    saveLastReplay(replay);
    expect(loadLastReplay()).toEqual(replay);
  });

  it("guarda el mejor replay por nivel sin pisar otros niveles", () => {
    const first = replayWith([], "won");
    const other = { ...replayWith([], "won"), levelId: "patterns" };
    saveBestReplay(first);
    saveBestReplay(other);
    expect(loadBestReplay("initiation")?.levelId).toBe("initiation");
    expect(loadBestReplay("patterns")?.levelId).toBe("patterns");
    expect(loadBestReplay("master")).toBeNull();
  });

  it("devuelve null ante datos corruptos", () => {
    store.set("minesweeper-academy-replay-last", "{esto no es json");
    expect(loadLastReplay()).toBeNull();
  });
});
