import { describe, expect, it } from "vitest";
import { createEmptyBoard } from "./engine";
import { placeMinesGuessFree } from "./generator";
import { isSolvableWithoutGuessing } from "./tutor";

describe("placeMinesGuessFree", () => {
  it("coloca el número exacto de minas respetando la zona segura", () => {
    const config = { rows: 6, cols: 6, mines: 5 };
    const board = placeMinesGuessFree(createEmptyBoard(config), config, 3, 3);

    const mines = board.flat().filter((c) => c.isMine);
    expect(mines).toHaveLength(5);
    for (const cell of mines) {
      expect(
        Math.abs(cell.row - 3) <= 1 && Math.abs(cell.col - 3) <= 1,
      ).toBe(false);
    }
  });

  it("produce tableros resolubles sin adivinar", () => {
    // Con 6×6 y 5 minas, los sorteos resolubles abundan: 120 intentos
    // hacen estadísticamente imposible caer en el tablero de respaldo.
    const config = { rows: 6, cols: 6, mines: 5 };
    for (let i = 0; i < 5; i++) {
      const board = placeMinesGuessFree(createEmptyBoard(config), config, 3, 3);
      expect(isSolvableWithoutGuessing(board, 3, 3)).toBe(true);
    }
  });
});
