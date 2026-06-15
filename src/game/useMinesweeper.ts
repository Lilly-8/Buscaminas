import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "../context/SettingsContext";
import { useStats } from "../context/StatsContext";
import {
  chordTargets,
  countFlags,
  createEmptyBoard,
  flagAllMines,
  isWin,
  placeMines,
  revealAllMines,
  revealCell,
  toggleFlag,
} from "./engine";
import { placeMinesGuessFree } from "./generator";
import { hapticExplosion, hapticFlag, hapticTick, hapticWin } from "./haptics";
import type { Level } from "./levels";
import {
  saveBestReplay,
  saveLastReplay,
  type Move,
  type MoveKind,
  type Replay,
} from "./replay";
import { clearSavedGame, saveGame, type SavedGame } from "./saveGame";
import { analyzeDefeat, findHint, type Hint, type PostMortem } from "./tutor";
import type { Board, GameStatus } from "./types";

export interface MinesweeperApi {
  board: Board;
  status: GameStatus;
  /** Minas restantes según las banderas colocadas (puede ser negativo). */
  minesLeft: number;
  seconds: number;
  /** Retraso de animación (ms) por casilla recién revelada ("fila-col"). */
  wave: Record<string, number>;
  /** Pista activa, hasta que el jugador vuelva a mover. */
  hint: Hint | null;
  /** Análisis del clic fatal; solo existe tras una derrota. */
  postMortem: PostMortem | null;
  /** Grabación de la partida recién terminada, para repasarla. */
  replay: Replay | null;
  reveal: (row: number, col: number) => void;
  flag: (row: number, col: number) => void;
  /** Acorde: revela las vecinas restantes de un número ya satisfecho. */
  chord: (row: number, col: number) => void;
  requestHint: () => void;
  reset: () => void;
}

/** Retraso máximo de la secuencia de minas al explotar. */
const EXPLOSION_MAX_DELAY_MS = 700;

export function useMinesweeper(
  level: Level,
  /** En pausa (menú abierto) el cronómetro no corre. */
  paused: boolean,
  /** Partida guardada a restaurar; solo se lee en el primer montaje. */
  restore: SavedGame | null = null,
): MinesweeperApi {
  const config = level.board;

  const [board, setBoard] = useState<Board>(
    () => restore?.board ?? createEmptyBoard(config),
  );
  const [status, setStatus] = useState<GameStatus>(restore ? "playing" : "idle");
  const [seconds, setSeconds] = useState(restore?.seconds ?? 0);
  const [wave, setWave] = useState<Record<string, number>>({});
  const [hint, setHint] = useState<Hint | null>(null);
  const [postMortem, setPostMortem] = useState<PostMortem | null>(null);
  const [lastReplay, setLastReplay] = useState<Replay | null>(null);

  const { stats, registerReveal, registerExplosion, registerWin, registerHint } =
    useStats();
  const { settings } = useSettings();

  // Mejores tiempos y ajustes actuales, en refs para no invalidar los
  // callbacks de juego en cada render.
  const bestTimesRef = useRef(stats.bestTimes);
  bestTimesRef.current = stats.bestTimes;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Marca temporal del último punto de decisión (reinicio, revelado o bandera).
  const lastDecisionAt = useRef(Date.now());

  // Cronómetro por timestamps: inmune al throttling de fondo de Android.
  // `elapsedBase` acumula los tramos ya corridos; el efecto mide el actual.
  const elapsedBase = useRef((restore?.seconds ?? 0) * 1000);
  const segmentStart = useRef<number | null>(null);
  const secondsRef = useRef(seconds);
  secondsRef.current = seconds;

  useEffect(() => {
    if (status !== "playing" || paused) return;
    const startedAt = Date.now();
    segmentStart.current = startedAt;
    const id = setInterval(() => {
      setSeconds(
        Math.floor((elapsedBase.current + Date.now() - startedAt) / 1000),
      );
    }, 500);
    return () => {
      elapsedBase.current += Date.now() - startedAt;
      segmentStart.current = null;
      clearInterval(id);
    };
  }, [status, paused]);

  /** Milisegundos de partida transcurridos, sin contar pausas. */
  const elapsedMs = useCallback(
    () =>
      elapsedBase.current +
      (segmentStart.current !== null ? Date.now() - segmentStart.current : 0),
    [],
  );

  // Historial de jugadas de la partida en curso, para el replay.
  const movesRef = useRef<Move[]>(restore?.moves ?? []);
  const recordMove = useCallback(
    (kind: MoveKind, row: number, col: number) => {
      movesRef.current = [...movesRef.current, { kind, row, col, ms: elapsedMs() }];
    },
    [elapsedMs],
  );

  /** Al terminar la partida, archiva el replay (y el de mejor marca si procede). */
  const finishReplay = useCallback(
    (finalBoard: Board, outcome: "won" | "lost") => {
      const replay: Replay = {
        levelId: level.id,
        rows: config.rows,
        cols: config.cols,
        mines: finalBoard
          .flat()
          .filter((c) => c.isMine)
          .map((c) => ({ row: c.row, col: c.col })),
        moves: movesRef.current,
        outcome,
        seconds: secondsRef.current,
        recordedAt: Date.now(),
      };
      saveLastReplay(replay);
      setLastReplay(replay);
      if (outcome === "won") {
        const best = bestTimesRef.current[level.id];
        if (best === undefined || replay.seconds < best) saveBestReplay(replay);
      }
    },
    [level.id, config],
  );

  // La onda de revelado es transitoria: se limpia sola tras animarse para
  // no retrasar transiciones futuras (hover, resaltados…).
  const waveTimer = useRef<number | null>(null);
  const applyWave = useCallback((w: Record<string, number>) => {
    setWave(w);
    if (waveTimer.current !== null) clearTimeout(waveTimer.current);
    const max = Object.values(w).reduce((a, b) => Math.max(a, b), 0);
    waveTimer.current = window.setTimeout(() => setWave({}), max + 400);
  }, []);

  const reset = useCallback(() => {
    setBoard(createEmptyBoard(config));
    setStatus("idle");
    setSeconds(0);
    elapsedBase.current = 0;
    setWave({});
    setHint(null);
    setPostMortem(null);
    setLastReplay(null);
    clearSavedGame();
    movesRef.current = [];
    lastDecisionAt.current = Date.now();
  }, [config]);

  // Cambiar de nivel reinicia; el primer montaje no, para no pisar la
  // partida restaurada.
  const isFirstMount = useRef(true);
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    reset();
  }, [reset]);

  // Persistencia: la partida en curso sobrevive a que Android mate la app.
  useEffect(() => {
    if (status === "playing") {
      saveGame({ levelId: level.id, board, seconds, moves: movesRef.current });
    } else if (status === "won" || status === "lost") {
      clearSavedGame();
    }
  }, [status, board, seconds, level.id]);

  /** Derrota: minas reveladas en secuencia desde la pulsada hacia fuera. */
  const explode = useCallback(
    (working: Board, row: number, col: number, decisionMs: number) => {
      setPostMortem(analyzeDefeat(working, row, col, config));

      const exploded = revealAllMines(working);
      const explosionWave: Record<string, number> = {};
      for (const cell of exploded.flat()) {
        if (!cell.isMine) continue;
        const distance = Math.max(
          Math.abs(cell.row - row),
          Math.abs(cell.col - col),
        );
        explosionWave[`${cell.row}-${cell.col}`] = Math.min(
          distance * 70,
          EXPLOSION_MAX_DELAY_MS,
        );
      }
      applyWave(explosionWave);
      setBoard(exploded);
      setStatus("lost");
      registerExplosion(decisionMs);
      finishReplay(working, "lost");
      hapticExplosion();
    },
    [config, applyWave, registerExplosion, finishReplay],
  );

  /** Cierra un movimiento seguro: detecta la victoria o sigue jugando. */
  const finishMove = useCallback(
    (next: Board) => {
      if (isWin(next)) {
        setBoard(flagAllMines(next));
        setStatus("won");
        registerWin(level.id, secondsRef.current);
        finishReplay(next, "won");
        hapticWin();
      } else {
        setBoard(next);
        setStatus("playing");
      }
    },
    [level.id, registerWin, finishReplay],
  );

  const reveal = useCallback(
    (row: number, col: number) => {
      if (status === "won" || status === "lost") return;
      const cell = board[row][col];
      if (cell.isRevealed || cell.isFlagged) return;

      const decisionMs = Date.now() - lastDecisionAt.current;
      lastDecisionAt.current = Date.now();
      setHint(null);
      recordMove("reveal", row, col);

      // Las minas se colocan en el primer clic para que nunca sea fatal.
      // En modo sin adivinanzas se baraja hasta dar con un tablero lógico.
      const working =
        status === "idle"
          ? settingsRef.current.guessFree
            ? placeMinesGuessFree(board, config, row, col)
            : placeMines(board, config, row, col)
          : board;

      if (working[row][col].isMine) {
        explode(working, row, col, decisionMs);
        return;
      }

      registerReveal(decisionMs);
      hapticTick();
      const result = revealCell(working, row, col);
      applyWave(settingsRef.current.revealWave ? result.wave : {});
      finishMove(result.board);
    },
    [board, status, config, registerReveal, explode, finishMove, applyWave, recordMove],
  );

  const chord = useCallback(
    (row: number, col: number) => {
      if (status !== "playing") return;
      const targets = chordTargets(board, row, col);
      if (targets.length === 0) return;

      const decisionMs = Date.now() - lastDecisionAt.current;
      lastDecisionAt.current = Date.now();
      setHint(null);
      recordMove("chord", row, col);

      // Una bandera mal puesta convierte el acorde en explosión.
      const mine = targets.find((t) => board[t.row][t.col].isMine);
      if (mine) {
        explode(board, mine.row, mine.col, decisionMs);
        return;
      }

      registerReveal(decisionMs);
      hapticTick();
      let working = board;
      const merged: Record<string, number> = {};
      for (const t of targets) {
        const result = revealCell(working, t.row, t.col);
        working = result.board;
        for (const [key, delay] of Object.entries(result.wave)) {
          merged[key] = Math.max(merged[key] ?? 0, delay);
        }
      }
      applyWave(settingsRef.current.revealWave ? merged : {});
      finishMove(working);
    },
    [board, status, registerReveal, explode, finishMove, applyWave, recordMove],
  );

  const flag = useCallback(
    (row: number, col: number) => {
      if (status === "won" || status === "lost") return;
      if (board[row][col].isRevealed) return;
      lastDecisionAt.current = Date.now();
      setHint(null);
      recordMove("flag", row, col);
      hapticFlag();
      setBoard((prev) => toggleFlag(prev, row, col));
    },
    [status, board, recordMove],
  );

  const requestHint = useCallback(() => {
    if (status === "won" || status === "lost") return;
    registerHint();
    setHint(findHint(board));
  }, [board, status, registerHint]);

  return {
    board,
    status,
    minesLeft: config.mines - countFlags(board),
    seconds,
    wave,
    hint,
    postMortem,
    replay: lastReplay,
    reveal,
    flag,
    chord,
    requestHint,
    reset,
  };
}
