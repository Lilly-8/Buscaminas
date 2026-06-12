import { useEffect, useState } from "react";
import { Minesweeper } from "./components/Minesweeper";
import { Onboarding } from "./components/Onboarding";
import { StatsPanel } from "./components/StatsPanel";
import { TabBar, type Tab } from "./components/TabBar";
import { ThemeToggle } from "./components/ThemeToggle";
import { Training } from "./components/Training";
import { StatsProvider } from "./context/StatsContext";
import { applyTheme, loadTheme } from "./theme";

export default function App() {
  const [tab, setTab] = useState<Tab>("play");
  const [theme, setTheme] = useState(loadTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return (
    <StatsProvider>
      {/* Safe areas: respeta el notch arriba; abajo el espacio lo reserva
          el padding que deja sitio a la Tab Bar fija. */}
      <main className="min-h-dvh bg-linear-to-b from-slate-950 to-slate-900 px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-6">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-6">
          <header className="relative flex w-full flex-col items-center gap-1 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
              Minesweeper{" "}
              <span className="bg-linear-to-r from-sky-300 to-violet-300 bg-clip-text text-transparent">
                Academy
              </span>
            </h1>
            <p className="text-sm text-slate-500">
              Toca para revelar · mantén pulsado para bandera
            </p>
            <div className="absolute right-0 top-0">
              <ThemeToggle
                theme={theme}
                onToggle={() =>
                  setTheme((t) => (t === "dark" ? "light" : "dark"))
                }
              />
            </div>
          </header>

          {/* Las vistas permanecen montadas para no perder la partida en curso. */}
          <div className={tab === "play" ? "w-full" : "hidden"}>
            <Minesweeper />
          </div>
          <div className={tab === "training" ? "w-full" : "hidden"}>
            <Training />
          </div>
          <div
            className={
              tab === "stats" ? "flex w-full justify-center" : "hidden"
            }
          >
            <StatsPanel />
          </div>
        </div>
      </main>

      <TabBar active={tab} onChange={setTab} />
      <Onboarding />
    </StatsProvider>
  );
}
