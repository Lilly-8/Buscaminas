import { useEffect, useState } from "react";
import type { Level } from "../game/levels";
import type { Replay } from "../game/replay";
import { BottomSheet } from "./BottomSheet";
import { ReplayViewer } from "./ReplayViewer";

interface VictorySheetProps {
  open: boolean;
  seconds: number;
  /** Si este tiempo es el nuevo mejor del nivel. */
  isRecord: boolean;
  /** Mejor tiempo del nivel tras esta victoria. */
  bestTime: number | null;
  /** Marca que había antes de esta partida, para recordarla al batirla. */
  previousBest: number | null;
  /** Grabación de la partida ganada, para repasarla jugada a jugada. */
  replay: Replay | null;
  /** Siguiente nivel jugable, si existe y está desbloqueado. */
  nextLevel: Level | null;
  onNextLevel: (level: Level) => void;
  onReplay: () => void;
  /** Cierra la hoja dejando el tablero limpio a la vista. */
  onClose: () => void;
}

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Celebración de la victoria: tiempo, récord y puntos, en hoja inferior. */
export function VictorySheet({
  open,
  seconds,
  isRecord,
  bestTime,
  previousBest,
  replay,
  nextLevel,
  onNextLevel,
  onReplay,
  onClose,
}: VictorySheetProps) {
  // El repaso arranca plegado en cada nueva victoria.
  const [showReplay, setShowReplay] = useState(false);
  useEffect(() => {
    setShowReplay(false);
  }, [replay]);

  return (
    <BottomSheet open={open} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-400/15 text-2xl ring-1 ring-emerald-400/30">
            <span className="animate-cell-reveal text-emerald-300">✦</span>
          </span>
          <h2 className="text-lg font-semibold text-slate-100">
            ¡Tablero limpio!
          </h2>
          {isRecord && (
            <span className="animate-slide-up rounded-full bg-amber-300/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-amber-300 ring-1 ring-amber-300/20">
              Nuevo récord
            </span>
          )}
        </div>

        <div className="flex flex-col items-center gap-1">
          <span className="font-mono text-4xl tabular-nums text-slate-100">
            {formatTime(seconds)}
          </span>
          {/* El récord destronado, en pequeño bajo el nuevo. */}
          {isRecord && previousBest !== null && (
            <span className="text-sm text-slate-400">
              Récord anterior:{" "}
              <span className="font-mono tabular-nums line-through">
                {formatTime(previousBest)}
              </span>
            </span>
          )}
          <span className="text-xs text-slate-500">
            {!isRecord && bestTime !== null
              ? `Tu mejor tiempo sigue siendo ${formatTime(bestTime)} · `
              : isRecord && previousBest === null
                ? "Mejor tiempo del nivel · "
                : ""}
            <span className="text-amber-300">+50 pts de academia</span>
          </span>
        </div>

        {replay && replay.moves.length > 0 && (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => setShowReplay((s) => !s)}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-full text-sm text-slate-400 ring-1 ring-white/10 transition-all duration-200 hover:bg-slate-800/60 hover:text-slate-200 active:scale-[0.98]"
            >
              Repasar la partida
              <span className="text-xs">{showReplay ? "▲" : "▼"}</span>
            </button>
            {showReplay && <ReplayViewer replay={replay} />}
          </div>
        )}

        <div className="mt-1 flex flex-col gap-2">
          {nextLevel && (
            <button
              type="button"
              onClick={() => onNextLevel(nextLevel)}
              className="h-12 w-full rounded-full bg-slate-100 text-sm font-medium text-slate-900 transition-all duration-200 hover:bg-white active:scale-[0.98]"
            >
              Siguiente nivel: {nextLevel.name} ›
            </button>
          )}
          <button
            type="button"
            onClick={onReplay}
            className={`h-12 w-full rounded-full text-sm transition-all duration-200 active:scale-[0.98] ${
              nextLevel
                ? "text-slate-400 ring-1 ring-white/10 hover:bg-slate-800/60 hover:text-slate-200"
                : "bg-slate-100 font-medium text-slate-900 hover:bg-white"
            }`}
          >
            Repetir nivel
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-12 w-full rounded-full text-sm text-slate-500 ring-1 ring-white/10 transition-all duration-200 hover:bg-slate-800/60 hover:text-slate-300 active:scale-[0.98]"
          >
            Contemplar el tablero
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
