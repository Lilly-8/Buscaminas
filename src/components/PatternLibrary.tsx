import { NUMBER_COLORS } from "./Cell";

/**
 * Tokens de las miniaturas:
 * "1".."8" número revelado · "." revelada vacía · "?" oculta sin deducción
 * "m" mina deducida · "s" segura deducida · "F" bandera puesta.
 */
interface Pattern {
  id: string;
  title: string;
  grid: string[][];
  caption: string;
}

const PATTERNS: Pattern[] = [
  {
    id: "one-two-one",
    title: "El 1-2-1",
    grid: [
      ["m", "s", "m"],
      ["1", "2", "1"],
    ],
    caption:
      "Las minas viven bajo los unos y el centro es seguro: si el centro fuera mina, el 2 nunca podría completar sus dos.",
  },
  {
    id: "one-two-two-one",
    title: "El 1-2-2-1",
    grid: [
      ["s", "m", "m", "s"],
      ["1", "2", "2", "1"],
    ],
    caption:
      "Su hermano mayor: las minas duermen bajo los doses y los extremos quedan libres. Compara cada 1 con el 2 vecino.",
  },
  {
    id: "saturation",
    title: "Saturación",
    grid: [
      ["m", "m"],
      ["3", "m"],
    ],
    caption:
      "Cuando un número tiene exactamente tantas casillas ocultas como minas le faltan, todas son minas. Cero dudas.",
  },
  {
    id: "flag-discount",
    title: "Resta las banderas",
    grid: [
      ["F", "s"],
      ["1", "1"],
    ],
    caption:
      "Una bandera ya paga la deuda del número: el resto de sus vecinas ocultas es terreno seguro… si la bandera no miente.",
  },
  {
    id: "zero-talks",
    title: "El cero habla",
    grid: [
      ["s", "s", "s"],
      [".", ".", "."],
    ],
    caption:
      "Una casilla vacía garantiza que todas sus vecinas son seguras. Por eso el tablero se abre en cascada alrededor de los ceros.",
  },
];

function PatternCell({ token }: { token: string }) {
  const base =
    "flex h-10 w-10 items-center justify-center rounded-lg text-sm font-semibold";

  if (token === "m") {
    return (
      <span className={`${base} bg-rose-400/15 ring-1 ring-inset ring-rose-400/40`}>
        <span className="h-2.5 w-2.5 rounded-full bg-rose-300 shadow-[0_0_8px_2px] shadow-rose-400/40" />
      </span>
    );
  }
  if (token === "s") {
    return (
      <span
        className={`${base} bg-emerald-400/10 text-emerald-300 ring-1 ring-inset ring-emerald-400/40`}
      >
        ✓
      </span>
    );
  }
  if (token === "F") {
    return (
      <span
        className={`${base} bg-slate-700/70 text-amber-300/90 shadow-sm shadow-black/30 ring-1 ring-inset ring-white/5`}
      >
        ⚑
      </span>
    );
  }
  if (token === "?") {
    return (
      <span
        className={`${base} bg-slate-700/70 shadow-sm shadow-black/30 ring-1 ring-inset ring-white/5`}
      />
    );
  }
  // Reveladas: vacía o número.
  return (
    <span className={`${base} bg-slate-800/60 ring-1 ring-inset ring-white/5`}>
      {token !== "." && (
        <span className={NUMBER_COLORS[Number(token)]}>{token}</span>
      )}
    </span>
  );
}

/** Chuleta visual de los patrones clásicos del Buscaminas. */
export function PatternLibrary() {
  return (
    <section className="flex w-full max-w-md flex-col gap-3">
      <div className="flex flex-col items-center gap-1 text-center">
        <h3 className="text-base font-semibold text-slate-100">
          Biblioteca de patrones
        </h3>
        <p className="text-xs text-slate-500">
          Rosa = mina segura · verde = casilla segura
        </p>
      </div>

      {PATTERNS.map((pattern) => (
        <div
          key={pattern.id}
          className="flex items-center gap-4 rounded-2xl bg-slate-900/70 p-4 shadow-xl shadow-black/40 ring-1 ring-white/5"
        >
          <div
            className="grid shrink-0 gap-1"
            style={{
              gridTemplateColumns: `repeat(${pattern.grid[0].length}, 2.5rem)`,
            }}
          >
            {pattern.grid.map((row, r) =>
              row.map((token, c) => <PatternCell key={`${r}-${c}`} token={token} />),
            )}
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-slate-200">
              {pattern.title}
            </span>
            <p className="text-xs leading-relaxed text-slate-500">
              {pattern.caption}
            </p>
          </div>
        </div>
      ))}
    </section>
  );
}
