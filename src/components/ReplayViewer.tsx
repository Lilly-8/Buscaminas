import { useEffect, useMemo, useState } from "react";
import { boardAtMove, type MoveKind, type Replay } from "../game/replay";
import type { CellState } from "../game/types";
import { NUMBER_COLORS } from "./Cell";

interface ReplayViewerProps {
  replay: Replay;
}

const KIND_LABELS: Record<MoveKind, string> = {
  reveal: "Revelar",
  flag: "Bandera",
  chord: "Acorde",
};

/** Ritmo de reproducción: respeta las pausas reales del jugador, acotadas. */
const MIN_STEP_MS = 350;
const MAX_STEP_MS = 1600;

type ReplayHighlight = "last" | "fatal";

/** Casilla en miniatura, solo lectura: mismo lenguaje visual que la partida. */
function ReplayCell({
  cell,
  highlight,
}: {
  cell: CellState;
  highlight?: ReplayHighlight;
}) {
  const surface = cell.isRevealed
    ? cell.isMine
      ? "bg-rose-400/15 ring-1 ring-inset ring-rose-400/30"
      : "bg-slate-800/60 ring-1 ring-inset ring-white/[0.03]"
    : "bg-slate-700/70 ring-1 ring-inset ring-white/5";

  const outline =
    highlight === "fatal"
      ? "outline-solid outline-2 -outline-offset-1 outline-rose-400/80"
      : highlight === "last"
        ? "outline-solid outline-2 -outline-offset-1 outline-sky-300/70"
        : "";

  return (
    <span
      className={`flex aspect-square w-full items-center justify-center rounded-md text-xs font-semibold ${surface} ${outline}`}
    >
      {cell.isRevealed && cell.isMine && (
        <span className="h-2 w-2 rounded-full bg-rose-300 shadow-[0_0_8px_2px] shadow-rose-400/40" />
      )}
      {cell.isRevealed && !cell.isMine && cell.adjacentMines > 0 && (
        <span className={NUMBER_COLORS[cell.adjacentMines]}>
          {cell.adjacentMines}
        </span>
      )}
      {!cell.isRevealed && cell.isFlagged && (
        <span className="text-amber-300/90">⚑</span>
      )}
    </span>
  );
}

function ControlButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-10 w-10 items-center justify-center rounded-full text-sm text-slate-300 ring-1 ring-white/10 transition-all duration-200 enabled:hover:bg-slate-800/60 enabled:active:scale-90 disabled:opacity-30"
    >
      {children}
    </button>
  );
}

/**
 * Repasa una partida grabada jugada a jugada: rebobina, avanza o reproduce
 * la secuencia al ritmo real del jugador.
 */
export function ReplayViewer({ replay }: ReplayViewerProps) {
  const total = replay.moves.length;

  // Movimientos aplicados (0..total). Arranca en el desenlace: desde ahí
  // lo natural es rebobinar hacia atrás para entender qué pasó.
  const [count, setCount] = useState(total);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setCount(total);
    setPlaying(false);
  }, [replay, total]);

  // Reproducción automática: cada paso espera lo que tardó el jugador real.
  useEffect(() => {
    if (!playing) return;
    if (count >= total) {
      setPlaying(false);
      return;
    }
    const prevMs = count > 0 ? replay.moves[count - 1].ms : 0;
    const pace = replay.moves[count].ms - prevMs;
    const id = setTimeout(
      () => setCount((c) => c + 1),
      Math.min(Math.max(pace, MIN_STEP_MS), MAX_STEP_MS),
    );
    return () => clearTimeout(id);
  }, [playing, count, total, replay]);

  const board = useMemo(() => boardAtMove(replay, count), [replay, count]);

  const lastMove = count > 0 ? replay.moves[count - 1] : null;
  const isFatal = replay.outcome === "lost" && count === total;

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    // Reproducir desde el final vuelve a empezar.
    if (count >= total) setCount(0);
    setPlaying(true);
  };

  const stepTo = (next: number) => {
    setPlaying(false);
    setCount(Math.min(Math.max(next, 0), total));
  };

  const cols = replay.cols;
  // Igual que el tablero real: por encima de 10 columnas, scroll con
  // casillas de tamaño fijo; si no, rejilla fluida.
  const scrollable = cols > 10;

  const cells = board.flat().map((cell) => {
    const isLast =
      lastMove !== null &&
      cell.row === lastMove.row &&
      cell.col === lastMove.col;
    return (
      <ReplayCell
        key={`${cell.row}-${cell.col}`}
        cell={cell}
        highlight={isLast ? (isFatal ? "fatal" : "last") : undefined}
      />
    );
  });

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="max-h-[35vh] w-full overflow-auto overscroll-contain rounded-2xl bg-slate-950/60 ring-1 ring-white/5">
        <div
          className={scrollable ? "grid w-max gap-0.5 p-1.5" : "grid gap-0.5 p-1.5"}
          style={{
            gridTemplateColumns: scrollable
              ? `repeat(${cols}, 1.5rem)`
              : `repeat(${cols}, minmax(0, 1fr))`,
          }}
        >
          {cells}
        </div>
      </div>

      <p className="text-xs tabular-nums text-slate-500">
        {lastMove === null
          ? "Inicio de la partida"
          : `Jugada ${count}/${total} · ${KIND_LABELS[lastMove.kind]} en fila ${
              lastMove.row + 1
            }, columna ${lastMove.col + 1}${isFatal ? " — explotó" : ""}`}
      </p>

      <div className="flex items-center gap-2">
        <ControlButton label="Ir al inicio" onClick={() => stepTo(0)} disabled={count === 0}>
          ⏮
        </ControlButton>
        <ControlButton label="Jugada anterior" onClick={() => stepTo(count - 1)} disabled={count === 0}>
          ◀
        </ControlButton>
        <button
          type="button"
          aria-label={playing ? "Pausar" : "Reproducir"}
          onClick={togglePlay}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-base text-slate-900 transition-all duration-200 hover:bg-white active:scale-90"
        >
          {playing ? "⏸" : "▶"}
        </button>
        <ControlButton
          label="Jugada siguiente"
          onClick={() => stepTo(count + 1)}
          disabled={count === total}
        >
          ▶
        </ControlButton>
        <ControlButton label="Ir al final" onClick={() => stepTo(total)} disabled={count === total}>
          ⏭
        </ControlButton>
      </div>
    </div>
  );
}
