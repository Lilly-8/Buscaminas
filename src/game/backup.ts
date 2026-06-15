/**
 * Respaldo y restauración del progreso. Todo el estado de la app vive en
 * localStorage bajo el prefijo `minesweeper-academy-` (ajustes, estadísticas,
 * tema, partida en curso y replays). Como es una app personal sin nube, este
 * módulo empaqueta esas claves en un JSON portable que el jugador puede
 * guardar a mano y volver a importar si reinstala o cambia de teléfono.
 */

const PREFIX = "minesweeper-academy-";

export interface Backup {
  app: "minesweeper-academy";
  version: 1;
  exportedAt: string;
  data: Record<string, string>;
}

/** Recoge todas las claves de la app presentes en localStorage. */
export function buildBackup(): Backup {
  const data: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(PREFIX)) {
      const value = localStorage.getItem(key);
      if (value !== null) data[key] = value;
    }
  }
  return {
    app: "minesweeper-academy",
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function serializeBackup(): string {
  return JSON.stringify(buildBackup(), null, 2);
}

export interface ImportResult {
  ok: boolean;
  /** Mensaje legible cuando `ok` es false. */
  error?: string;
  /** Número de claves restauradas cuando `ok` es true. */
  keys?: number;
}

/** Comprueba que el objeto tiene la forma de un respaldo de esta app. */
function isBackup(value: unknown): value is Backup {
  if (!value || typeof value !== "object") return false;
  const b = value as Record<string, unknown>;
  return b.app === "minesweeper-academy" && typeof b.data === "object" && b.data !== null;
}

/**
 * Restaura un respaldo: borra el estado actual de la app y escribe el del
 * archivo. No recarga la página; eso queda a cargo de quien llama, para que
 * los contextos de React vuelvan a leer de localStorage.
 */
export function applyBackup(raw: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "El archivo no es un JSON válido." };
  }
  if (!isBackup(parsed)) {
    return { ok: false, error: "No parece un respaldo de Minesweeper Academy." };
  }

  // Borra las claves actuales de la app para no mezclar dos estados.
  const stale: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(PREFIX)) stale.push(key);
  }
  stale.forEach((key) => localStorage.removeItem(key));

  let keys = 0;
  for (const [key, value] of Object.entries(parsed.data)) {
    if (key.startsWith(PREFIX) && typeof value === "string") {
      localStorage.setItem(key, value);
      keys++;
    }
  }
  return { ok: true, keys };
}

/** Nombre de archivo del respaldo, con la fecha del día. */
export function backupFilename(): string {
  return `minesweeper-academy-${new Date().toISOString().slice(0, 10)}.json`;
}

/**
 * Ofrece el respaldo como descarga de archivo. En navegadores y en el WebView
 * de Android moderno dispara el gestor de descargas; si el entorno lo bloquea,
 * la copia al portapapeles sigue disponible como alternativa.
 */
export function downloadBackup(): void {
  const blob = new Blob([serializeBackup()], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = backupFilename();
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Copia el respaldo al portapapeles, con respaldo para WebViews antiguos. */
export async function copyBackup(): Promise<boolean> {
  const text = serializeBackup();
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
