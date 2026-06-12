import type { LossVerdict, PostMortem } from "../game/tutor";
import { BottomSheet } from "./BottomSheet";

interface PostMortemSheetProps {
  postMortem: PostMortem | null;
  open: boolean;
  /** Cierra la hoja dejando el tablero congelado para examinarlo. */
  onClose: () => void;
  onReset: () => void;
}

const VERDICT_META: Record<LossVerdict, { label: string; chip: string }> = {
  "wrong-flag": {
    label: "Bandera traicionera",
    chip: "bg-amber-300/10 text-amber-300 ring-amber-300/20",
  },
  "deducible-mine": {
    label: "Era deducible",
    chip: "bg-rose-300/10 text-rose-300 ring-rose-300/20",
  },
  "risky-guess": {
    label: "Apuesta arriesgada",
    chip: "bg-violet-300/10 text-violet-300 ring-violet-300/20",
  },
  "blind-guess": {
    label: "Salto a ciegas",
    chip: "bg-sky-300/10 text-sky-300 ring-sky-300/20",
  },
};

/** Análisis matemático de la derrota, presentado como hoja inferior. */
export function PostMortemSheet({
  postMortem,
  open,
  onClose,
  onReset,
}: PostMortemSheetProps) {
  if (!postMortem) return null;
  const verdict = VERDICT_META[postMortem.verdict];

  return (
    <BottomSheet open={open} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-400/15 ring-1 ring-rose-400/30">
            <span className="h-4 w-4 rounded-full bg-rose-300 shadow-[0_0_14px_3px] shadow-rose-400/50" />
          </span>
          <h2 className="text-lg font-semibold text-slate-100">Explotó</h2>
          <span
            className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-widest ring-1 ${verdict.chip}`}
          >
            {verdict.label}
          </span>
        </div>

        <p className="text-sm leading-relaxed text-slate-300">
          {postMortem.message}
        </p>

        <p className="text-xs leading-relaxed text-slate-500">
          {postMortem.hadSafeAlternative
            ? "Dato extra: en ese momento existía al menos una jugada 100 % deducible en otra zona del tablero."
            : "Eso sí: no había ninguna jugada 100 % segura disponible. A veces, arriesgar es lo correcto."}
        </p>

        <div className="mt-1 flex flex-col gap-2">
          <button
            type="button"
            onClick={onReset}
            className="h-12 w-full rounded-full bg-slate-100 text-sm font-medium text-slate-900 transition-all duration-200 hover:bg-white active:scale-[0.98]"
          >
            Aplicar la lección
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-12 w-full rounded-full text-sm text-slate-400 ring-1 ring-white/10 transition-all duration-200 hover:bg-slate-800/60 hover:text-slate-200 active:scale-[0.98]"
          >
            Examinar el tablero
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
