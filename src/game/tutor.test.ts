import { describe, expect, it } from "vitest";
import { createEmptyBoard, neighborsOf, revealCell, toggleFlag } from "./engine";
import { analyzeDefeat, findHint, isSolvableWithoutGuessing } from "./tutor";
import type { Board, Pos } from "./types";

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

describe("findHint", () => {
  it("sin casillas reveladas, invita al primer clic", () => {
    const board = boardWith(3, 3, [{ row: 0, col: 0 }]);
    expect(findHint(board).kind).toBe("none");
  });

  it("detecta un número satisfecho por banderas (vecinas seguras)", () => {
    const board = boardWith(3, 3, [{ row: 0, col: 0 }]);
    const { board: revealed } = revealCell(board, 1, 1);
    const flagged = toggleFlag(revealed, 0, 0);

    const hint = findHint(flagged);
    expect(hint.kind).toBe("reveal-safe");
    expect(hint.anchor).toEqual({ row: 1, col: 1 });
    expect(hint.targets.length).toBe(7);
  });

  it("detecta un número con tantas ocultas como minas (todas minas)", () => {
    // Mina en (0,0). Revelando todas las seguras menos las vecinas
    // diagonales, el 1 de (0,1) queda con una única oculta: la mina.
    const board = boardWith(3, 3, [{ row: 0, col: 0 }]);
    let state = board;
    for (const pos of [
      { row: 0, col: 1 },
      { row: 1, col: 0 },
      { row: 1, col: 1 },
      { row: 2, col: 2 },
    ]) {
      state = revealCell(state, pos.row, pos.col).board;
    }
    const hint = findHint(state);
    expect(hint.kind).toBe("flag-mines");
    expect(hint.targets).toContainEqual({ row: 0, col: 0 });
  });
});

describe("analyzeDefeat", () => {
  const config = { rows: 3, cols: 3, mines: 1 };

  it("veredicto 'deducible-mine' si un número forzaba la mina", () => {
    // Mina en (0,0). El 1 de (1,1) revelado con (0,1),(1,0) también
    // reveladas: su única oculta era la mina → era deducible.
    const board = boardWith(3, 3, [{ row: 0, col: 0 }]);
    let state = board;
    for (const pos of [
      { row: 1, col: 1 },
      { row: 0, col: 1 },
      { row: 1, col: 0 },
      { row: 2, col: 2 },
    ]) {
      state = revealCell(state, pos.row, pos.col).board;
    }
    const pm = analyzeDefeat(state, 0, 0, config);
    expect(pm.verdict).toBe("deducible-mine");
    expect(pm.clicked).toEqual({ row: 0, col: 0 });
  });

  it("veredicto 'wrong-flag' si un número parecía completo por una bandera falsa", () => {
    const board = boardWith(3, 3, [{ row: 0, col: 0 }]);
    let state = revealCell(board, 1, 1).board;
    // Bandera equivocada en (0,1): el 1 de (1,1) parece satisfecho.
    state = toggleFlag(state, 0, 1);
    const pm = analyzeDefeat(state, 0, 0, config);
    expect(pm.verdict).toBe("wrong-flag");
  });

  it("veredicto 'risky-guess' cuando había información no concluyente", () => {
    const board = boardWith(3, 3, [{ row: 0, col: 0 }]);
    const state = revealCell(board, 1, 1).board;
    // El 1 vigila 8 ocultas: pisar la mina era una apuesta, no un error lógico.
    const pm = analyzeDefeat(state, 0, 0, config);
    expect(pm.verdict).toBe("risky-guess");
    expect(pm.message).toMatch(/%/);
  });

  it("veredicto 'blind-guess' sin información alrededor", () => {
    const board = boardWith(5, 5, [{ row: 0, col: 0 }]);
    // Nada revelado: clic directo sobre la mina.
    const pm = analyzeDefeat(board, 0, 0, { rows: 5, cols: 5, mines: 1 });
    expect(pm.verdict).toBe("blind-guess");
  });
});

describe("isSolvableWithoutGuessing", () => {
  it("acepta un tablero trivial: una mina arrinconada", () => {
    const board = boardWith(3, 3, [{ row: 0, col: 0 }]);
    expect(isSolvableWithoutGuessing(board, 2, 2)).toBe(true);
  });

  it("acepta un tablero que exige la regla de subconjuntos (1-2-1)", () => {
    // Minas en (0,0) y (0,2): tras abrir la fila inferior queda el patrón
    // 1-2-1, irresoluble con reglas básicas pero claro por subconjuntos.
    const board = boardWith(3, 3, [
      { row: 0, col: 0 },
      { row: 0, col: 2 },
    ]);
    expect(isSolvableWithoutGuessing(board, 2, 1)).toBe(true);
  });

  it("usa el recuento global cuando los números ya no opinan", () => {
    // 1×5 con minas en los dos extremos izquierdos: el 1 de (0,2) delata
    // a (0,1), y la mina de (0,0) solo cae por recuento de minas restantes.
    const board = boardWith(1, 5, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
    ]);
    expect(isSolvableWithoutGuessing(board, 0, 4)).toBe(true);
  });

  it("rechaza un tablero donde solo queda adivinar", () => {
    // 2×2 con una mina: el 1 revelado vigila tres ocultas y ninguna
    // regla decide cuál esconde la mina.
    const board = boardWith(2, 2, [{ row: 0, col: 0 }]);
    expect(isSolvableWithoutGuessing(board, 1, 1)).toBe(false);
  });
});
