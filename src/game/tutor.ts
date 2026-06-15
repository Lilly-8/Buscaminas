import { neighborsOf } from "./engine";
import type { Board, BoardConfig, CellState, Pos } from "./types";

export type { Pos };

/**
 * Una "restricción" es un número revelado junto al estado de su vecindad:
 * es la unidad mínima de razonamiento del Buscaminas.
 */
interface Constraint {
  cell: CellState;
  hidden: CellState[];
  flags: number;
  /** Minas aún no marcadas alrededor de este número. */
  remaining: number;
}

function constraintsOf(board: Board): Constraint[] {
  const result: Constraint[] = [];
  for (const cell of board.flat()) {
    if (!cell.isRevealed || cell.isMine || cell.adjacentMines === 0) continue;
    const neighbors = neighborsOf(board, cell.row, cell.col);
    const hidden = neighbors.filter((n) => !n.isRevealed && !n.isFlagged);
    if (hidden.length === 0) continue;
    const flags = neighbors.filter((n) => n.isFlagged).length;
    result.push({ cell, hidden, flags, remaining: cell.adjacentMines - flags });
  }
  return result;
}

/** Combinaciones C(n, k): formas de elegir k minas entre n casillas. */
function combinations(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let result = 1;
  for (let i = 0; i < k; i++) {
    result = (result * (n - i)) / (i + 1);
  }
  return Math.round(result);
}

const toPos = (cell: CellState): Pos => ({ row: cell.row, col: cell.col });

// ---------------------------------------------------------------------------
// Solucionador lógico
// ---------------------------------------------------------------------------

/**
 * Revelado en cascada que muta el tablero (debe ser una copia privada).
 * Versión ligera de engine.revealCell para simular partidas sin clonar
 * el tablero en cada paso.
 */
function revealInPlace(board: Board, row: number, col: number): void {
  let frontier: CellState[] = [board[row][col]];
  while (frontier.length > 0) {
    const following: CellState[] = [];
    for (const cell of frontier) {
      if (cell.isRevealed || cell.isFlagged) continue;
      cell.isRevealed = true;
      if (cell.adjacentMines === 0 && !cell.isMine) {
        for (const neighbor of neighborsOf(board, cell.row, cell.col)) {
          if (!neighbor.isRevealed && !neighbor.isFlagged) {
            following.push(neighbor);
          }
        }
      }
    }
    frontier = following;
  }
}

/**
 * ¿Se puede limpiar el tablero desde este primer clic usando solo lógica?
 * Simula a un jugador perfecto que aplica tres familias de deducción:
 * números satisfechos/saturados, subconjuntos entre números vecinos
 * (el 1-2-1 y compañía) y el recuento global de minas restantes.
 */
export function isSolvableWithoutGuessing(
  board: Board,
  row: number,
  col: number,
): boolean {
  const sim = board.map((r) => r.map((cell) => ({ ...cell })));
  const totalMines = sim.flat().filter((cell) => cell.isMine).length;
  revealInPlace(sim, row, col);

  for (;;) {
    if (sim.flat().every((cell) => cell.isMine || cell.isRevealed)) {
      return true;
    }

    const safes = new Set<CellState>();
    const mines = new Set<CellState>();
    const constraints = constraintsOf(sim);

    for (const c of constraints) {
      if (c.remaining === 0) for (const h of c.hidden) safes.add(h);
      else if (c.remaining === c.hidden.length) {
        for (const h of c.hidden) mines.add(h);
      }
    }

    // Subconjuntos: si las ocultas de A caben dentro de las de B, las
    // minas que B pide de más viven forzosamente en la diferencia B \ A.
    for (const a of constraints) {
      for (const b of constraints) {
        if (a === b || a.hidden.length >= b.hidden.length) continue;
        if (!a.hidden.every((h) => b.hidden.includes(h))) continue;
        const diff = b.hidden.filter((h) => !a.hidden.includes(h));
        const extra = b.remaining - a.remaining;
        if (extra === 0) for (const h of diff) safes.add(h);
        else if (extra === diff.length) for (const h of diff) mines.add(h);
      }
    }

    // Recuento global: con todas las minas localizadas (o solo minas por
    // descubrir), el resto del tablero se decide sin mirar ningún número.
    const flagged = sim.flat().filter((cell) => cell.isFlagged).length;
    const hidden = sim
      .flat()
      .filter((cell) => !cell.isRevealed && !cell.isFlagged);
    const minesLeft = totalMines - flagged;
    if (minesLeft === 0) for (const h of hidden) safes.add(h);
    else if (minesLeft === hidden.length) for (const h of hidden) mines.add(h);

    // Sin deducciones nuevas: solo quedaría adivinar.
    if (safes.size === 0 && mines.size === 0) return false;

    for (const cell of mines) cell.isFlagged = true;
    for (const cell of safes) {
      if (!cell.isFlagged) revealInPlace(sim, cell.row, cell.col);
    }
  }
}

// ---------------------------------------------------------------------------
// Pistas inteligentes
// ---------------------------------------------------------------------------

export interface Hint {
  kind: "reveal-safe" | "flag-mines" | "none";
  anchor: Pos | null;
  targets: Pos[];
  message: string;
}

/**
 * Busca en el tablero una deducción 100 % lógica y la convierte en una
 * pregunta socrática: guía la mirada del jugador sin resolverle la jugada.
 */
export function findHint(board: Board): Hint {
  if (!board.flat().some((cell) => cell.isRevealed)) {
    return {
      kind: "none",
      anchor: null,
      targets: [],
      message:
        "Aún no hay información sobre la mesa. Revela una casilla cualquiera: el primer clic nunca es una mina.",
    };
  }

  let flagHint: Hint | null = null;

  for (const { cell, hidden, flags, remaining } of constraintsOf(board)) {
    // Número ya satisfecho: todas sus ocultas son seguras.
    if (remaining === 0) {
      return {
        kind: "reveal-safe",
        anchor: toPos(cell),
        targets: hidden.map(toPos),
        message:
          `Observa este ${cell.adjacentMines}. Ya tiene ` +
          (flags === 1 ? "una bandera asignada" : `sus ${flags} banderas asignadas`) +
          ". ¿Qué significa eso para las casillas ocultas resaltadas a su alrededor?",
      };
    }
    // Tantas ocultas como minas pendientes: todas son minas.
    if (remaining === hidden.length && !flagHint) {
      flagHint = {
        kind: "flag-mines",
        anchor: toPos(cell),
        targets: hidden.map(toPos),
        message:
          `Mira este ${cell.adjacentMines}: aún le ` +
          (remaining === 1
            ? "falta 1 mina y solo le queda 1 casilla oculta"
            : `faltan ${remaining} minas y solo le quedan ${hidden.length} casillas ocultas`) +
          ". ¿Dónde tienen que estar forzosamente?",
      };
    }
  }

  if (flagHint) return flagHint;

  return {
    kind: "none",
    anchor: null,
    targets: [],
    message:
      "No veo ninguna deducción 100 % segura ahora mismo. Cuando la lógica se agota, compara riesgos: ¿qué zona tiene menos minas por casilla oculta?",
  };
}

// ---------------------------------------------------------------------------
// Analizador post-mortem
// ---------------------------------------------------------------------------

export type LossVerdict =
  | "wrong-flag"
  | "deducible-mine"
  | "risky-guess"
  | "blind-guess";

export interface PostMortem {
  clicked: Pos;
  verdict: LossVerdict;
  anchor: Pos | null;
  targets: Pos[];
  message: string;
  /** ¿Existía en ese momento otra jugada 100 % deducible? */
  hadSafeAlternative: boolean;
}

/**
 * Analiza el clic fatal sobre el tablero TAL COMO ESTABA antes de explotar,
 * y explica si la derrota fue evitable, arriesgada o pura mala suerte.
 */
export function analyzeDefeat(
  board: Board,
  row: number,
  col: number,
  config: BoardConfig,
): PostMortem {
  const clicked: Pos = { row, col };
  const hadSafeAlternative = findHint(board).kind !== "none";

  // Restricciones (números revelados) que vigilaban la casilla pulsada.
  const watchers = constraintsOf(board).filter(({ hidden }) =>
    hidden.some((c) => c.row === row && c.col === col),
  );

  // Caso 1: un número vecino parecía satisfecho → alguna bandera mentía.
  const satisfied = watchers.find((w) => w.remaining <= 0);
  if (satisfied) {
    return {
      clicked,
      verdict: "wrong-flag",
      anchor: toPos(satisfied.cell),
      targets: satisfied.hidden.map(toPos),
      message:
        `Confiaste en el '${satisfied.cell.adjacentMines}' vecino, que parecía completo con ${satisfied.flags} ` +
        (satisfied.flags === 1 ? "bandera" : "banderas") +
        ". Pero aquí había una mina: al menos una de esas banderas estaba mal colocada. Una bandera errónea no es información, es una trampa que te pones a ti mismo.",
      hadSafeAlternative,
    };
  }

  // Caso 2: la mina era deducible → el error era evitable con lógica.
  const forced = watchers.find((w) => w.remaining === w.hidden.length);
  if (forced) {
    return {
      clicked,
      verdict: "deducible-mine",
      anchor: toPos(forced.cell),
      targets: forced.hidden.map(toPos),
      message:
        `Este error era evitable: el '${forced.cell.adjacentMines}' adyacente necesitaba ${forced.remaining} ` +
        (forced.remaining === 1 ? "mina" : "minas") +
        ` y solo le quedaban ${forced.hidden.length} casillas ocultas. Todas eran minas seguras, incluida esta. Antes de hacer clic, pregúntate: ¿algún número ya lo tiene todo decidido?`,
      hadSafeAlternative,
    };
  }

  // Caso 3: había información, pero no concluyente → apuesta arriesgada.
  if (watchers.length > 0) {
    const sharpest = watchers.reduce((a, b) =>
      combinations(b.hidden.length, b.remaining) <
      combinations(a.hidden.length, a.remaining)
        ? b
        : a,
    );
    const combos = combinations(sharpest.hidden.length, sharpest.remaining);
    const risk = Math.round((sharpest.remaining / sharpest.hidden.length) * 100);
    return {
      clicked,
      verdict: "risky-guess",
      anchor: toPos(sharpest.cell),
      targets: sharpest.hidden.map(toPos),
      message:
        `Hiciste clic aquí asumiendo seguridad; sin embargo, el '${sharpest.cell.adjacentMines}' adyacente todavía tenía ${combos} combinaciones posibles ` +
        `(${sharpest.remaining} ${sharpest.remaining === 1 ? "mina" : "minas"} entre ${sharpest.hidden.length} casillas ocultas). ` +
        `El riesgo de esta casilla rondaba el ${risk} %. No era un movimiento 100 % seguro.`,
      hadSafeAlternative,
    };
  }

  // Caso 4: clic a ciegas, sin ningún número que diera información.
  const hiddenTotal = board
    .flat()
    .filter((c) => !c.isRevealed && !c.isFlagged).length;
  const flagsTotal = board.flat().filter((c) => c.isFlagged).length;
  const minesLeft = config.mines - flagsTotal;
  const risk = hiddenTotal > 0 ? Math.round((minesLeft / hiddenTotal) * 100) : 0;
  return {
    clicked,
    verdict: "blind-guess",
    anchor: null,
    targets: [],
    message:
      `Clic a ciegas: ningún número revelado vigilaba esta casilla, así que no había nada que deducir. ` +
      `Con ${minesLeft} minas repartidas entre ${hiddenTotal} casillas ocultas, el azar tenía un ${risk} % de traicionarte. ` +
      `Cuando explores sin datos, hazlo lejos de los números abiertos: allí el mapa aún no opina.`,
    hadSafeAlternative,
  };
}
