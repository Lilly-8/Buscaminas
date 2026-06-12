import { useState, type ReactNode } from "react";

const STORAGE_KEY = "minesweeper-academy-onboarded";

function alreadyOnboarded(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

/** Mini casilla decorativa para ilustrar los gestos. */
function DemoCell({
  children,
  revealed = false,
}: {
  children?: ReactNode;
  revealed?: boolean;
}) {
  return (
    <span
      className={`flex h-12 w-12 items-center justify-center rounded-xl text-base font-semibold ${
        revealed
          ? "bg-slate-800/60 ring-1 ring-inset ring-white/5"
          : "bg-slate-700/70 shadow-sm shadow-black/30 ring-1 ring-inset ring-white/5"
      }`}
    >
      {children}
    </span>
  );
}

const SLIDES: { title: string; text: string; visual: ReactNode }[] = [
  {
    title: "Toca para revelar",
    text: "Un toque abre la casilla. El primer toque de cada partida nunca es una mina, y las zonas vacías se abren solas en cascada.",
    visual: (
      <div className="flex gap-2">
        <DemoCell />
        <DemoCell revealed>
          <span className="text-sky-300/90">1</span>
        </DemoCell>
        <DemoCell revealed>
          <span className="text-emerald-300/90">2</span>
        </DemoCell>
      </div>
    ),
  },
  {
    title: "Mantén pulsado para bandera",
    text: "Un toque largo marca una mina sospechosa con bandera (sentirás una vibración). También puedes activar el modo bandera bajo el tablero para marcar con toques normales.",
    visual: (
      <div className="flex gap-2">
        <DemoCell>
          <span className="text-amber-300/90">⚑</span>
        </DemoCell>
        <DemoCell />
        <DemoCell>
          <span className="text-amber-300/90">⚑</span>
        </DemoCell>
      </div>
    ),
  },
  {
    title: "Aprende de cada partida",
    text: "Toca un número para ver qué vigila, pulsa la bombilla cuando te atasques y, si explotas, el análisis post-mortem te explicará por qué. Aquí perder también enseña.",
    visual: (
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-400 text-slate-950 shadow-lg shadow-sky-500/30">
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
        </span>
        <DemoCell revealed>
          <span className="text-violet-300/90">2</span>
        </DemoCell>
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-400/15 ring-1 ring-inset ring-rose-400/30">
          <span className="h-3 w-3 rounded-full bg-rose-300 shadow-[0_0_10px_2px] shadow-rose-400/40" />
        </span>
      </div>
    ),
  },
];

/** Tutorial de primer arranque: tres pantallas y no vuelve a aparecer. */
export function Onboarding() {
  const [visible, setVisible] = useState(() => !alreadyOnboarded());
  const [step, setStep] = useState(0);

  if (!visible) return null;

  const finish = () => {
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Sin almacenamiento: se mostrará de nuevo la próxima vez.
    }
    setVisible(false);
  };

  const slide = SLIDES[step];
  const isLast = step === SLIDES.length - 1;

  return (
    <div className="fixed inset-0 z-60 flex flex-col items-center justify-center gap-8 bg-linear-to-b from-slate-950 to-slate-900 px-8 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))]">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
        Minesweeper{" "}
        <span className="bg-linear-to-r from-sky-300 to-violet-300 bg-clip-text text-transparent">
          Academy
        </span>
      </h1>

      {/* key reinicia la animación de entrada en cada paso. */}
      <div
        key={step}
        className="flex w-full max-w-sm animate-slide-up flex-col items-center gap-5 text-center"
      >
        {slide.visual}
        <h2 className="text-lg font-semibold text-slate-100">{slide.title}</h2>
        <p className="text-sm leading-relaxed text-slate-400">{slide.text}</p>
      </div>

      <div className="flex items-center gap-2">
        {SLIDES.map((_, i) => (
          <span
            key={i}
            className={`h-2 rounded-full transition-all duration-200 ${
              i === step ? "w-6 bg-slate-200" : "w-2 bg-slate-700"
            }`}
          />
        ))}
      </div>

      <div className="flex w-full max-w-sm flex-col gap-2">
        <button
          type="button"
          onClick={() => (isLast ? finish() : setStep((s) => s + 1))}
          className="h-12 w-full rounded-full bg-slate-100 text-sm font-medium text-slate-900 transition-all duration-200 hover:bg-white active:scale-[0.98]"
        >
          {isLast ? "¡A jugar!" : "Siguiente"}
        </button>
        {!isLast && (
          <button
            type="button"
            onClick={finish}
            className="h-12 w-full rounded-full text-sm text-slate-500 transition-all duration-200 hover:text-slate-300 active:scale-[0.98]"
          >
            Saltar
          </button>
        )}
      </div>
    </div>
  );
}
