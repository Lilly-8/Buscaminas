import { useState, type ReactNode } from "react";
import type { Theme } from "../theme";

interface HeaderMenuProps {
  theme: Theme;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

function MenuItem({
  icon,
  label,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 transition-all duration-200 hover:bg-slate-800/70 hover:text-slate-100 active:scale-[0.98]"
    >
      <span className="text-slate-400">{icon}</span>
      {label}
    </button>
  );
}

const ICON_PROPS = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  className: "h-5 w-5",
  "aria-hidden": true,
} as const;

/**
 * Menú hamburguesa de la cabecera: un solo botón que agrupa el cambio de
 * tema y los ajustes, para no disputarle el ancho al título en móvil.
 */
export function HeaderMenu({
  theme,
  onToggleTheme,
  onOpenSettings,
}: HeaderMenuProps) {
  const [open, setOpen] = useState(false);

  const choose = (action: () => void) => {
    setOpen(false);
    action();
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Abrir menú"
        aria-expanded={open}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900/70 text-slate-400 ring-1 ring-white/10 transition-all duration-200 hover:text-slate-200 hover:ring-white/20 active:scale-90"
      >
        {/* Hamburguesa */}
        <svg {...ICON_PROPS}>
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {open && (
        <>
          {/* Telón invisible: cerrar tocando fuera. */}
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-30 cursor-default"
          />
          <div className="absolute right-0 top-12 z-40 flex w-52 animate-fade-in flex-col gap-0.5 rounded-2xl bg-slate-900 p-1.5 shadow-xl shadow-black/40 ring-1 ring-white/10">
            <MenuItem
              label={theme === "dark" ? "Modo claro" : "Modo oscuro"}
              onClick={() => choose(onToggleTheme)}
              icon={
                theme === "dark" ? (
                  // Sol: invita al modo claro.
                  <svg {...ICON_PROPS}>
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                  </svg>
                ) : (
                  // Luna: invita al modo oscuro.
                  <svg {...ICON_PROPS}>
                    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                  </svg>
                )
              }
            />
            <MenuItem
              label="Ajustes"
              onClick={() => choose(onOpenSettings)}
              icon={
                // Engranaje
                <svg {...ICON_PROPS}>
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
                </svg>
              }
            />
          </div>
        </>
      )}
    </div>
  );
}
