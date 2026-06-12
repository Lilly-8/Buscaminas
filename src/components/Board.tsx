import type { Board as BoardType, GameStatus } from "../game/types";
import { Cell, type CellHighlight, type CellSize } from "./Cell";

interface BoardProps {
  board: BoardType;
  status: GameStatus;
  flagMode: boolean;
  tutorEnabled: boolean;
  /** Resaltados activos, indexados por "fila-columna". */
  highlights: Record<string, CellHighlight>;
  /** Onda de revelado: retraso de animación por casilla. */
  wave: Record<string, number>;
  onReveal: (row: number, col: number) => void;
  onFlag: (row: number, col: number) => void;
  onNumberTap: (row: number, col: number) => void;
  onInspect: (row: number, col: number) => void;
  onInspectEnd: () => void;
}

export function Board({
  board,
  status,
  flagMode,
  tutorEnabled,
  highlights,
  wave,
  onReveal,
  onFlag,
  onNumberTap,
  onInspect,
  onInspectEnd,
}: BoardProps) {
  const cols = board[0]?.length ?? 0;
  // Más de 10 columnas ya no caben con casillas dignas de un dedo:
  // el tablero pasa a scroll táctil con celdas de tamaño fijo.
  const scrollable = cols > 10;
  const size: CellSize = scrollable ? "sm" : cols >= 10 ? "md" : "lg";

  const cells = board.flat().map((cell) => (
    <Cell
      key={`${cell.row}-${cell.col}`}
      cell={cell}
      status={status}
      size={size}
      flagMode={flagMode}
      tutorEnabled={tutorEnabled}
      highlight={highlights[`${cell.row}-${cell.col}`]}
      revealDelay={wave[`${cell.row}-${cell.col}`]}
      onReveal={onReveal}
      onFlag={onFlag}
      onNumberTap={onNumberTap}
      onInspect={onInspect}
      onInspectEnd={onInspectEnd}
    />
  ));

  if (scrollable) {
    return (
      <div
        className="w-full touch-pan-x touch-pan-y select-none overflow-auto overscroll-contain rounded-3xl bg-slate-900/70 shadow-xl shadow-black/40 ring-1 ring-white/5"
        style={{ maxHeight: "62vh", maxWidth: `${cols * 2.5}rem` }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div
          className="grid w-max gap-1 p-2"
          style={{ gridTemplateColumns: `repeat(${cols}, 2.25rem)` }}
        >
          {cells}
        </div>
      </div>
    );
  }

  return (
    <div
      // Celdas fluidas: la rejilla llena el ancho disponible del teléfono y
      // se topa en ~3.25rem por celda para no agigantarse en tablet/desktop.
      className={`grid w-full touch-manipulation select-none rounded-3xl bg-slate-900/70 shadow-xl shadow-black/40 ring-1 ring-white/5 ${
        size === "lg" ? "gap-1.5 p-2.5 sm:p-3" : "gap-1 p-2 sm:p-2.5"
      }`}
      style={{
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        maxWidth: `${cols * 3.25}rem`,
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {cells}
    </div>
  );
}
