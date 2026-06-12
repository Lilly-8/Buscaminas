import { memo } from "react";
import type { CellState, GameStatus } from "../game/types";
import { useLongPress } from "../game/useLongPress";

export type CellHighlight =
  | "hint-anchor"
  | "hint-target"
  | "tutor-anchor"
  | "tutor-target"
  | "pm-anchor"
  | "pm-target"
  | "pm-clicked";

export type CellSize = "lg" | "md" | "sm";

interface CellProps {
  cell: CellState;
  status: GameStatus;
  size: CellSize;
  /** Si el tap normal pone bandera en lugar de revelar. */
  flagMode: boolean;
  /** Si el nivel permite inspeccionar números (modo tutorial). */
  tutorEnabled: boolean;
  highlight?: CellHighlight;
  /** Retraso (ms) de la onda de revelado en cascada. */
  revealDelay?: number;
  onReveal: (row: number, col: number) => void;
  onFlag: (row: number, col: number) => void;
  /** Tap sobre un número revelado: el padre decide acorde o inspección. */
  onNumberTap: (row: number, col: number) => void;
  onInspect: (row: number, col: number) => void;
  onInspectEnd: () => void;
}

/** Tonos pastel apagados, uno por cantidad de minas adyacentes. */
export const NUMBER_COLORS: Record<number, string> = {
  1: "text-sky-300/90",
  2: "text-emerald-300/90",
  3: "text-amber-300/90",
  4: "text-violet-300/90",
  5: "text-rose-300/90",
  6: "text-teal-300/90",
  7: "text-fuchsia-300/90",
  8: "text-slate-300/90",
};

/**
 * El tamaño real lo dicta la rejilla del tablero (celdas fluidas que llenan
 * el ancho de pantalla); aquí solo se ajustan tipografía y redondeo.
 */
const SIZE_CLASSES: Record<CellSize, string> = {
  lg: "rounded-xl text-base",
  md: "rounded-lg text-sm",
  sm: "rounded-md text-xs",
};

const HIGHLIGHT_OUTLINE: Record<CellHighlight, string> = {
  "hint-anchor": "outline-solid outline-2 -outline-offset-2 outline-sky-300/70",
  "hint-target": "outline-solid outline-1 -outline-offset-1 outline-sky-300/40",
  "tutor-anchor": "outline-solid outline-2 -outline-offset-2 outline-violet-300/70",
  "tutor-target": "outline-solid outline-1 -outline-offset-1 outline-violet-300/40",
  "pm-anchor": "outline-solid outline-2 -outline-offset-2 outline-amber-300/70",
  "pm-target": "outline-solid outline-1 -outline-offset-1 outline-amber-300/40",
  "pm-clicked": "outline-solid outline-2 -outline-offset-2 outline-rose-400/80",
};

const HIGHLIGHT_TINT: Record<CellHighlight, string> = {
  "hint-anchor": "bg-sky-300/15",
  "hint-target": "bg-sky-300/10",
  "tutor-anchor": "bg-violet-300/15",
  "tutor-target": "bg-violet-300/10",
  "pm-anchor": "bg-amber-300/15",
  "pm-target": "bg-amber-300/10",
  "pm-clicked": "bg-rose-400/20",
};

function CellComponent({
  cell,
  status,
  size,
  flagMode,
  tutorEnabled,
  highlight,
  revealDelay,
  onReveal,
  onFlag,
  onNumberTap,
  onInspect,
  onInspectEnd,
}: CellProps) {
  const gameOver = status === "won" || status === "lost";
  const canReveal = !gameOver && !cell.isRevealed;
  const isNumber = cell.isRevealed && !cell.isMine && cell.adjacentMines > 0;
  const inspectable = isNumber && !gameOver && tutorEnabled;

  const pressHandlers = useLongPress({
    onTap: () => {
      if (canReveal) {
        if (flagMode) onFlag(cell.row, cell.col);
        else onReveal(cell.row, cell.col);
      } else if (isNumber && !gameOver) {
        onNumberTap(cell.row, cell.col);
      }
    },
    // El tap largo siempre alterna la bandera, sin importar el modo activo.
    onLongPress: () => {
      if (canReveal) onFlag(cell.row, cell.col);
    },
  });

  const base =
    "relative flex aspect-square w-full touch-manipulation select-none items-center justify-center font-semibold " +
    `transition-all duration-200 ${SIZE_CLASSES[size]}`;

  let surface: string;
  if (cell.isRevealed) {
    surface = cell.isMine
      ? "bg-rose-400/15 ring-1 ring-inset ring-rose-400/30"
      : "bg-slate-800/60 ring-1 ring-inset ring-white/[0.03]";
  } else {
    surface =
      "bg-slate-700/70 shadow-sm shadow-black/30 ring-1 ring-inset ring-white/5 " +
      (canReveal
        ? "cursor-pointer hover:bg-slate-600/70 hover:ring-white/10 active:scale-90"
        : "");
  }

  const cursor = canReveal
    ? ""
    : inspectable
      ? "cursor-help"
      : "cursor-default";

  const outline = highlight ? HIGHLIGHT_OUTLINE[highlight] : "";

  // La onda retrasa tanto el cambio de fondo (transition) como el pop del
  // contenido (animation), para que la cascada avance como una ola.
  const waveStyle = revealDelay
    ? { transitionDelay: `${revealDelay}ms`, animationDelay: `${revealDelay}ms` }
    : undefined;

  return (
    <button
      type="button"
      className={`${base} ${surface} ${cursor} ${outline}`}
      style={waveStyle}
      {...pressHandlers}
      onMouseEnter={inspectable ? () => onInspect(cell.row, cell.col) : undefined}
      onMouseLeave={inspectable ? onInspectEnd : undefined}
      aria-label={
        cell.isRevealed
          ? cell.isMine
            ? "Mina"
            : `Casilla con ${cell.adjacentMines} minas adyacentes`
          : cell.isFlagged
            ? "Casilla marcada con bandera"
            : "Casilla oculta"
      }
    >
      {highlight && (
        <span
          className={`pointer-events-none absolute inset-0 rounded-[inherit] transition-all duration-200 ${HIGHLIGHT_TINT[highlight]} ${
            // Las casillas de una pista laten suavemente para guiar la mirada.
            highlight === "hint-anchor" || highlight === "hint-target"
              ? "animate-hint-pulse"
              : ""
          }`}
        />
      )}

      {cell.isRevealed && cell.isMine && (
        <span
          className="h-2.5 w-2.5 animate-cell-reveal rounded-full bg-rose-300 shadow-[0_0_10px_2px] shadow-rose-400/40"
          style={revealDelay ? { animationDelay: `${revealDelay}ms` } : undefined}
        />
      )}

      {isNumber && (
        <span
          className={`animate-cell-reveal ${NUMBER_COLORS[cell.adjacentMines]}`}
          style={revealDelay ? { animationDelay: `${revealDelay}ms` } : undefined}
        >
          {cell.adjacentMines}
        </span>
      )}

      {!cell.isRevealed && cell.isFlagged && (
        <span className="animate-cell-reveal text-amber-300/90">⚑</span>
      )}
    </button>
  );
}

export const Cell = memo(CellComponent);
