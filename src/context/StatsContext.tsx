import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { LEVELS } from "../game/levels";
import {
  EMPTY_STATS,
  loadStats,
  rankOf,
  saveStats,
  type Rank,
  type Stats,
} from "../game/stats";

interface StatsApi {
  /** Estadísticas históricas (persistidas en el dispositivo). */
  stats: Stats;
  /** Diferencia acumulada desde que se abrió la app en esta sesión. */
  session: Stats;
  rank: Rank;
  /** Clic de revelado seguro, con su tiempo de decisión. */
  registerReveal: (decisionMs: number) => void;
  /** Clic fatal: cuenta como derrota y como clic erróneo. */
  registerExplosion: (decisionMs: number) => void;
  /** Victoria: actualiza récord del nivel y desbloquea el siguiente. */
  registerWin: (levelId: string, seconds: number) => void;
  registerHint: () => void;
  /** Cada ejercicio puntúa una sola vez, aunque se repita tras recargar. */
  registerPuzzle: (puzzleId: string, correct: boolean) => void;
  setFreeMode: (freeMode: boolean) => void;
  resetStats: () => void;
}

const StatsContext = createContext<StatsApi | null>(null);

/** Las decisiones muy largas (té, llamada…) se acotan para no sesgar la media. */
const MAX_DECISION_MS = 30_000;

export function StatsProvider({ children }: { children: ReactNode }) {
  const [stats, setStats] = useState<Stats>(loadStats);

  // Foto de las estadísticas al abrir la app: la sesión es la diferencia.
  const baseline = useRef<Stats>(stats);

  useEffect(() => {
    saveStats(stats);
  }, [stats]);

  const registerReveal = useCallback((decisionMs: number) => {
    setStats((s) => ({
      ...s,
      safeClicks: s.safeClicks + 1,
      totalDecisionMs: s.totalDecisionMs + Math.min(decisionMs, MAX_DECISION_MS),
    }));
  }, []);

  const registerExplosion = useCallback((decisionMs: number) => {
    setStats((s) => ({
      ...s,
      explosions: s.explosions + 1,
      totalDecisionMs: s.totalDecisionMs + Math.min(decisionMs, MAX_DECISION_MS),
    }));
  }, []);

  const registerWin = useCallback((levelId: string, seconds: number) => {
    setStats((s) => {
      const best = s.bestTimes[levelId];
      const level = LEVELS.find((l) => l.id === levelId);
      // Ganar el nivel más alto desbloqueado abre el siguiente.
      const maxUnlocked =
        level && level.ordinal === s.maxUnlocked
          ? Math.min(s.maxUnlocked + 1, LEVELS.length)
          : s.maxUnlocked;
      return {
        ...s,
        wins: s.wins + 1,
        maxUnlocked,
        bestTimes: {
          ...s.bestTimes,
          [levelId]: best === undefined ? seconds : Math.min(best, seconds),
        },
      };
    });
  }, []);

  const registerHint = useCallback(() => {
    setStats((s) => ({ ...s, hintsUsed: s.hintsUsed + 1 }));
  }, []);

  const registerPuzzle = useCallback((puzzleId: string, correct: boolean) => {
    setStats((s) => {
      const firstSolve = correct && !s.solvedPuzzles.includes(puzzleId);
      return {
        ...s,
        puzzleAttempts: s.puzzleAttempts + 1,
        puzzlesSolved: firstSolve ? s.puzzlesSolved + 1 : s.puzzlesSolved,
        solvedPuzzles: firstSolve
          ? [...s.solvedPuzzles, puzzleId]
          : s.solvedPuzzles,
      };
    });
  }, []);

  const setFreeMode = useCallback((freeMode: boolean) => {
    setStats((s) => ({ ...s, freeMode }));
  }, []);

  const resetStats = useCallback(() => {
    setStats({ ...EMPTY_STATS });
    baseline.current = { ...EMPTY_STATS };
  }, []);

  const session = useMemo<Stats>(() => {
    const b = baseline.current;
    return {
      ...stats,
      wins: stats.wins - b.wins,
      explosions: stats.explosions - b.explosions,
      safeClicks: stats.safeClicks - b.safeClicks,
      totalDecisionMs: stats.totalDecisionMs - b.totalDecisionMs,
      hintsUsed: stats.hintsUsed - b.hintsUsed,
      puzzlesSolved: stats.puzzlesSolved - b.puzzlesSolved,
      puzzleAttempts: stats.puzzleAttempts - b.puzzleAttempts,
    };
  }, [stats]);

  const value = useMemo<StatsApi>(
    () => ({
      stats,
      session,
      rank: rankOf(stats),
      registerReveal,
      registerExplosion,
      registerWin,
      registerHint,
      registerPuzzle,
      setFreeMode,
      resetStats,
    }),
    [
      stats,
      session,
      registerReveal,
      registerExplosion,
      registerWin,
      registerHint,
      registerPuzzle,
      setFreeMode,
      resetStats,
    ],
  );

  return <StatsContext.Provider value={value}>{children}</StatsContext.Provider>;
}

export function useStats(): StatsApi {
  const ctx = useContext(StatsContext);
  if (!ctx) {
    throw new Error("useStats debe usarse dentro de <StatsProvider>");
  }
  return ctx;
}
