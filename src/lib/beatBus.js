/**
 * Puente mínimo entre la música y los fuegos artificiales.
 *
 * SoundToggle detecta los golpes rítmicos con un AnalyserNode y llama a
 * emitBeat(). FireworksCanvas se suscribe y lanza una explosión por beat.
 * No pasa por el estado de React: así App no se vuelve a renderizar con cada
 * golpe de la canción.
 */
const listeners = new Set();

export function subscribeToBeats(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function emitBeat(strength = 0.6) {
  const safeStrength = Math.min(1, Math.max(0, Number(strength) || 0));
  const detail = { strength: safeStrength };

  listeners.forEach((listener) => {
    try {
      listener(detail);
    } catch {
      // Un fallo aislado de un consumidor no debe detener la música.
    }
  });

  if (typeof window !== 'undefined') {
    // Evento DOM opcional para integraciones y pruebas; no es necesario para
    // que los fuegos funcionen.
    window.dispatchEvent(
      new CustomEvent('ano-nuevo:beat', { detail }),
    );
  }
}
