import { useState } from "react";
import {
  CUSTOM_LIMITS,
  customMines,
  DENSITIES,
  isCustomLevelId,
  LEVELS,
  loadCustomConfig,
  makeCustomLevel,
  saveCustomConfig,
  type CustomConfig,
  type Level,
} from "../game/levels";

interface LevelMenuProps {
  /** Ordinal del nivel más alto desbloqueado. */
  maxUnlocked: number;
  /** Modo libre: ignora los candados de progresión. */
  freeMode: boolean;
  /** Id del nivel con una partida a medias, si la hay. */
  inProgressLevelId: string | null;
  /** Mejor tiempo (segundos) por id de nivel. */
  bestTimes: Record<string, number>;
  onSelect: (level: Level) => void;
  onToggleFreeMode: (freeMode: boolean) => void;
}

const DIFFICULTY_CHIP: Record<Level["difficulty"], string> = {
  Fácil: "bg-emerald-300/10 text-emerald-300 ring-emerald-300/20",
  Medio: "bg-sky-300/10 text-sky-300 ring-sky-300/20",
  Complejo: "bg-violet-300/10 text-violet-300 ring-violet-300/20",
  Maestro: "bg-rose-300/10 text-rose-300 ring-rose-300/20",
  Libre: "bg-amber-300/10 text-amber-300 ring-amber-300/20",
};

function badgesFor(level: Level): string[] {
  const badges: string[] = [];
  if (level.tutorEnabled) badges.push("Tutor");
  if (level.hintsEnabled) badges.push("Pistas");
  if (!level.tutorEnabled && !level.hintsEnabled) badges.push("Sin ayudas");
  if (level.board.cols > 10) badges.push("Scroll táctil");
  return badges;
}

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const button =
    "flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-lg text-slate-300 ring-1 ring-white/10 transition-all duration-200 active:scale-90 disabled:opacity-30 hover:bg-slate-700";
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-slate-400">{label}</span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={`Menos ${label.toLowerCase()}`}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          className={button}
        >
          −
        </button>
        <span className="w-8 text-center font-mono text-base tabular-nums text-slate-100">
          {value}
        </span>
        <button
          type="button"
          aria-label={`Más ${label.toLowerCase()}`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          className={button}
        >
          +
        </button>
      </div>
    </div>
  );
}

/** Card expandible del nivel personalizado: tamaño + densidad con nombre. */
function CustomLevelCard({
  inProgress,
  bestTimes,
  onSelect,
  animationDelay,
}: {
  inProgress: boolean;
  bestTimes: Record<string, number>;
  onSelect: (level: Level) => void;
  animationDelay: string;
}) {
  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState<CustomConfig>(loadCustomConfig);

  const update = (partial: Partial<CustomConfig>) => {
    const next = { ...config, ...partial };
    setConfig(next);
    saveCustomConfig(next);
  };

  const mines = customMines(config.rows, config.cols, config.density);
  const previewLevel = makeCustomLevel(config);
  const best = bestTimes[previewLevel.id];

  return (
    <div
      style={{ animationDelay }}
      className="animate-slide-up rounded-3xl bg-slate-900/70 shadow-xl shadow-black/40 ring-1 ring-white/5 transition-all duration-200 hover:ring-white/10"
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 p-5 text-left active:scale-[0.99] transition-all duration-200"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-amber-300 ring-1 ring-white/5">
          ✦
        </span>
        <span className="flex-1 text-base font-semibold text-slate-100">
          A tu medida
        </span>
        {inProgress && (
          <span className="rounded-full bg-amber-300/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-amber-300 ring-1 ring-amber-300/20">
            En curso
          </span>
        )}
        <span
          className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-widest ring-1 ${DIFFICULTY_CHIP.Libre}`}
        >
          Libre
        </span>
      </button>

      {open && (
        <div className="flex animate-slide-up flex-col gap-4 px-5 pb-5">
          <p className="text-sm leading-relaxed text-slate-400">
            Elige el tamaño y la tensión; las minas se calculan solas. Cada
            configuración guarda su propio récord.
          </p>

          <Stepper
            label="Filas"
            value={config.rows}
            min={CUSTOM_LIMITS.minRows}
            max={CUSTOM_LIMITS.maxRows}
            onChange={(rows) => update({ rows })}
          />
          <Stepper
            label="Columnas"
            value={config.cols}
            min={CUSTOM_LIMITS.minCols}
            max={CUSTOM_LIMITS.maxCols}
            onChange={(cols) => update({ cols })}
          />

          <div
            role="group"
            aria-label="Densidad de minas"
            className="flex gap-1 rounded-full bg-slate-950/60 p-1 ring-1 ring-white/5"
          >
            {DENSITIES.map((d) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={config.density === d.id}
                onClick={() => update({ density: d.id })}
                className={`flex h-10 flex-1 items-center justify-center rounded-full text-sm font-medium transition-all duration-200 active:scale-95 ${
                  config.density === d.id
                    ? "bg-slate-100 text-slate-900 shadow-lg shadow-black/20"
                    : "text-slate-400"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-mono tabular-nums">
              {config.rows}×{config.cols} · {mines} minas
            </span>
            {best !== undefined && (
              <span className="rounded-full bg-emerald-300/10 px-2.5 py-0.5 font-mono tabular-nums text-emerald-300 ring-1 ring-emerald-300/20">
                ✦ {formatTime(best)}
              </span>
            )}
            {config.cols > 10 && (
              <span className="rounded-full bg-slate-800/80 px-2.5 py-0.5 ring-1 ring-white/5">
                Scroll táctil
              </span>
            )}
            <span className="rounded-full bg-slate-800/80 px-2.5 py-0.5 ring-1 ring-white/5">
              Pistas
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelect(previewLevel)}
            className="h-12 w-full rounded-full bg-slate-100 text-sm font-medium text-slate-900 transition-all duration-200 hover:bg-white active:scale-[0.98]"
          >
            Jugar {config.rows}×{config.cols}
          </button>
        </div>
      )}
    </div>
  );
}

/** Menú de inicio del Quick Play: una card grande y táctil por nivel. */
export function LevelMenu({
  maxUnlocked,
  freeMode,
  inProgressLevelId,
  bestTimes,
  onSelect,
  onToggleFreeMode,
}: LevelMenuProps) {
  return (
    <div className="flex w-full max-w-md animate-slide-up flex-col gap-3">
      <p className="px-2 text-center text-sm text-slate-500">
        Elige tu campo de entrenamiento
      </p>

      {LEVELS.map((level, i) => {
        const locked = !freeMode && level.ordinal > maxUnlocked;
        const inProgress = level.id === inProgressLevelId;
        const best = bestTimes[level.id];

        return (
          <button
            key={level.id}
            type="button"
            disabled={locked}
            onClick={() => onSelect(level)}
            // Entrada escalonada: cada card aparece un poco después que la anterior.
            style={{ animationDelay: `${i * 60}ms` }}
            className={`animate-slide-up flex flex-col gap-2 rounded-3xl bg-slate-900/70 p-5 text-left shadow-xl shadow-black/40 ring-1 ring-white/5 transition-all duration-200 ${
              locked
                ? "opacity-45"
                : "hover:bg-slate-900 hover:ring-white/10 active:scale-[0.98]"
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 font-mono text-sm text-slate-400 ring-1 ring-white/5">
                {locked ? (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    className="h-4 w-4"
                    aria-label="Bloqueado"
                  >
                    <rect x="5" y="11" width="14" height="9" rx="2" />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                  </svg>
                ) : (
                  level.ordinal
                )}
              </span>
              <span className="flex-1 text-base font-semibold text-slate-100">
                {level.name}
              </span>
              {inProgress && (
                <span className="rounded-full bg-amber-300/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-amber-300 ring-1 ring-amber-300/20">
                  En curso
                </span>
              )}
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-widest ring-1 ${DIFFICULTY_CHIP[level.difficulty]}`}
              >
                {level.difficulty}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-slate-400">
              {locked
                ? "Gana el nivel anterior para desbloquearlo, o activa el modo libre."
                : level.tagline}
            </p>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono tabular-nums">
                {level.board.rows}×{level.board.cols} · {level.board.mines} minas
              </span>
              {best !== undefined && (
                <span className="rounded-full bg-emerald-300/10 px-2.5 py-0.5 font-mono tabular-nums text-emerald-300 ring-1 ring-emerald-300/20">
                  ✦ {formatTime(best)}
                </span>
              )}
              {!locked &&
                badgesFor(level).map((b) => (
                  <span
                    key={b}
                    className="rounded-full bg-slate-800/80 px-2.5 py-0.5 ring-1 ring-white/5"
                  >
                    {b}
                  </span>
                ))}
            </div>
          </button>
        );
      })}

      {/* Quinta card: siempre desbloqueada y sin tocar la progresión. */}
      <CustomLevelCard
        inProgress={
          inProgressLevelId !== null && isCustomLevelId(inProgressLevelId)
        }
        bestTimes={bestTimes}
        onSelect={onSelect}
        animationDelay={`${LEVELS.length * 60}ms`}
      />

      <label className="mt-1 flex items-center justify-center gap-3 px-2 py-1 text-xs text-slate-500">
        <button
          type="button"
          role="switch"
          aria-checked={freeMode}
          onClick={() => onToggleFreeMode(!freeMode)}
          className={`relative h-6 w-11 rounded-full ring-1 ring-white/10 transition-all duration-200 ${
            freeMode ? "bg-sky-400/80" : "bg-slate-800"
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-slate-100 shadow transition-all duration-200 ${
              freeMode ? "left-5.5" : "left-0.5"
            }`}
          />
        </button>
        Modo libre: jugar cualquier nivel sin desbloquear
      </label>
    </div>
  );
}
