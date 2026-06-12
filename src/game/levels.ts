import type { BoardConfig } from "./types";

export type Difficulty = "Fácil" | "Medio" | "Complejo" | "Maestro" | "Libre";

export interface Level {
  id: string;
  ordinal: number;
  name: string;
  difficulty: Difficulty;
  tagline: string;
  board: BoardConfig;
  /** Resaltado de adyacencias y micro-textos al inspeccionar números. */
  tutorEnabled: boolean;
  /** Botón flotante de pista disponible. */
  hintsEnabled: boolean;
}

/**
 * Pensados para pantalla vertical: hasta 10 columnas las casillas se ajustan
 * al ancho del teléfono; por encima, el tablero pasa a scroll táctil con
 * casillas de tamaño fijo cómodo para el dedo.
 */
export const LEVELS: Level[] = [
  {
    id: "initiation",
    ordinal: 1,
    name: "Iniciación",
    difficulty: "Fácil",
    tagline:
      "Tablero pequeño y lógica 100 % directa. El tutor está siempre encendido: toca cualquier número revelado.",
    board: { rows: 6, cols: 6, mines: 5 },
    tutorEnabled: true,
    hintsEnabled: true,
  },
  {
    id: "patterns",
    ordinal: 2,
    name: "Patrones",
    difficulty: "Medio",
    tagline:
      "Aparecen los clásicos: el 1-2-1, las esquinas cerradas… Apóyate en el tutor para reconocerlos.",
    board: { rows: 8, cols: 8, mines: 10 },
    tutorEnabled: true,
    hintsEnabled: true,
  },
  {
    id: "complex",
    ordinal: 3,
    name: "Situaciones",
    difficulty: "Complejo",
    tagline:
      "Deducción cruzada: varios números opinan sobre las mismas casillas. El tutor descansa; la bombilla sigue ahí.",
    board: { rows: 12, cols: 9, mines: 18 },
    tutorEnabled: false,
    hintsEnabled: true,
  },
  {
    id: "master",
    ordinal: 4,
    name: "Maestro",
    difficulty: "Maestro",
    tagline:
      "Tablero grande con scroll táctil, sin pistas y sin resaltados. Pura autonomía.",
    board: { rows: 18, cols: 14, mines: 45 },
    tutorEnabled: false,
    hintsEnabled: false,
  },
];

// ---------------------------------------------------------------------------
// Nivel personalizado: "A tu medida"
// ---------------------------------------------------------------------------

export type DensityId = "relaxed" | "classic" | "tense";

export interface Density {
  id: DensityId;
  label: string;
  /** Proporción de minas sobre el total de casillas. */
  ratio: number;
}

/** Densidades con nombre: el usuario elige sensación, la app calcula minas. */
export const DENSITIES: Density[] = [
  { id: "relaxed", label: "Relajado", ratio: 0.12 },
  { id: "classic", label: "Clásico", ratio: 0.16 },
  { id: "tense", label: "Tenso", ratio: 0.2 },
];

/** Límites pensados para el dedo: >10 columnas activa el scroll táctil. */
export const CUSTOM_LIMITS = {
  minRows: 5,
  maxRows: 24,
  minCols: 5,
  maxCols: 14,
} as const;

export interface CustomConfig {
  rows: number;
  cols: number;
  density: DensityId;
}

export const DEFAULT_CUSTOM: CustomConfig = {
  rows: 10,
  cols: 8,
  density: "classic",
};

export function customMines(
  rows: number,
  cols: number,
  density: DensityId,
): number {
  const ratio = DENSITIES.find((d) => d.id === density)?.ratio ?? 0.16;
  // El primer toque despeja hasta 9 casillas: el tablero nunca va tan lleno.
  return Math.max(1, Math.min(Math.round(rows * cols * ratio), rows * cols - 9));
}

export function makeCustomLevel(config: CustomConfig): Level {
  const { rows, cols } = config;
  const mines = customMines(rows, cols, config.density);
  return {
    // El id codifica la configuración: cada tablero guarda su propio récord
    // y nunca compite con los tiempos de los niveles oficiales.
    id: `custom-${rows}x${cols}-${mines}`,
    ordinal: LEVELS.length + 1,
    name: "A tu medida",
    difficulty: "Libre",
    tagline: "Tu tablero, tus reglas. Sin tutor, con bombilla.",
    board: { rows, cols, mines },
    tutorEnabled: false,
    hintsEnabled: true,
  };
}

export function isCustomLevelId(id: string): boolean {
  return id.startsWith("custom-");
}

/** Reconstruye un nivel custom desde una partida guardada (id + tablero). */
export function customLevelFromSaved(
  levelId: string,
  board: BoardConfig,
): Level {
  return { ...makeCustomLevel(DEFAULT_CUSTOM), id: levelId, board };
}

const CUSTOM_KEY = "minesweeper-academy-custom";

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** Última configuración usada: el tablero favorito te espera. */
export function loadCustomConfig(): CustomConfig {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY);
    if (!raw) return { ...DEFAULT_CUSTOM };
    const parsed = { ...DEFAULT_CUSTOM, ...(JSON.parse(raw) as Partial<CustomConfig>) };
    return {
      rows: clamp(parsed.rows, CUSTOM_LIMITS.minRows, CUSTOM_LIMITS.maxRows),
      cols: clamp(parsed.cols, CUSTOM_LIMITS.minCols, CUSTOM_LIMITS.maxCols),
      density: DENSITIES.some((d) => d.id === parsed.density)
        ? parsed.density
        : "classic",
    };
  } catch {
    return { ...DEFAULT_CUSTOM };
  }
}

export function saveCustomConfig(config: CustomConfig): void {
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(config));
  } catch {
    // Sin almacenamiento: la configuración vive solo en sesión.
  }
}
