const DAY_IN_SECONDS = 86_400;
const HOUR_IN_SECONDS = 3_600;
const MINUTE_IN_SECONDS = 60;

/**
 * Devuelve el próximo 1 de enero estrictamente futuro.
 *
 * - Del 2 de enero al 31 de diciembre: el 1 de enero del año siguiente.
 * - El propio 1 de enero (incluido el instante exacto de medianoche): el
 *   siguiente 1 de enero. Así la página nunca se queda clavada en 00:00:00
 *   cuando alguien la abre después de las doce.
 *
 * Al cruzar la medianoche con la página abierta, Countdown dispara la
 * celebración una sola vez y después vuelve a llamar a esta función para
 * empezar la cuenta del año siguiente.
 */
export function getNewYearTarget(timestamp = Date.now()) {
  const now = new Date(timestamp);
  const currentYear = now.getFullYear();
  const newYearOfCurrentYear = new Date(currentYear, 0, 1, 0, 0, 0, 0);

  if (now.getTime() < newYearOfCurrentYear.getTime()) {
    return newYearOfCurrentYear;
  }

  return new Date(currentYear + 1, 0, 1, 0, 0, 0, 0);
}

/**
 * Redondea hacia arriba los segundos restantes para no mostrar «00» antes de
 * tiempo durante el último segundo. En el instante exacto de medianoche todas
 * las unidades son cero.
 */
export function getCountdownParts(remainingMs) {
  const safeMs = Number.isFinite(remainingMs) ? Math.max(0, remainingMs) : 0;
  const totalSeconds = Math.ceil(safeMs / 1_000);

  return {
    days: Math.floor(totalSeconds / DAY_IN_SECONDS),
    hours: Math.floor((totalSeconds % DAY_IN_SECONDS) / HOUR_IN_SECONDS),
    minutes: Math.floor((totalSeconds % HOUR_IN_SECONDS) / MINUTE_IN_SECONDS),
    seconds: totalSeconds % MINUTE_IN_SECONDS,
    isMidnight: safeMs <= 0,
  };
}

export function padCountdownValue(value) {
  return String(Math.max(0, value)).padStart(2, '0');
}
