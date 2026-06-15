import { useEffect } from "react";

/**
 * Mantiene la pantalla encendida mientras `active` sea true (p. ej. durante
 * una partida en curso), para que no se apague en mitad de una deducción
 * larga. Usa la Screen Wake Lock API, disponible en el WebView de Android;
 * donde no exista, el efecto no hace nada y la pantalla se comporta normal.
 *
 * Android suelta el bloqueo al pasar la app a segundo plano, así que se
 * vuelve a pedir al regresar a primer plano.
 */

interface WakeLockSentinelLike {
  release(): Promise<void>;
}

interface WakeLockLike {
  request(type: "screen"): Promise<WakeLockSentinelLike>;
}

function getWakeLock(): WakeLockLike | undefined {
  return (navigator as Navigator & { wakeLock?: WakeLockLike }).wakeLock;
}

export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const wakeLock = getWakeLock();
    if (!wakeLock) return;

    let sentinel: WakeLockSentinelLike | null = null;
    let cancelled = false;

    const request = async () => {
      try {
        const next = await wakeLock.request("screen");
        if (cancelled) {
          next.release().catch(() => {});
        } else {
          sentinel = next;
        }
      } catch {
        // Bloqueo denegado (sin foco, batería baja…): no es crítico.
      }
    };

    const onVisibility = () => {
      if (!cancelled && document.visibilityState === "visible") request();
    };

    request();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      sentinel?.release().catch(() => {});
    };
  }, [active]);
}
