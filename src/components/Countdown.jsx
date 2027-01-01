import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  getCountdownParts,
  getNewYearTarget,
  padCountdownValue,
} from '../lib/newYear.js';
import { motionTokens, springs } from '../lib/motion.js';
import { Icon } from './Icons.jsx';

const TICK_INTERVAL_MS = 200;
const DEADLINE_BUFFER_MS = 20;
const MAX_TIMEOUT_MS = 2_000_000_000;
const dateFormatter = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/**
 * Cuenta regresiva real hacia el próximo 1 de enero a las 00:00 (hora local).
 *
 * - Un intervalo ligero mantiene los dígitos al día.
 * - Un temporizador encadenado despierta justo al cruzar la medianoche (incluso
 *   si faltan más de 24 días, que es el límite de setTimeout).
 * - `onMidnight(year)` se llama una sola vez por objetivo.
 * - Justo después de disparar la celebración, el objetivo avanza al siguiente
 *   1 de enero. Si la página se abre ya pasada la medianoche, no hay popup
 *   automático ni ceros congelados: se muestra directamente la cuenta al
 *   próximo año.
 * - «Revivir medianoche» delega en `onReplay` para que App relance fuegos,
 *   campana y confirmación sin tocar la hora real.
 */
export function Countdown({ onMidnight, onReplay }) {
  const reduceMotion = useReducedMotion();
  const [target, setTarget] = useState(() => getNewYearTarget());
  const [now, setNow] = useState(() => Date.now());
  const firedRef = useRef(false);
  const onMidnightRef = useRef(onMidnight);

  useEffect(() => {
    onMidnightRef.current = onMidnight;
  }, [onMidnight]);

  // Reloj visible: cinco actualizaciones por segundo son suficientes para que
  // el cambio de segundo se sienta inmediato sin trabajar de más.
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const interval = window.setInterval(tick, TICK_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, []);

  // Temporizador de precisión para el cambio de fecha. Se reprograma en tramos
  // seguros para no desbordar el entero de setTimeout cuando falta mucho.
  useEffect(() => {
    let cancelled = false;
    let deadlineTimer = 0;

    const scheduleDeadline = () => {
      const remaining = target.getTime() - Date.now();
      if (remaining <= 0) {
        setNow(Date.now());
        return;
      }

      const delay =
        remaining <= MAX_TIMEOUT_MS
          ? remaining + DEADLINE_BUFFER_MS
          : MAX_TIMEOUT_MS;

      deadlineTimer = window.setTimeout(() => {
        if (cancelled) return;
        const left = target.getTime() - Date.now();
        if (left <= 0) {
          setNow(Date.now());
        } else {
          scheduleDeadline();
        }
      }, delay);
    };

    scheduleDeadline();
    return () => {
      cancelled = true;
      window.clearTimeout(deadlineTimer);
    };
  }, [target]);

  const remainingMs = Math.max(0, target.getTime() - now);
  const parts = getCountdownParts(remainingMs);
  const targetYear = target.getFullYear();
  const isMidnight = parts.isMidnight;

  useEffect(() => {
    if (isMidnight && !firedRef.current) {
      firedRef.current = true;
      onMidnightRef.current?.(targetYear);

      // La fiesta ya se disparó. Pasamos la cuenta al siguiente 1 de enero
      // para que la franja nunca se quede mostrando 00 días / 00:00:00.
      const nextTarget = getNewYearTarget(Date.now() + 1_000);
      setTarget(nextTarget);
      firedRef.current = false;
    }
  }, [isMidnight, targetYear]);

  const accessibleSummary = isMidnight
    ? `El ${targetYear} ya comenzó.`
    : `Faltan ${parts.days} días, ${parts.hours} horas, ${parts.minutes} minutos y ${parts.seconds} segundos para el 1 de enero de ${targetYear}.`;

  return (
    <motion.article
      animate={{ opacity: 1, y: 0 }}
      aria-labelledby="countdown-title"
      className="countdown"
      initial={
        reduceMotion
          ? { opacity: 0 }
          : { opacity: 0, y: motionTokens.distance.lg }
      }
      transition={{
        ...springs.gentle,
        delay: motionTokens.delay * 2,
      }}
    >
      <header className="countdown__header">
        <div>
          <p className="countdown__kicker">
            <span aria-hidden="true" className="pulse-dot" />
            Cuenta atrás
          </p>
          <h2 className="countdown__title" id="countdown-title">
            {isMidnight ? `El ${targetYear} ya está aquí` : `Rumbo al ${targetYear}`}
          </h2>
        </div>
        <span className="countdown__status">
          {isMidnight ? 'Medianoche' : 'En directo'}
        </span>
      </header>

      <p className="countdown__date">
        <span aria-hidden="true" className="countdown__date-line" />
        <time dateTime={target.toISOString()}>
          {dateFormatter.format(target)}
        </time>
      </p>

      <div
        aria-atomic="true"
        aria-label={accessibleSummary}
        className="countdown__display"
        role="timer"
      >
        <div className="countdown__unit countdown__unit--days">
          <span className="countdown__value">
            {padCountdownValue(parts.days)}
          </span>
          <span className="countdown__label">días</span>
        </div>
        <div className="countdown__unit">
          <span className="countdown__value">
            {padCountdownValue(parts.hours)}
          </span>
          <span className="countdown__label">horas</span>
        </div>
        <div className="countdown__unit">
          <span className="countdown__value">
            {padCountdownValue(parts.minutes)}
          </span>
          <span className="countdown__label">min</span>
        </div>
        <div className="countdown__unit">
          <span className="countdown__value">
            {padCountdownValue(parts.seconds)}
          </span>
          <span className="countdown__label">seg</span>
        </div>
      </div>

      <div className="countdown__footer">
        <p className="countdown__message">
          {isMidnight
            ? 'Que no se apague la música ni las ganas de abrazar.'
            : 'Cada segundo nos acerca a la mesa, al abrazo y al brindis.'}
        </p>
        <button
          className="button button--gold countdown__replay"
          onClick={() => onReplay?.()}
          type="button"
        >
          <Icon name="sparkles" size={18} />
          Revivir medianoche
        </button>
      </div>
    </motion.article>
  );
}
