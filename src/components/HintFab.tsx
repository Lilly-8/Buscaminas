interface HintFabProps {
  onClick: () => void;
}

/**
 * Botón flotante de pista: una bombilla siempre al alcance del pulgar,
 * flotando por encima de la Tab Bar inferior.
 */
export function HintFab({ onClick }: HintFabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Pedir una pista"
      className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-sky-400 text-slate-950 shadow-xl shadow-sky-500/30 ring-1 ring-white/20 transition-all duration-200 hover:bg-sky-300 hover:shadow-sky-400/40 active:scale-90"
    >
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
        <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1.3.5 2.6 1.5 3.5.7.8 1.3 1.5 1.5 2.5" />
        <path d="M9 18h6" />
        <path d="M10 22h4" />
      </svg>
    </button>
  );
}
