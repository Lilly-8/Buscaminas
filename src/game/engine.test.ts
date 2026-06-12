import { describe, expect, it } from "vitest";
import {
  chordTargets,
  countFlags,
  createEmptyBoard,
  flagAllMines,
  isWin,
  neighborsOf,
  placeMines,
  revealAllMines,
  revealCell,
  toggleFlag,
  WAVE_STEP_MS,
} from "./engine";
import type { Board, Pos } from "./types";

/** Tablero de pruebas con minas en posiciones conocidas y números correctos. */
function boardWith(rows: number, cols: number, mines: Pos[]): Board {
  const board = createEmptyBoard({ rows, cols, mines: mines.length });
  for (const { row, col } of mines) board[row][col].isMine = true;
  for (const cell of board.flat()) {
    cell.adjacentMines = neighborsOf(board, cell.row, cell.col).filter(
      (n) => n.isMine,
    ).length;
  }
  return board;
}

describe("createEmptyBoard", () => {
  it("crea la rejilla con todas las casillas ocultas y sin minas", () => {
    const board = createEmptyBoard({ rows: 3, cols: 4, mines: 0 });
    expect(board).toHaveLength(3);
    expect(board[0]).toHaveLength(4);
    for (const cell of board.flat()) {
      expect(cell.isMine).toBe(false);
      expect(cell.isRevealed).toBe(false);
      expect(cell.isFlagged).toBe(false);
    }
  });
});

describe("placeMines", () => {
  it("coloca el número exacto de minas fuera de la zona segura", () => {
    const config = { rows: 8, cols: 8, mines: 10 };
    const board = placeMines(createEmptyBoard(config), config, 4, 4);

    const mines = board.flat().filter((c) => c.isMine);
    expect(mines).toHaveLength(10);
    // El primer clic y sus 8 vecinas nunca tienen mina.
    for (const cell of mines) {
      expect(
        Math.abs(cell.row - 4) <= 1 && Math.abs(cell.col - 4) <= 1,
      ).toBe(false);
    }
  });

  it("calcula los números de adyacencia coherentes", () => {
    const config = { rows: 6, cols: 6, mines: 8 };
    const board = placeMines(createEmptyBoard(config), config, 0, 0);
    for (const cell of board.flat()) {
      const expected = neighborsOf(board, cell.row, cell.col).filter(
        (n) => n.isMine,
      ).length;
      expect(cell.adjacentMines).toBe(expected);
    }
  });
});

describe("revealCell", () => {
  it("revela una sola casilla cuando tiene minas adyacentes", () => {
    const board = boardWith(3, 3, [{ row: 0, col: 0 }]);
    const { board: next } = revealCell(board, 1, 1);
    expect(next[1][1].isRevealed).toBe(true);
    expect(next.flat().filter((c) => c.isRevealed)).toHaveLength(1);
  });

  it("expande en cascada las zonas sin minas adyacentes", () => {
    // Única mina en la esquina: revelar la opuesta abre casi todo.
    const board = boardWith(4, 4, [{ row: 0, col: 0 }]);
    const { board: next } = revealCell(board, 3, 3);
    // Solo la mina queda oculta.
    expect(next.flat().filter((c) => !c.isRevealed)).toHaveLength(1);
    expect(next[0][0].isRevealed).toBe(false);
  });

  it("la onda crece con la distancia BFS desde el toque", () => {
    const board = boardWith(4, 4, [{ row: 0, col: 0 }]);
    const { wave } = revealCell(board, 3, 3);
    expect(wave["3-3"]).toBe(0);
    expect(wave["2-2"]).toBe(WAVE_STEP_MS);
    expect(wave["1-1"]).toBe(2 * WAVE_STEP_MS);
  });

  it("no revela casillas con bandera ni re-revela", () => {
    const board = boardWith(3, 3, [{ row: 0, col: 0 }]);
    const flagged = toggleFlag(board, 1, 1);
    const { board: next } = revealCell(flagged, 1, 1);
    expect(next[1][1].isRevealed).toBe(false);
  });
});

describe("toggleFlag", () => {
  it("alterna la bandera de una casilla oculta", () => {
    const board = boardWith(2, 2, []);
    const once = toggleFlag(board, 0, 0);
    expect(once[0][0].isFlagged).toBe(true);
    expect(countFlags(once)).toBe(1);
    const twice = toggleFlag(once, 0, 0);
    expect(twice[0][0].isFlagged).toBe(false);
  });

  it("ignora casillas ya reveladas", () => {
    const board = boardWith(2, 2, []);
    const { board: revealed } = revealCell(board, 0, 0);
    expect(toggleFlag(revealed, 0, 0)[0][0].isFlagged).toBe(false);
  });
});

describe("isWin", () => {
  it("detecta la victoria cuando solo quedan minas sin revelar", () => {
    const board = boardWith(2, 2, [{ row: 0, col: 0 }]);
    let current = board;
    for (const cell of board.flat()) {
      if (!cell.isMine) {
        current = revealCell(current, cell.row, cell.col).board;
      }
    }
    expect(isWin(current)).toBe(true);
    expect(isWin(board)).toBe(false);
  });
});

describe("chordTargets", () => {
  it("devuelve las ocultas restantes cuando las banderas igualan al número", () => {
    // Mina en (0,0); el 1 de (1,1) con bandera correcta habilita el acorde.
    const board = boardWith(3, 3, [{ row: 0, col: 0 }]);
    const { board: revealed } = revealCell(board, 1, 1);
    const flagged = toggleFlag(revealed, 0, 0);

    const targets = chordTargets(flagged, 1, 1);
    expect(targets.length).toBe(7);
    expect(targets).not.toContainEqual({ row: 0, col: 0 });
  });

  it("no devuelve nada si faltan banderas o la casilla no es un número", () => {
    const board = boardWith(3, 3, [{ row: 0, col: 0 }]);
    const { board: revealed } = revealCell(board, 1, 1);
    expect(chordTargets(revealed, 1, 1)).toHaveLength(0); // sin banderas
    expect(chordTargets(revealed, 2, 2)).toHaveLength(0); // oculta
  });
});

describe("final de partida", () => {
  it("revealAllMines muestra todas las minas", () => {
    const board = boardWith(3, 3, [
      { row: 0, col: 0 },
      { row: 2, col: 2 },
    ]);
    const next = revealAllMines(board);
    expect(next[0][0].isRevealed).toBe(true);
    expect(next[2][2].isRevealed).toBe(true);
  });

  it("flagAllMines deja todas las minas con bandera", () => {
    const board = boardWith(3, 3, [{ row: 1, col: 1 }]);
    expect(flagAllMines(board)[1][1].isFlagged).toBe(true);
  });
});
