import type { ReactNode } from "react";

export type Tab = "play" | "training" | "stats";

interface TabBarProps {
  active: Tab;
  onChange: (tab: Tab) => void;
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  {
    id: "play",
    label: "Jugar",
    icon: (
      <Icon>
        <path d="m6 3 14 9-14 9V3z" />
      </Icon>
    ),
  },
  {
    id: "training",
    label: "Entrenamiento",
    icon: (
      <Icon>
        <path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z" />
      </Icon>
    ),
  },
  {
    id: "stats",
    label: "Estadísticas",
    icon: (
      <Icon>
        <line x1="6" y1="20" x2="6" y2="14" />
        <line x1="12" y1="20" x2="12" y2="6" />
        <line x1="18" y1="20" x2="18" y2="11" />
      </Icon>
    ),
  },
];

/**
 * Tab Bar fija al borde inferior, al estilo de las apps nativas:
 * icono + etiqueta, desenfoque de fondo y padding para la barra de gestos.
 */
export function TabBar({ active, onChange }: TabBarProps) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/5 bg-slate-950/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg">
      <div className="mx-auto flex max-w-md">
        {TABS.map((tab) => {
          const isActive = tab.id === active;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              aria-current={isActive ? "page" : undefined}
              className={`flex flex-1 flex-col items-center gap-1 pb-2 pt-2.5 transition-all duration-200 active:scale-95 ${
                isActive ? "text-sky-300" : "text-slate-500 hover:text-slate-300"
              }`}
            >
              <span
                className={`transition-transform duration-200 ${isActive ? "-translate-y-0.5 scale-110" : ""}`}
              >
                {tab.icon}
              </span>
              <span className="text-[10px] font-medium tracking-wide">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
