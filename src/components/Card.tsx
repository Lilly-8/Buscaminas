import type { ReactNode } from "react";

export type CardTone = "sky" | "violet" | "rose" | "emerald" | "slate";

export const CARD_TONES: Record<CardTone, string> = {
  sky: "ring-sky-300/20 [&>span]:bg-sky-300/10 [&>span]:text-sky-300",
  violet: "ring-violet-300/20 [&>span]:bg-violet-300/10 [&>span]:text-violet-300",
  rose: "ring-rose-300/20 [&>span]:bg-rose-300/10 [&>span]:text-rose-300",
  emerald:
    "ring-emerald-300/20 [&>span]:bg-emerald-300/10 [&>span]:text-emerald-300",
  slate: "ring-white/5 [&>span]:bg-slate-700/50 [&>span]:text-slate-400",
};

export function Card({
  tone,
  label,
  children,
}: {
  tone: CardTone;
  label: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`animate-panel-in flex flex-col items-start gap-3 rounded-2xl bg-slate-900/80 p-5 shadow-xl shadow-black/40 ring-1 backdrop-blur ${CARD_TONES[tone]}`}
    >
      <span className="rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-widest">
        {label}
      </span>
      {children}
    </div>
  );
}
