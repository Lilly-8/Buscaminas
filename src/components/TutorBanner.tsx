import type { ReactNode } from "react";
import type { Hint } from "../game/tutor";
import { CARD_TONES, type CardTone } from "./Card";

export interface TutorFocusInfo {
  value: number;
  totalNeighbors: number;
  flagged: number;
}

interface TutorBannerProps {
  /** Número que el jugador está inspeccionando (modo tutorial). */
  focusInfo: TutorFocusInfo | null;
  /** Pista activa solicitada con el botón flotante. */
  hint: Hint | null;
  idleText: string;
}

function Banner({
  tone,
  label,
  contentKey,
  children,
}: {
  tone: CardTone;
  label: string;
  /** Cambiar la key re-monta el banner y relanza la animación de entrada. */
  contentKey: string;
  children: ReactNode;
}) {
  return (
    <div
      key={contentKey}
      className={`animate-slide-up flex w-full max-w-md flex-col items-start gap-2 rounded-2xl bg-slate-900/80 px-4 py-3.5 shadow-xl shadow-black/40 ring-1 backdrop-blur ${CARD_TONES[tone]}`}
    >
      <span className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest">
        {label}
      </span>
      {children}
    </div>
  );
}

/**
 * Card educativa anclada bajo el tablero, en la zona donde descansan los
 * pulgares. Prioridad: inspección de un número > pista > texto de reposo.
 */
export function TutorBanner({ focusInfo, hint, idleText }: TutorBannerProps) {
  if (focusInfo) {
    return (
      <Banner
        tone="violet"
        label="Tutor"
        contentKey={`focus-${focusInfo.value}-${focusInfo.totalNeighbors}-${focusInfo.flagged}`}
      >
        <p className="text-sm leading-relaxed text-slate-300">
          Este <strong className="text-violet-300">{focusInfo.value}</strong>{" "}
          significa que exactamente {focusInfo.value} de las{" "}
          {focusInfo.totalNeighbors} casillas iluminadas a su alrededor{" "}
          {focusInfo.value === 1 ? "contiene una mina" : "contienen una mina"}.
        </p>
        {focusInfo.flagged > 0 && (
          <p className="text-xs leading-relaxed text-slate-500">
            Ya has marcado {focusInfo.flagged} con bandera:{" "}
            {focusInfo.value - focusInfo.flagged === 0
              ? "si acertaste, el resto es terreno seguro."
              : `queda${focusInfo.value - focusInfo.flagged === 1 ? "" : "n"} ${focusInfo.value - focusInfo.flagged} por localizar.`}
          </p>
        )}
      </Banner>
    );
  }

  if (hint) {
    return (
      <Banner tone="sky" label="Pista" contentKey={`hint-${hint.message}`}>
        <p className="text-sm leading-relaxed text-slate-300">{hint.message}</p>
        {hint.kind !== "none" && (
          <p className="text-xs leading-relaxed text-slate-500">
            No te lo resuelvo: razónalo con las casillas que pulsan en el
            tablero y la respuesta será tuya.
          </p>
        )}
      </Banner>
    );
  }

  return (
    <Banner tone="slate" label="Academia" contentKey="idle">
      <p className="text-sm leading-relaxed text-slate-400">{idleText}</p>
    </Banner>
  );
}
