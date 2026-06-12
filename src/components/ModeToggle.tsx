interface ModeToggleProps {
  flagMode: boolean;
  onChange: (flagMode: boolean) => void;
}

/**
 * Alternador táctil de la acción del tap: revelar casilla o poner bandera.
 * El tap largo sobre una casilla siempre pone bandera, en cualquier modo.
 */
export function ModeToggle({ flagMode, onChange }: ModeToggleProps) {
  const segment = (active: boolean) =>
    `flex h-12 flex-1 items-center justify-center gap-2 rounded-full text-sm font-medium transition-all duration-200 active:scale-95 ${
      active
        ? "bg-slate-100 text-slate-900 shadow-lg shadow-black/20"
        : "text-slate-400"
    }`;

  return (
    <div
      role="group"
      aria-label="Acción del toque"
      className="flex w-full max-w-xs gap-1 rounded-full bg-slate-900/80 p-1 shadow-lg shadow-black/30 ring-1 ring-white/5"
    >
      <button
        type="button"
        aria-pressed={!flagMode}
        onClick={() => onChange(false)}
        className={segment(!flagMode)}
      >
        <span
          className={`h-2.5 w-2.5 rounded-full ${
            flagMode ? "bg-slate-500" : "bg-sky-500"
          }`}
        />
        Revelar
      </button>
      <button
        type="button"
        aria-pressed={flagMode}
        onClick={() => onChange(true)}
        className={segment(flagMode)}
      >
        <span className={flagMode ? "text-amber-500" : "text-amber-300/70"}>
          ⚑
        </span>
        Bandera
      </button>
    </div>
  );
}
