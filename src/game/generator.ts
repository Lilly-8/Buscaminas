import { placeMines } from "./engine";
import { isSolvableWithoutGuessing } from "./tutor";
import type { Board, BoardConfig } from "./types";

/**
 * Intentos máximos de barajado antes de rendirse: acota el coste del
 * primer clic en tableros densos, donde los sorteos resolubles escasean.
 */
const MAX_ATTEMPTS = 120;

/**
 * Coloca las minas garantizando (salvo agotar los intentos) un tablero
 * resoluble al 100 % por lógica desde el primer clic, sin adivinanzas.
 * Baraja disposiciones y se queda con la primera que el solucionador
 * del tutor consigue limpiar; si ninguna lo logra, devuelve la última
 * como tablero clásico.
 */
export function placeMinesGuessFree(
  board: Board,
  config: BoardConfig,
  safeRow: number,
  safeCol: number,
): Board {
  let candidate = placeMines(board, config, safeRow, safeCol);
  for (
    let attempt = 1;
    attempt < MAX_ATTEMPTS &&
    !isSolvableWithoutGuessing(candidate, safeRow, safeCol);
    attempt++
  ) {
    candidate = placeMines(board, config, safeRow, safeCol);
  }
  return candidate;
}
