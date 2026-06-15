/**
 * Vibraciones diferenciadas por evento, para que el juego "se sienta"
 * sin mirar. navigator.vibrate funciona en el WebView de Android;
 * en iOS no existe y el try/catch lo hace inofensivo.
 */

// Interruptor global, sincronizado con el ajuste "Vibración".
let enabled = true;

export function setHapticsEnabled(value: boolean): void {
  enabled = value;
}

function vibrate(pattern: number | number[]): void {
  if (!enabled) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Sin soporte de vibración: silencio.
  }
}

/** Tick casi imperceptible al revelar una casilla. */
export const hapticTick = () => vibrate(8);

/** Pulso doble al poner o quitar bandera: distinguible del tick a ciegas. */
export const hapticFlag = () => vibrate([30, 40, 30]);

/** Golpe doble y contundente al pisar una mina. */
export const hapticExplosion = () => vibrate([90, 60, 180]);

/** Patrón ascendente y alegre al limpiar el tablero. */
export const hapticWin = () => vibrate([25, 40, 25, 40, 90]);
