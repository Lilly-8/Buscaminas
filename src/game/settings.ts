export interface Settings {
  /** Genera tableros resolubles al 100 % por lógica, sin adivinanzas. */
  guessFree: boolean;
  /** Animación de ola al revelar en cascada. */
  revealWave: boolean;
  /** Vibración del dispositivo (revelar, bandera, victoria, explosión). */
  haptics: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  guessFree: false,
  revealWave: true,
  haptics: true,
};

const STORAGE_KEY = "minesweeper-academy-settings";

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Sin almacenamiento: los ajustes viven solo en sesión.
  }
}
