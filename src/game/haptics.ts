/**
 * Vibraciones diferenciadas por evento, para que el juego "se sienta"
 * sin mirar. navigator.vibrate funciona en el WebView de Android;
 * en iOS no existe y el try/catch lo hace inofensivo.
 */
function vibrate(pattern: number | number[]): void {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Sin soporte de vibración: silencio.
  }
}

/** Tick casi imperceptible al revelar una casilla. */
export const hapticTick = () => vibrate(8);

/** Pulso claro al poner o quitar una bandera. */
export const hapticFlag = () => vibrate(35);

/** Golpe doble y contundente al pisar una mina. */
export const hapticExplosion = () => vibrate([90, 60, 180]);

/** Patrón ascendente y alegre al limpiar el tablero. */
export const hapticWin = () => vibrate([25, 40, 25, 40, 90]);
