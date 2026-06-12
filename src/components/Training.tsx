import { useState } from "react";
import { useStats } from "../context/StatsContext";
import { isPuzzleAnswer, PUZZLES } from "../game/puzzles";
import { academyPoints } from "../game/stats";
import { NUMBER_COLORS } from "./Cell";
import { Card } from "./Card";
import { PatternLibrary } from "./PatternLibrary";

type PickResult = "correct" | "wrong" | null;

export function Training() {
  const { registerPuzzle, stats } = useStats();
  const [index, setIndex] = useState(0);
  const [wrongPicks, setWrongPicks] = useState<Record<string, boolean>>({});
  const [lastResult, setLastResult] = useState<PickResult>(null);

  const puzzle = PUZZLES[index];
  // Los resueltos viven en las estadísticas persistidas: cada ejercicio
  // puntúa una sola vez, aunque se recargue la app.
  const isSolvedId = (id: string) => stats.solvedPuzzles.includes(id);
  const isSolved = isSolvedId(puzzle.id);

  const goTo = (i: number) => {
    setIndex(i);
    setLastResult(null);
  };

  const handlePick = (row: number, col: number) => {
    if (isSolved) return;
    const correct = isPuzzleAnswer(puzzle, row, col);
    registerPuzzle(puzzle.id, correct);
    if (correct) {
      setLastResult("correct");
    } else {
      setWrongPicks((w) => ({ ...w, [`${puzzle.id}:${row}-${col}`]: true }));
      setLastResult("wrong");
    }
  };

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="rounded-full bg-amber-300/10 px-3 py-1 text-xs font-medium text-amber-300 ring-1 ring-amber-300/20">
          ✦ {academyPoints(stats)} puntos de academia
        </span>
        <span className="text-xs uppercase tracking-widest text-slate-500">
          Ejercicio {index + 1} de {PUZZLES.length}
        </span>
        <h2 className="text-lg font-semibold text-slate-100">{puzzle.title}</h2>
        <p className="text-sm text-slate-400">{puzzle.question}</p>
      </div>

      <div className="flex w-full flex-col items-center gap-6 lg:flex-row lg:items-start lg:justify-center">
        <div className="flex flex-col items-center gap-5">
          <div
            className="grid gap-2 rounded-2xl bg-slate-900/70 p-4 shadow-xl shadow-black/40 ring-1 ring-white/5"
            style={{
              gridTemplateColumns: `repeat(${puzzle.grid[0].length}, 3.5rem)`,
            }}
            onContextMenu={(e) => e.preventDefault()}
          >
            {puzzle.grid.map((rowTokens, row) =>
              rowTokens.map((token, col) => {
                const cellKey = `${row}-${col}`;
                const base =
                  "relative flex aspect-square w-full select-none items-center justify-center rounded-xl text-base font-semibold transition-all duration-200";

                if (token === "?") {
                  const isAnswer = isPuzzleAnswer(puzzle, row, col);
                  const wasWrong = wrongPicks[`${puzzle.id}:${cellKey}`];

                  if (isSolved && isAnswer) {
                    return (
                      <div
                        key={cellKey}
                        className={`${base} ${
                          puzzle.goal === "mine"
                            ? "bg-rose-400/15 ring-1 ring-inset ring-rose-400/40"
                            : "bg-emerald-400/15 ring-1 ring-inset ring-emerald-400/40"
                        }`}
                      >
                        {puzzle.goal === "mine" ? (
                          <span className="h-3 w-3 animate-cell-reveal rounded-full bg-rose-300 shadow-[0_0_10px_2px] shadow-rose-400/40" />
                        ) : (
                          <span className="animate-cell-reveal text-emerald-300">
                            ✓
                          </span>
                        )}
                      </div>
                    );
                  }

                  return (
                    <button
                      key={cellKey}
                      type="button"
                      onClick={() => handlePick(row, col)}
                      className={`${base} bg-slate-700/70 text-slate-500 shadow-sm shadow-black/30 ring-1 ring-inset ring-white/5 ${
                        wasWrong
                          ? "text-rose-300/80 ring-rose-400/30"
                          : isSolved
                            ? ""
                            : "cursor-pointer hover:scale-[1.06] hover:bg-slate-600/70 hover:ring-white/10 active:scale-95"
                      }`}
                      aria-label={`Casilla oculta fila ${row + 1}, columna ${col + 1}`}
                    >
                      {wasWrong ? "✕" : "?"}
                    </button>
                  );
                }

                if (token === "F") {
                  return (
                    <div
                      key={cellKey}
                      className={`${base} bg-slate-700/70 shadow-sm shadow-black/30 ring-1 ring-inset ring-white/5`}
                    >
                      <span className="text-sm text-amber-300/90">⚑</span>
                    </div>
                  );
                }

                // Casillas reveladas: número o vacía.
                const value = Number(token);
                return (
                  <div
                    key={cellKey}
                    className={`${base} bg-slate-800/60 ring-1 ring-inset ring-white/[0.03]`}
                  >
                    {token !== "." && (
                      <span className={NUMBER_COLORS[value]}>{value}</span>
                    )}
                  </div>
                );
              }),
            )}
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              disabled={index === 0}
              className="rounded-full px-4 py-2 text-sm text-slate-400 ring-1 ring-white/10 transition-all duration-200 hover:bg-slate-800/60 hover:text-slate-200 active:scale-95 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
            >
              ‹ Anterior
            </button>
            <div className="flex items-center gap-2">
              {PUZZLES.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Ir al ejercicio ${i + 1}`}
                  className={`h-2 w-2 rounded-full transition-all duration-200 ${
                    isSolvedId(p.id)
                      ? "bg-emerald-300/80"
                      : i === index
                        ? "bg-slate-200"
                        : "bg-slate-600 hover:bg-slate-500"
                  } ${i === index ? "scale-125" : ""}`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              disabled={index === PUZZLES.length - 1}
              className="rounded-full px-4 py-2 text-sm text-slate-400 ring-1 ring-white/10 transition-all duration-200 hover:bg-slate-800/60 hover:text-slate-200 active:scale-95 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
            >
              Siguiente ›
            </button>
          </div>
        </div>

        <aside className="w-full max-w-sm lg:w-80 lg:shrink-0">
          {isSolved ? (
            <Card tone="emerald" label="Resuelto">
              <p className="text-sm leading-relaxed text-slate-300">
                {puzzle.explanation}
              </p>
              {index < PUZZLES.length - 1 && (
                <button
                  type="button"
                  onClick={() => goTo(index + 1)}
                  className="rounded-full bg-slate-100 px-4 py-1.5 text-xs font-medium text-slate-900 transition-all duration-200 hover:bg-white active:scale-95"
                >
                  Siguiente ejercicio
                </button>
              )}
            </Card>
          ) : lastResult === "wrong" ? (
            <Card tone="rose" label="Casi">
              <p className="text-sm leading-relaxed text-slate-300">
                {puzzle.wrongHint}
              </p>
            </Card>
          ) : (
            <Card tone="slate" label="Táctica">
              <p className="text-sm leading-relaxed text-slate-400">
                Como en un problema de ajedrez: la posición es fija y solo hay
                una respuesta correcta. Toca la casilla que responda a la
                pregunta.
              </p>
            </Card>
          )}
        </aside>
      </div>

      <PatternLibrary />
    </div>
  );
}
