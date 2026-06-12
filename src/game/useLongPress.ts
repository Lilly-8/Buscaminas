import { useMemo, useRef } from "react";
import type {
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react";

export interface LongPressHandlers {
  onPointerDown: (e: ReactPointerEvent) => void;
  onPointerMove: (e: ReactPointerEvent) => void;
  onPointerUp: (e: ReactPointerEvent) => void;
  onPointerLeave: () => void;
  onPointerCancel: () => void;
  onContextMenu: (e: ReactMouseEvent) => void;
}

interface LongPressOptions {
  onTap: () => void;
  onLongPress: () => void;
  /** Milisegundos de pulsación sostenida para disparar el long press. */
  delay?: number;
  /** Píxeles de movimiento permitidos antes de cancelar (scroll/arrastre). */
  moveThreshold?: number;
}

/**
 * Distingue "tap" de "tap largo" usando Pointer Events, para que funcione
 * igual con dedo, stylus o ratón. En escritorio, el clic derecho equivale
 * al tap largo (poner bandera).
 */
export function useLongPress(options: LongPressOptions): LongPressHandlers {
  // Ref siempre actualizada: los handlers son estables pero ven los
  // callbacks más recientes sin recrearse en cada render.
  const opts = useRef(options);
  opts.current = options;

  const timer = useRef<number | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const longPressFired = useRef(false);
  const pressActive = useRef(false);
  const lastPointerType = useRef("touch");

  return useMemo<LongPressHandlers>(() => {
    const cancelTimer = () => {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
    };

    const abortPress = () => {
      cancelTimer();
      pressActive.current = false;
    };

    return {
      onPointerDown(e) {
        lastPointerType.current = e.pointerType;
        // El botón secundario del ratón se gestiona en onContextMenu.
        if (e.pointerType === "mouse" && e.button !== 0) return;

        pressActive.current = true;
        longPressFired.current = false;
        origin.current = { x: e.clientX, y: e.clientY };

        cancelTimer();
        timer.current = window.setTimeout(() => {
          timer.current = null;
          longPressFired.current = true;
          // La háptica la pone quien recibe onLongPress, según la acción.
          opts.current.onLongPress();
        }, opts.current.delay ?? 350);
      },

      onPointerMove(e) {
        if (!pressActive.current) return;
        const dx = e.clientX - origin.current.x;
        const dy = e.clientY - origin.current.y;
        const threshold = opts.current.moveThreshold ?? 12;
        // El dedo se desplazó: era un scroll, no una pulsación.
        if (dx * dx + dy * dy > threshold * threshold) abortPress();
      },

      onPointerUp() {
        if (!pressActive.current) return;
        cancelTimer();
        pressActive.current = false;
        if (!longPressFired.current) opts.current.onTap();
      },

      onPointerLeave: abortPress,
      onPointerCancel: abortPress,

      onContextMenu(e) {
        // Evita el menú contextual del long press nativo (Android/iOS)
        // y convierte el clic derecho de escritorio en "poner bandera".
        e.preventDefault();
        if (lastPointerType.current === "mouse") opts.current.onLongPress();
      },
    };
  }, []);
}
