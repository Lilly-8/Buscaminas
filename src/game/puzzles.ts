import type { Pos } from "./types";

export type PuzzleGoal = "mine" | "safe";

export interface Puzzle {
  id: string;
  title: string;
  goal: PuzzleGoal;
  question: string;
  /**
   * Notación compacta por casilla:
   * "1".."8" número revelado · "." revelada vacía · "?" oculta · "F" bandera.
   */
  grid: string[][];
  /** Casillas que resuelven el ejercicio (clic en cualquiera de ellas). */
  answers: Pos[];
  explanation: string;
  wrongHint: string;
}

/**
 * Ejercicios estáticos verificados a mano: cada tablero tiene una única
 * solución lógica, como un problema de táctica de ajedrez.
 */
export const PUZZLES: Puzzle[] = [
  {
    id: "one-two-one",
    title: "El patrón 1-2-1",
    goal: "safe",
    question: "¿Qué casilla es 100 % segura?",
    grid: [
      ["?", "?", "?"],
      ["1", "2", "1"],
      [".", ".", "."],
    ],
    answers: [{ row: 0, col: 1 }],
    explanation:
      "En el 1-2-1 las minas viven bajo los unos. Si la casilla central fuera mina, cada 1 lateral ya estaría servido… y el 2 jamás podría sumar sus dos minas. Centro libre, extremos minados.",
    wrongHint:
      "Esa casilla es justamente una mina: el 2 necesita dos minas y solo puede conseguirlas en los extremos. Vuelve a mirar qué obliga a cada 1.",
  },
  {
    id: "telltale-corner",
    title: "La esquina delatora",
    goal: "mine",
    question: "¿Dónde está la mina?",
    grid: [
      ["?", "?", "1"],
      ["2", "2", "1"],
      ["F", "1", "."],
    ],
    answers: [{ row: 0, col: 1 }],
    explanation:
      "El 1 de la esquina superior derecha solo vigila una casilla oculta: la central superior. Esa tiene que ser su mina. Y con ella más la bandera, los doses quedan completos: la esquina izquierda es terreno libre.",
    wrongHint:
      "Esa casilla es segura. Busca el número más 'estrecho' del tablero: el que menos casillas ocultas vigila es el que más información regala.",
  },
  {
    id: "count-the-flag",
    title: "Cuenta con la bandera",
    goal: "safe",
    question: "¿Qué casilla es 100 % segura?",
    grid: [
      ["?", "?", "F"],
      ["1", "2", "2"],
      [".", ".", "."],
    ],
    answers: [{ row: 0, col: 0 }],
    explanation:
      "El 2 de la derecha ya ve la bandera, así que su segunda mina es la casilla central oculta. Y esa misma mina deja satisfecho al 1 de la izquierda: su otra vecina, la esquina, es 100 % segura.",
    wrongHint:
      "Esa es la mina. Las banderas también cuentan: réstalas a cada número antes de decidir cuántas minas le faltan de verdad.",
  },
  {
    id: "three-ones",
    title: "Tres unos en fila",
    goal: "mine",
    question: "¿Dónde está la mina?",
    grid: [
      ["?", "?", "?"],
      ["1", "1", "1"],
      [".", ".", "."],
    ],
    answers: [{ row: 0, col: 1 }],
    explanation:
      "El 1 central ve las tres ocultas: en total hay UNA mina. Los laterales exigen una mina en su par… y la única casilla que pertenece a los dos pares a la vez es la central. Una mina ahí contenta a los tres unos; cualquier otra deja a alguno con hambre.",
    wrongHint:
      "Esa casilla es segura. Si la mina estuviera en un extremo, el 1 del extremo contrario se quedaría sin mina. Busca la casilla que vigilan los tres unos a la vez.",
  },
  {
    id: "surrounded-four",
    title: "El cuatro rodeado",
    goal: "mine",
    question: "Señala una mina 100 % segura (hay varias).",
    grid: [
      ["?", "2", "?"],
      ["2", "4", "2"],
      ["?", "2", "?"],
    ],
    answers: [
      { row: 0, col: 0 },
      { row: 0, col: 2 },
      { row: 2, col: 0 },
      { row: 2, col: 2 },
    ],
    explanation:
      "El 4 solo tiene cuatro casillas ocultas alrededor: las cuatro esquinas. Cuando un número iguala a sus ocultas, no hay nada que pensar: todas son minas. Es la regla de saturación, la más rápida de detectar.",
    wrongHint:
      "Esa casilla está revelada. Cuenta las ocultas que rodean al 4: si son exactamente cuatro, las cuatro están minadas.",
  },
  {
    id: "one-two-two-one",
    title: "El 1-2-2-1",
    goal: "safe",
    question: "¿Qué casilla es 100 % segura?",
    grid: [
      ["?", "?", "?", "?"],
      ["1", "2", "2", "1"],
      [".", ".", ".", "."],
    ],
    answers: [
      { row: 0, col: 0 },
      { row: 0, col: 3 },
    ],
    explanation:
      "Hermano mayor del 1-2-1: aquí las minas duermen bajo los doses. El 1 izquierdo y el primer 2 solo se diferencian en la tercera casilla: esa diferencia es una mina. Por simetría, también la segunda. Y con los doses servidos, los extremos quedan libres.",
    wrongHint:
      "Esa es una de las minas. En el 1-2-2-1, compara cada 1 con el 2 vecino: la casilla extra que ve el 2 es exactamente donde está su mina.",
  },
  {
    id: "discard-with-flag",
    title: "Descarta con la bandera",
    goal: "mine",
    question: "¿Dónde está la mina?",
    grid: [
      ["?", "?", "F"],
      ["1", "2", "1"],
      [".", ".", "."],
    ],
    answers: [{ row: 0, col: 0 }],
    explanation:
      "Deducción en cadena: el 1 derecho ya queda servido por la bandera, así que la casilla central es segura. Ahora el 2: con la bandera tiene una mina, y como el centro es seguro, la segunda solo puede estar en la esquina izquierda.",
    wrongHint:
      "Esa casilla es segura. Empieza por el número que ya quedó satisfecho con la bandera y descarta sus vecinas; luego vuelve al 2 con esa información.",
  },
  {
    id: "silent-zero",
    title: "El silencio del cero",
    goal: "mine",
    question: "¿Dónde está la mina?",
    grid: [
      ["?", "?", "?"],
      ["1", "1", "."],
    ],
    answers: [{ row: 0, col: 0 }],
    explanation:
      "La casilla vacía también habla: al no tener número, garantiza que TODAS sus vecinas son seguras, incluidas dos de las ocultas. Al 1 central solo le queda una candidata viva: la esquina izquierda. El vacío es información gratis.",
    wrongHint:
      "Esa casilla es vecina de la revelada vacía, así que es segura por definición. Descarta primero todo lo que toca el vacío y mira qué le queda al 1.",
  },
  {
    id: "flag-chain",
    title: "La cadena con bandera",
    goal: "safe",
    question: "¿Qué casilla es 100 % segura?",
    grid: [
      ["?", "?", "?", "?"],
      ["1", "2", "2", "F"],
    ],
    answers: [
      { row: 0, col: 1 },
      { row: 0, col: 3 },
    ],
    explanation:
      "El 1 y el primer 2 se diferencian solo en la tercera oculta: ahí hay mina. El segundo 2 ya suma esa mina más la bandera: está servido, así que sus otras vecinas (la segunda y la cuarta ocultas) son seguras. Y de rebote, el 1 apunta a la primera: también mina.",
    wrongHint:
      "Esa casilla esconde una mina. Compara los números vecinos de dos en dos: la casilla en la que se diferencian es la que decide toda la cadena.",
  },
];

export function isPuzzleAnswer(puzzle: Puzzle, row: number, col: number): boolean {
  return puzzle.answers.some((a) => a.row === row && a.col === col);
}
