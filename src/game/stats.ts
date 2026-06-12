export interface Stats {
  wins: number;
  /** Cada explosión es también una derrota. */
  explosions: number;
  safeClicks: number;
  /** Suma de tiempos de decisión (ms) de todos los clics de revelado. */
  totalDecisionMs: number;
  hintsUsed: number;
  puzzlesSolved: number;
  puzzleAttempts: number;
  /** IDs de ejercicios ya resueltos: cada uno puntúa una sola vez. */
  solvedPuzzles: string[];
  /** Mejor tiempo (segundos) por nivel, indexado por id de nivel. */
  bestTimes: Record<string, number>;
  /** Ordinal del nivel más alto desbloqueado (1..4). */
  maxUnlocked: number;
  /** Modo libre: ignora los candados de progresión. */
  freeMode: boolean;
}

export const EMPTY_STATS: Stats = {
  wins: 0,
  explosions: 0,
  safeClicks: 0,
  totalDecisionMs: 0,
  hintsUsed: 0,
  puzzlesSolved: 0,
  puzzleAttempts: 0,
  solvedPuzzles: [],
  bestTimes: {},
  maxUnlocked: 1,
  freeMode: false,
};

const STORAGE_KEY = "minesweeper-academy-stats";

export function loadStats(): Stats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY_STATS };
    return { ...EMPTY_STATS, ...(JSON.parse(raw) as Partial<Stats>) };
  } catch {
    return { ...EMPTY_STATS };
  }
}

export function saveStats(stats: Stats): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Sin almacenamiento disponible: las estadísticas viven solo en sesión.
  }
}

/** Proporción de clics seguros sobre el total de revelados, o null sin datos. */
export function precisionOf(stats: Stats): number | null {
  const clicks = stats.safeClicks + stats.explosions;
  return clicks > 0 ? stats.safeClicks / clicks : null;
}

/** Tiempo medio de decisión por clic en ms, o null sin datos. */
export function avgDecisionMs(stats: Stats): number | null {
  const clicks = stats.safeClicks + stats.explosions;
  return clicks > 0 ? stats.totalDecisionMs / clicks : null;
}

/** Puntos de academia: cada ejercicio resuelto suma 25; cada victoria, 50. */
export function academyPoints(stats: Stats): number {
  return stats.puzzlesSolved * 25 + stats.wins * 50;
}

export type Rank = "Recluta" | "Analista" | "Oro" | "Gran Maestro";

export const RANK_DESCRIPTIONS: Record<Rank, string> = {
  Recluta: "Todo el mundo empieza pisando alguna mina.",
  Analista: "Ya distingues una deducción de una corazonada.",
  Oro: "Tu precisión empieza a ser incómoda para las minas.",
  "Gran Maestro": "Juegas como quien lee el tablero en voz alta.",
};

/**
 * Nivel estimado de lógica: combina precisión, volumen de juego y "mérito"
 * (victorias + ejercicios de entrenamiento resueltos).
 */
export function rankOf(stats: Stats): Rank {
  const clicks = stats.safeClicks + stats.explosions;
  const precision = clicks > 0 ? stats.safeClicks / clicks : 0;
  const merit = stats.wins + stats.puzzlesSolved / 3;

  if (clicks >= 60 && precision >= 0.97 && merit >= 6) return "Gran Maestro";
  if (clicks >= 30 && precision >= 0.9 && merit >= 3) return "Oro";
  if (clicks >= 12 && precision >= 0.75 && merit >= 1) return "Analista";
  return "Recluta";
}

export function nextRankHint(stats: Stats): string | null {
  switch (rankOf(stats)) {
    case "Recluta":
      return "Para Analista: 75 % de precisión con 12+ clics y una victoria (los ejercicios también suman).";
    case "Analista":
      return "Para Oro: 90 % de precisión con 30+ clics y 3 victorias.";
    case "Oro":
      return "Para Gran Maestro: 97 % de precisión con 60+ clics y 6 victorias.";
    case "Gran Maestro":
      return null;
  }
}
