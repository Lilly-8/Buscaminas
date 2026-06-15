import type { ReactNode } from "react";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Modal estilo app nativa: telón difuminado y hoja que emerge desde el
 * borde inferior, con asa de arrastre y padding para la safe area.
 */
export function BottomSheet({ open, onClose, children }: BottomSheetProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button
        type="button"
        aria-label="Cerrar"
        onClick={onClose}
        className="absolute inset-0 animate-fade-in cursor-default bg-black/60 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative max-h-[88vh] w-full max-w-md animate-sheet-up overflow-y-auto overscroll-contain rounded-t-3xl bg-slate-900 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl shadow-black/60 ring-1 ring-white/10"
      >
        <div className="mx-auto mb-5 h-1.5 w-10 rounded-full bg-slate-700" />
        {children}
      </div>
    </div>
  );
}
