export interface Pos {
  row: number;
  col: number;
}

export interface CellState {
  row: number;
  col: number;
  isMine: boolean;
  adjacentMines: number;
  isRevealed: boolean;
  isFlagged: boolean;
}

export type Board = CellState[][];

export type GameStatus = "idle" | "playing" | "won" | "lost";

export interface BoardConfig {
  rows: number;
  cols: number;
  mines: number;
}

export const BEGINNER: BoardConfig = { rows: 8, cols: 8, mines: 10 };
