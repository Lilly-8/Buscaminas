import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStats } from "../context/StatsContext";
import { chordTargets, neighborsOf } from "../game/engine";
import {
  customLevelFromSaved,
  isCustomLevelId,
  LEVELS,
  type Level,
} from "../game/levels";
import { loadSavedGame, type SavedGame } from "../game/saveGame";
import type { Pos } from "../game/tutor";
import { useMinesweeper } from "../game/useMinesweeper";
import { useWakeLock } from "../game/useWakeLock";
import { Board } from "./Board";
import type { CellHighlight } from "./Cell";
import { HintFab } from "./HintFab";
import { LevelMenu } from "./LevelMenu";
import { ModeToggle } from "./ModeToggle";
import { PostMortemSheet } from "./PostMortemSheet";
import { TutorBanner, type TutorFocusInfo } from "./TutorBanner";
import { VictorySheet } from "./VictorySheet";

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function StatPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 rounded-full bg-slate-800/80 px-4 py-1.5 ring-1 ring-white/5">
      <span className="text-xs uppercase tracking-widest text-slate-500">
        {label}
      </span>
      <span className="font-mono text-sm tabular-nums text-slate-200">
        {value}
      </span>
    </div>
  );
}

function idleTextFor(level: Level): string {
  if (level.tutorEnabled) {
    return "Toca cualquier número revelado para entender qué vigila, o pulsa la bombilla si te quedas sin ideas.";
  }
  if (level.hintsEnabled) {
    return "El tutor descansa en este nivel: cruza la información de varios números antes de decidir. La bombilla sigue disponible si te atascas.";
  }
  return "Modo Maestro: sin pistas ni resaltados. Solo quedan tu lógica y el tablero. Si caes, el post-mortem seguirá esperándote.";
}

const key = (pos: Pos) => `${pos.row}-${pos.col}`;

/** Nivel inicial: el de la partida guardada (fijo o custom) o el primero. */
function levelForSavedGame(saved: SavedGame | null): Level {
  if (!saved) return LEVELS[0];
  const fixed = LEVELS.find((l) => l.id === saved.levelId);
  if (fixed) return fixed;
  if (isCustomLevelId(saved.levelId)) {
    // El nivel custom se reconstruye desde el propio tablero guardado.
    return customLevelFromSaved(saved.levelId, {
      rows: saved.board.length,
      cols: saved.board[0]?.length ?? 0,
      mines: saved.board.flat().filter((c) => c.isMine).length,
    });
  }
  return LEVELS[0];
}

export function Minesweeper() {
  const { stats, setFreeMode } = useStats();

  // Partida guardada (si Android mató la app a mitad de tablero).
  // Solo se lee una vez, en el primer montaje.
  const [savedGame] = useState(loadSavedGame);
  const initialLevel = levelForSavedGame(savedGame);

  // Quick Play en dos pantallas: menú de niveles y partida.
  // El estado del juego vive aquí, así que volver al menú no pierde la partida.
  const [screen, setScreen] = useState<"menu" | "game">(
    savedGame && savedGame.levelId === initialLevel.id ? "game" : "menu",
  );
  const [level, setLevel] = useState<Level>(initialLevel);
  const [flagMode, setFlagMode] = useState(false);

  const {
    board,
    status,
    minesLeft,
    seconds,
    wave,
    hint,
    postMortem,
    replay,
    reveal,
    flag,
    chord,
    requestHint,
    reset,
  } = useMinesweeper(
    level,
    screen === "menu",
    savedGame && savedGame.levelId === initialLevel.id ? savedGame : null,
  );

  // Mientras hay partida en curso, la pantalla no se apaga sola.
  useWakeLock(status === "playing");

  const selectLevel = useCallback((l: Level) => {
    setLevel(l);
    setScreen("game");
  }, []);

  // Modo tutorial: número que el jugador está inspeccionando ahora mismo.
  // En táctil no hay "mouse leave", así que tocar el mismo número lo cierra.
  const [focus, setFocus] = useState<Pos | null>(null);
  const inspect = useCallback((row: number, col: number) => {
    setFocus((f) => (f && f.row === row && f.col === col ? null : { row, col }));
  }, []);
  const inspectEnd = useCallback(() => setFocus(null), []);

  // Tap sobre un número revelado: el acorde tiene prioridad; si no procede
  // y el nivel tiene tutor, se inspecciona.
  const numberTap = useCallback(
    (row: number, col: number) => {
      if (status === "playing" && chordTargets(board, row, col).length > 0) {
        chord(row, col);
        return;
      }
      if (level.tutorEnabled) inspect(row, col);
    },
    [board, status, chord, inspect, level.tutorEnabled],
  );

  // Al cambiar de nivel, el foco apuntaría a un tablero que ya no existe.
  useEffect(() => {
    setFocus(null);
    setFlagMode(false);
  }, [level]);

  const gameOver = status === "won" || status === "lost";

  // Al terminar la partida, el modo bandera deja de tener sentido.
  useEffect(() => {
    if (gameOver) setFlagMode(false);
  }, [gameOver]);

  // La hoja post-mortem espera a que termine la secuencia de explosión.
  // Cerrarla a mano deja el tablero congelado y resaltado para examinarlo.
  const [sheetOpen, setSheetOpen] = useState(false);
  useEffect(() => {
    if (status !== "lost") {
      setSheetOpen(false);
      return;
    }
    const id = setTimeout(() => setSheetOpen(true), 1000);
    return () => clearTimeout(id);
  }, [status]);

  // Mejor tiempo ANTES de esta partida, para detectar récords nuevos.
  const prevBest = useRef<number | null>(stats.bestTimes[initialLevel.id] ?? null);
  useEffect(() => {
    if (status === "idle") prevBest.current = stats.bestTimes[level.id] ?? null;
  }, [status, level.id, stats.bestTimes]);

  const [victoryOpen, setVictoryOpen] = useState(false);
  useEffect(() => {
    if (status !== "won") {
      setVictoryOpen(false);
      return;
    }
    const id = setTimeout(() => setVictoryOpen(true), 700);
    return () => clearTimeout(id);
  }, [status]);

  const isRecord =
    status === "won" &&
    (prevBest.current === null || seconds < prevBest.current);

  const next = LEVELS.find((l) => l.ordinal === level.ordinal + 1) ?? null;
  const nextPlayable =
    next && (stats.freeMode || next.ordinal <= stats.maxUnlocked) ? next : null;

  const focusInfo: TutorFocusInfo | null = useMemo(() => {
    if (!focus || gameOver || !level.tutorEnabled) return null;
    const cell = board[focus.row]?.[focus.col];
    if (!cell || !cell.isRevealed || cell.adjacentMines === 0) return null;
    const neighbors = neighborsOf(board, focus.row, focus.col);
    return {
      value: cell.adjacentMines,
      totalNeighbors: neighbors.length,
      flagged: neighbors.filter((n) => n.isFlagged).length,
    };
  }, [board, focus, gameOver, level.tutorEnabled]);

  // Un solo origen de resaltado a la vez: derrota > inspección > pista.
  const highlights: Record<string, CellHighlight> = useMemo(() => {
    const map: Record<string, CellHighlight> = {};

    if (status === "lost" && postMortem) {
      for (const t of postMortem.targets) map[key(t)] = "pm-target";
      if (postMortem.anchor) map[key(postMortem.anchor)] = "pm-anchor";
      map[key(postMortem.clicked)] = "pm-clicked";
      return map;
    }

    if (focusInfo && focus) {
      for (const n of neighborsOf(board, focus.row, focus.col)) {
        map[key(n)] = "tutor-target";
      }
      map[key(focus)] = "tutor-anchor";
      return map;
    }

    if (hint && !gameOver) {
      for (const t of hint.targets) map[key(t)] = "hint-target";
      if (hint.anchor) map[key(hint.anchor)] = "hint-anchor";
    }
    return map;
  }, [status, postMortem, focusInfo, focus, hint, gameOver, board]);

  if (screen === "menu") {
    return (
      <div className="flex w-full flex-col items-center">
        <LevelMenu
          maxUnlocked={stats.maxUnlocked}
          freeMode={stats.freeMode}
          inProgressLevelId={status === "playing" ? level.id : null}
          bestTimes={stats.bestTimes}
          onSelect={selectLevel}
          onToggleFreeMode={setFreeMode}
        />
      </div>
    );
  }

  const fabVisible = level.hintsEnabled && !gameOver;

  return (
    // pb-20 reserva sitio para que el botón flotante no tape los controles.
    <div
      className={`flex w-full animate-slide-up flex-col items-center gap-4 ${fabVisible ? "pb-20" : ""}`}
    >
      <div className="flex w-full max-w-md items-center justify-between gap-2 px-1">
        <button
          type="button"
          onClick={() => setScreen("menu")}
          className="flex items-center gap-1 rounded-full px-4 py-2 text-sm text-slate-400 ring-1 ring-white/10 transition-all duration-200 hover:bg-slate-800/60 hover:text-slate-200 active:scale-95"
        >
          ‹ Niveles
        </button>
        <span className="text-sm font-medium text-slate-300">
          <span className="mr-1.5 font-mono text-slate-500">{level.ordinal}</span>
          {level.name}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <StatPill label="⚑" value={minesLeft.toString()} />
        <StatPill label="Tiempo" value={formatTime(seconds)} />
        {/* Modo fantasma: la mejor marca del nivel siempre a la vista. */}
        {stats.bestTimes[level.id] !== undefined && (
          <StatPill label="Mejor" value={formatTime(stats.bestTimes[level.id])} />
        )}
      </div>

      {/* El temblor se dispara una vez al pasar a "lost". */}
      <div
        className={`flex w-full justify-center ${status === "lost" ? "animate-shake" : ""}`}
      >
        <Board
          board={board}
          status={status}
          flagMode={flagMode}
          tutorEnabled={level.tutorEnabled}
          highlights={highlights}
          wave={wave}
          onReveal={reveal}
          onFlag={flag}
          onNumberTap={numberTap}
          onInspect={inspect}
          onInspectEnd={inspectEnd}
        />
      </div>

      {/* Banner educativo en la zona de pulgares, justo bajo el tablero. */}
      {!gameOver && (
        <TutorBanner
          focusInfo={focusInfo}
          hint={hint}
          idleText={idleTextFor(level)}
        />
      )}

      {!gameOver && <ModeToggle flagMode={flagMode} onChange={setFlagMode} />}

      <div className="flex items-center gap-3">
        {gameOver ? (
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-slate-100 px-6 py-2.5 text-sm font-medium text-slate-900 transition-all duration-200 hover:bg-white hover:shadow-lg hover:shadow-sky-400/10 active:scale-95"
          >
            Nueva partida
          </button>
        ) : (
          <button
            type="button"
            onClick={reset}
            className="rounded-full px-5 py-2.5 text-sm text-slate-500 ring-1 ring-white/10 transition-all duration-200 hover:bg-slate-800/60 hover:text-slate-300 active:scale-95"
          >
            Reiniciar
          </button>
        )}
      </div>

      {/* Los resúmenes siguen accesibles al examinar el tablero. */}
      {status === "lost" && !sheetOpen && postMortem && (
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="animate-slide-up rounded-full bg-rose-300/10 px-5 py-2 text-sm text-rose-300 ring-1 ring-rose-300/20 transition-all duration-200 hover:bg-rose-300/20 active:scale-95"
        >
          Volver al análisis
        </button>
      )}
      {status === "won" && !victoryOpen && (
        <button
          type="button"
          onClick={() => setVictoryOpen(true)}
          className="animate-slide-up rounded-full bg-emerald-300/10 px-5 py-2 text-sm text-emerald-300 ring-1 ring-emerald-300/20 transition-all duration-200 hover:bg-emerald-300/20 active:scale-95"
        >
          Volver al resumen
        </button>
      )}

      {fabVisible && <HintFab onClick={requestHint} />}

      <PostMortemSheet
        postMortem={postMortem}
        replay={replay}
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onReset={reset}
      />

      <VictorySheet
        open={victoryOpen}
        seconds={seconds}
        isRecord={isRecord}
        bestTime={stats.bestTimes[level.id] ?? null}
        previousBest={prevBest.current}
        replay={replay}
        nextLevel={nextPlayable}
        onNextLevel={selectLevel}
        onReplay={reset}
        onClose={() => setVictoryOpen(false)}
      />
    </div>
  );
}
