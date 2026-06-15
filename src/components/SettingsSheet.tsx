import { useRef, useState } from "react";
import { useSettings } from "../context/SettingsContext";
import { applyBackup, copyBackup, downloadBackup } from "../game/backup";
import { BottomSheet } from "./BottomSheet";

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center gap-4 rounded-2xl bg-slate-800/40 p-4 text-left ring-1 ring-white/5 transition-all duration-200 hover:bg-slate-800/70 active:scale-[0.99]"
    >
      <span className="flex flex-1 flex-col gap-0.5">
        <span className="text-sm font-medium text-slate-200">{label}</span>
        <span className="text-xs leading-relaxed text-slate-500">
          {description}
        </span>
      </span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full ring-1 ring-inset transition-colors duration-200 ${
          checked ? "bg-sky-400/80 ring-sky-300/40" : "bg-slate-700 ring-white/10"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-slate-100 shadow-sm shadow-black/30 transition-all duration-200 ${
            checked ? "left-[1.375rem]" : "left-0.5"
          }`}
        />
      </span>
    </button>
  );
}

const SECONDARY_BUTTON =
  "h-11 flex-1 rounded-2xl bg-slate-800/40 text-sm font-medium text-slate-200 ring-1 ring-white/5 transition-all duration-200 hover:bg-slate-800/70 active:scale-[0.98]";

/** Respaldo del progreso: descargar/copiar e importar desde un archivo. */
function DataSection() {
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(
    null,
  );
  const fileInput = useRef<HTMLInputElement>(null);

  const handleCopy = async () => {
    const ok = await copyBackup();
    setStatus(
      ok
        ? { kind: "ok", text: "Respaldo copiado al portapapeles." }
        : { kind: "error", text: "No se pudo copiar. Usa «Descargar»." },
    );
  };

  const handleFile = async (file: File) => {
    const text = await file.text();
    const result = applyBackup(text);
    if (!result.ok) {
      setStatus({ kind: "error", text: result.error ?? "No se pudo importar." });
      return;
    }
    setStatus({ kind: "ok", text: "Progreso restaurado. Recargando…" });
    // Recargar para que estadísticas, ajustes y partida se relean de cero.
    setTimeout(() => window.location.reload(), 700);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-sm font-medium text-slate-200">Respaldo del progreso</h3>
        <p className="text-xs leading-relaxed text-slate-500">
          Tus estadísticas, ajustes y partida viven solo en este dispositivo.
          Guarda un respaldo para no perderlos si reinstalas o cambias de
          teléfono.
        </p>
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={downloadBackup} className={SECONDARY_BUTTON}>
          Descargar
        </button>
        <button type="button" onClick={handleCopy} className={SECONDARY_BUTTON}>
          Copiar
        </button>
      </div>

      <button
        type="button"
        onClick={() => fileInput.current?.click()}
        className={SECONDARY_BUTTON}
      >
        Importar respaldo…
      </button>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          // Permite reimportar el mismo archivo dos veces seguidas.
          e.target.value = "";
          if (!file) return;
          if (
            window.confirm(
              "Importar reemplazará tu progreso actual por el del respaldo. ¿Continuar?",
            )
          ) {
            void handleFile(file);
          }
        }}
      />

      {status && (
        <p
          className={`text-center text-xs ${
            status.kind === "ok" ? "text-emerald-300" : "text-rose-300"
          }`}
        >
          {status.text}
        </p>
      )}
    </div>
  );
}

/** Preferencias de juego, persistidas en el dispositivo. */
export function SettingsSheet({ open, onClose }: SettingsSheetProps) {
  const { settings, update } = useSettings();

  return (
    <BottomSheet open={open} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <h2 className="text-center text-lg font-semibold text-slate-100">
          Ajustes
        </h2>

        <div className="flex flex-col gap-2">
          <ToggleRow
            label="Tableros sin adivinanzas"
            description="Genera tableros resolubles al 100 % con lógica, sin momentos de moneda al aire. Se aplica a partir de la siguiente partida; en tableros grandes el primer toque puede tardar un instante."
            checked={settings.guessFree}
            onChange={(guessFree) => update({ guessFree })}
          />
          <ToggleRow
            label="Animación de cascada"
            description="La ola que recorre el tablero al abrirse en cadena. Desactívala para revelar al instante."
            checked={settings.revealWave}
            onChange={(revealWave) => update({ revealWave })}
          />
          <ToggleRow
            label="Vibración"
            description="Respuesta háptica al revelar, poner bandera, ganar o explotar. En iPhone el navegador no permite vibrar."
            checked={settings.haptics}
            onChange={(haptics) => update({ haptics })}
          />
        </div>

        <div className="h-px bg-white/5" />

        <DataSection />

        <button
          type="button"
          onClick={onClose}
          className="h-12 w-full rounded-full bg-slate-100 text-sm font-medium text-slate-900 transition-all duration-200 hover:bg-white active:scale-[0.98]"
        >
          Listo
        </button>
      </div>
    </BottomSheet>
  );
}
