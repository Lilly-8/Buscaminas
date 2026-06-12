import type { Board, BoardConfig, CellState, Pos } from "./types";

/** Crea un tablero vacío (sin minas) con todas las casillas ocultas. */
export function createEmptyBoard({ rows, cols }: BoardConfig): Board {
  return Array.from({ length: rows }, (_, row) =>
    Array.from(
      { length: cols },
      (_, col): CellState => ({
        row,
        col,
        isMine: false,
        adjacentMines: 0,
        isRevealed: false,
        isFlagged: false,
      }),
    ),
  );
}

function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((cell) => ({ ...cell })));
}

export function neighborsOf(board: Board, row: number, col: number): CellState[] {
  const result: CellState[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const cell = board[row + dr]?.[col + dc];
      if (cell) result.push(cell);
    }
  }
  return result;
}

/**
 * Coloca las minas tras el primer clic, garantizando que la casilla
 * pulsada y sus vecinas queden libres (el primer clic nunca pierde).
 */
export function placeMines(
  board: Board,
  config: BoardConfig,
  safeRow: number,
  safeCol: number,
): Board {
  const next = cloneBoard(board);
  const isSafeZone = (cell: CellState) =>
    Math.abs(cell.row - safeRow) <= 1 && Math.abs(cell.col - safeCol) <= 1;

  const candidates = next.flat().filter((cell) => !isSafeZone(cell));

  // Barajado de Fisher-Yates y minado de las primeras N posiciones.
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  for (const cell of candidates.slice(0, config.mines)) {
    cell.isMine = true;
  }

  for (const cell of next.flat()) {
    cell.adjacentMines = neighborsOf(next, cell.row, cell.col).filter(
      (n) => n.isMine,
    ).length;
  }
  return next;
}

export interface RevealResult {
  board: Board;
  /**
   * Onda de revelado: retraso en ms por casilla ("fila-col"), proporcional
   * a su distancia BFS desde el toque, para animar la cascada como una ola.
   */
  wave: Record<string, number>;
}

/** Milisegundos entre cada anillo de la onda de revelado. */
export const WAVE_STEP_MS = 40;

/**
 * Revela una casilla. Si no tiene minas adyacentes, expande en cascada
 * (BFS por anillos) hacia sus vecinas, anotando la profundidad de cada
 * casilla para que la UI pueda escalonar la animación.
 */
export function revealCell(board: Board, row: number, col: number): RevealResult {
  const start = board[row][col];
  if (start.isRevealed || start.isFlagged) return { board, wave: {} };

  const next = cloneBoard(board);
  const wave: Record<string, number> = {};
  let frontier: CellState[] = [next[row][col]];
  let depth = 0;

  while (frontier.length > 0) {
    const following: CellState[] = [];
    for (const cell of frontier) {
      if (cell.isRevealed || cell.isFlagged) continue;
      cell.isRevealed = true;
      wave[`${cell.row}-${cell.col}`] = depth * WAVE_STEP_MS;

      if (cell.adjacentMines === 0 && !cell.isMine) {
        for (const neighbor of neighborsOf(next, cell.row, cell.col)) {
          if (!neighbor.isRevealed && !neighbor.isFlagged) {
            following.push(neighbor);
          }
        }
      }
    }
    frontier = following;
    depth++;
  }
  return { board: next, wave };
}

/**
 * Acorde: si un número revelado ya tiene todas sus banderas puestas,
 * devuelve las casillas ocultas restantes a su alrededor (las que un
 * jugador experto revelaría de un solo gesto). Vacío si no procede.
 */
export function chordTargets(board: Board, row: number, col: number): Pos[] {
  const cell = board[row][col];
  if (!cell.isRevealed || cell.isMine || cell.adjacentMines === 0) return [];

  const neighbors = neighborsOf(board, row, col);
  const flags = neighbors.filter((n) => n.isFlagged).length;
  if (flags !== cell.adjacentMines) return [];

  return neighbors
    .filter((n) => !n.isRevealed && !n.isFlagged)
    .map((n) => ({ row: n.row, col: n.col }));
}

/** Alterna la bandera de una casilla oculta. */
export function toggleFlag(board: Board, row: number, col: number): Board {
  if (board[row][col].isRevealed) return board;
  const next = cloneBoard(board);
  next[row][col].isFlagged = !next[row][col].isFlagged;
  return next;
}

/** Tras una derrota: muestra todas las minas y marca las banderas erróneas. */
export function revealAllMines(board: Board): Board {
  const next = cloneBoard(board);
  for (const cell of next.flat()) {
    if (cell.isMine) cell.isRevealed = true;
  }
  return next;
}

/** Tras una victoria: deja todas las minas marcadas con bandera. */
export function flagAllMines(board: Board): Board {
  const next = cloneBoard(board);
  for (const cell of next.flat()) {
    if (cell.isMine) cell.isFlagged = true;
  }
  return next;
}

/** Victoria: todas las casillas seguras están reveladas. */
export function isWin(board: Board): boolean {
  return board.flat().every((cell) => cell.isMine || cell.isRevealed);
}

export function countFlags(board: Board): number {
  return board.flat().filter((cell) => cell.isFlagged).length;
}
