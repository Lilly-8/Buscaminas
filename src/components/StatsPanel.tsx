import { useState } from "react";
import { useStats } from "../context/StatsContext";
import { isCustomLevelId, LEVELS } from "../game/levels";
import {
  academyPoints,
  avgDecisionMs,
  nextRankHint,
  precisionOf,
  RANK_DESCRIPTIONS,
} from "../game/stats";

type Scope = "session" | "lifetime";

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function StatCard({
  label,
  value,
  detail,
  /** Barra de progreso opcional (0..1) para hacer la cifra más visual. */
  bar,
  barClass = "from-sky-300 to-violet-300",
}: {
  label: string;
  value: string;
  detail: string;
  bar?: number | null;
  barClass?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl bg-slate-900/70 p-5 shadow-xl shadow-black/40 ring-1 ring-white/5">
      <span className="text-xs uppercase tracking-widest text-slate-500">
        {label}
      </span>
      <span className="font-mono text-2xl tabular-nums text-slate-100">
        {value}
      </span>
      {bar !== undefined && (
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full bg-linear-to-r transition-all duration-500 ${barClass}`}
            style={{ width: `${Math.round((bar ?? 0) * 100)}%` }}
          />
        </div>
      )}
      <span className="text-xs leading-relaxed text-slate-500">{detail}</span>
    </div>
  );
}

export function StatsPanel() {
  const { stats, session, rank, resetStats } = useStats();
  const [scope, setScope] = useState<Scope>("session");

  // El rango, los puntos y los récords son siempre históricos; las métricas
  // de juego cambian según el ámbito elegido.
  const view = scope === "session" ? session : stats;
  const clicks = view.safeClicks + view.explosions;
  const games = view.wins + view.explosions;
  const precision = precisionOf(view);
  const avgMs = avgDecisionMs(view);
  const points = academyPoints(stats);
  const hint = nextRankHint(stats);

  const segment = (active: boolean) =>
    `flex h-10 flex-1 items-center justify-center rounded-full text-sm font-medium transition-all duration-200 active:scale-95 ${
      active
        ? "bg-slate-100 text-slate-900 shadow-lg shadow-black/20"
        : "text-slate-400"
    }`;

  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-5">
      <div className="flex w-full flex-col items-center gap-2 rounded-3xl bg-slate-900/70 p-7 text-center shadow-xl shadow-black/40 ring-1 ring-white/5">
        <span className="text-xs uppercase tracking-widest text-slate-500">
          Rango de maestría
        </span>
        <span className="bg-linear-to-r from-sky-300 to-violet-300 bg-clip-text text-3xl font-semibold tracking-tight text-transparent">
          {rank}
        </span>
        <p className="text-sm text-slate-400">{RANK_DESCRIPTIONS[rank]}</p>
        <span className="mt-1 rounded-full bg-amber-300/10 px-3 py-1 text-xs font-medium text-amber-300 ring-1 ring-amber-300/20">
          ✦ {points} puntos de academia
        </span>
        {hint && (
          <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            {hint}
          </p>
        )}
      </div>

      <div
        role="group"
        aria-label="Ámbito de las estadísticas"
        className="flex w-full max-w-xs gap-1 rounded-full bg-slate-900/80 p-1 shadow-lg shadow-black/30 ring-1 ring-white/5"
      >
        <button
          type="button"
          aria-pressed={scope === "session"}
          onClick={() => setScope("session")}
          className={segment(scope === "session")}
        >
          Esta sesión
        </button>
        <button
          type="button"
          aria-pressed={scope === "lifetime"}
          onClick={() => setScope("lifetime")}
          className={segment(scope === "lifetime")}
        >
          Histórico
        </button>
      </div>

      <div className="grid w-full gap-4 sm:grid-cols-2">
        <StatCard
          label="Precisión de toques"
          value={precision !== null ? `${Math.round(precision * 100)} %` : "—"}
          bar={precision}
          barClass="from-emerald-300 to-sky-300"
          detail={
            clicks > 0
              ? `${view.safeClicks} toques seguros · ${view.explosions} ${view.explosions === 1 ? "explosión" : "explosiones"}`
              : scope === "session"
                ? "Aún no has jugado en esta sesión."
                : "Juega tu primera partida para empezar a medir."
          }
        />
        <StatCard
          label="Decisión media"
          value={avgMs !== null ? `${(avgMs / 1000).toFixed(1)} s` : "—"}
          detail="Tiempo medio que piensas antes de cada toque de revelado."
        />
        <StatCard
          label="Partidas"
          value={games.toString()}
          bar={games > 0 ? view.wins / games : undefined}
          barClass="from-emerald-300 to-emerald-400"
          detail={`${view.wins} ${view.wins === 1 ? "victoria" : "victorias"} · ${view.explosions} ${view.explosions === 1 ? "derrota" : "derrotas"} · ${view.hintsUsed} ${view.hintsUsed === 1 ? "pista usada" : "pistas usadas"}`}
        />
        <StatCard
          label="Entrenamiento"
          value={view.puzzlesSolved.toString()}
          bar={
            view.puzzleAttempts > 0
              ? view.puzzlesSolved / view.puzzleAttempts
              : undefined
          }
          barClass="from-amber-300 to-amber-400"
          detail={`Ejercicios resueltos en ${view.puzzleAttempts} ${view.puzzleAttempts === 1 ? "intento" : "intentos"}.`}
        />
      </div>

      <div className="flex w-full flex-col gap-2 rounded-2xl bg-slate-900/70 p-5 shadow-xl shadow-black/40 ring-1 ring-white/5">
        <span className="text-xs uppercase tracking-widest text-slate-500">
          Mejores tiempos
        </span>
        {LEVELS.map((level) => {
          const best = stats.bestTimes[level.id];
          return (
            <div
              key={level.id}
              className="flex items-center justify-between text-sm"
            >
              <span className="text-slate-400">
                <span className="mr-1.5 font-mono text-slate-600">
                  {level.ordinal}
                </span>
                {level.name}
              </span>
              <span
                className={`font-mono tabular-nums ${
                  best !== undefined ? "text-emerald-300" : "text-slate-600"
                }`}
              >
                {best !== undefined ? formatTime(best) : "—"}
              </span>
            </div>
          );
        })}

        {/* Récords de tableros "A tu medida": uno por configuración. */}
        {Object.entries(stats.bestTimes)
          .filter(([id]) => isCustomLevelId(id))
          .map(([id, best]) => {
            const match = /^custom-(\d+)x(\d+)-(\d+)$/.exec(id);
            const label = match
              ? `${match[1]}×${match[2]} · ${match[3]} minas`
              : id;
            return (
              <div key={id} className="flex items-center justify-between text-sm">
                <span className="text-slate-400">
                  <span className="mr-1.5 font-mono text-slate-600">✦</span>
                  {label}
                </span>
                <span className="font-mono tabular-nums text-emerald-300">
                  {formatTime(best)}
                </span>
              </div>
            );
          })}
      </div>

      <button
        type="button"
        onClick={resetStats}
        className="rounded-full px-4 py-2 text-xs text-slate-600 ring-1 ring-white/5 transition-all duration-200 hover:text-rose-300/80 hover:ring-rose-300/20 active:scale-95"
      >
        Restablecer estadísticas
      </button>
    </div>
  );
}
