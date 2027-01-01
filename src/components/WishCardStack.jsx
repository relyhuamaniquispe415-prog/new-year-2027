import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from 'motion/react';
import { motionTokens, springs } from '../lib/motion.js';
import { Icon } from './Icons.jsx';

const SWIPE_DISTANCE = 64;
const SWIPE_VELOCITY = 420;
const OPPOSITE_VELOCITY = 120;
const CONFETTI_COUNT = 22;
const CONFETTI_BASE_COLORS = ['#ffd166', '#fff8e8', '#63e6d5', '#ff897d'];

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function buildConfetti(accent, id) {
  const palette = [accent, ...CONFETTI_BASE_COLORS];

  return {
    id,
    pieces: Array.from({ length: CONFETTI_COUNT }, (_, index) => {
      const angle = randomBetween(-Math.PI * 0.9, -Math.PI * 0.1);
      const distance = randomBetween(105, 275);
      const rise = randomBetween(-190, -70);
      return {
        id: index,
        x: Math.cos(angle) * distance,
        rise,
        fall: rise + randomBetween(230, 350),
        rotate: randomBetween(-240, 240),
        scale: randomBetween(0.65, 1.15),
        size: index % 4 === 0 ? randomBetween(7, 10) : randomBetween(5, 8),
        round: index % 3 === 0,
        color: palette[index % palette.length],
        duration:
          motionTokens.duration.slow +
          (index % 4) * motionTokens.duration.instant * 2,
      };
    }),
  };
}

const cardVariants = {
  enter: (direction) => ({
    x:
      direction >= 0
        ? motionTokens.distance.card
        : -motionTokens.distance.card,
    opacity: 0,
    scale: motionTokens.scale.subtle,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: springs.gentle,
  },
  exit: (direction) => ({
    x:
      direction >= 0
        ? -motionTokens.distance.card
        : motionTokens.distance.card,
    opacity: 0,
    scale: motionTokens.scale.subtle,
    transition: {
      duration: motionTokens.duration.fast,
      ease: motionTokens.easing.sharp,
    },
  }),
};

// Con movimiento reducido la tarjeta solo se desvanece (≤ 0,2 s); no se
// desplaza ni escala. MotionConfig también desactiva transforms, pero así la
// transición de opacidad tampoco usa un resorte largo.
const reducedCardVariants = {
  enter: { opacity: 0 },
  center: {
    opacity: 1,
    transition: {
      duration: motionTokens.duration.fast,
      ease: motionTokens.easing.smooth,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: motionTokens.duration.fast,
      ease: motionTokens.easing.smooth,
    },
  },
};

/**
 * Mazo de dedicatorias arrastrable.
 *
 * Se puede avanzar de tres maneras (nunca solo con arrastrar):
 * 1. Arrastrando la tarjeta hacia los lados con gesto físico y umbral explícito.
 * 2. Pulsando los botones anterior/siguiente.
 * 3. Con las flechas izquierda/derecha cuando la tarjeta tiene el foco.
 *
 * Cada avance lanza una reacción de confeti. Si el usuario prefiere movimiento
 * reducido, el drag y el confeti se desactivan y los botones siguen funcionando.
 */
export function WishCardStack({ messages = [] }) {
  const reduceMotion = useReducedMotion();
  const cards = Array.isArray(messages) ? messages : [];
  const total = cards.length;
  const [[page, direction], setPage] = useState([0, 0]);
  const [burst, setBurst] = useState(null);
  const burstIdRef = useRef(0);

  const currentIndex = total > 0 ? ((page % total) + total) % total : 0;
  const active = total > 0 ? cards[currentIndex] : null;
  const canSlide = total > 1;
  const dragEnabled = canSlide && !reduceMotion;

  const goTo = (step) => {
    if (!canSlide || step === 0) return;

    const nextIndex = (currentIndex + step + total) % total;
    setPage(([current]) => [(current + step + total) % total, step]);

    if (!reduceMotion) {
      burstIdRef.current += 1;
      setBurst(
        buildConfetti(cards[nextIndex].accent || '#ffd166', burstIdRef.current),
      );
    }
  };

  // Las piezas de confeti se limpian solas cuando terminan de caer.
  useEffect(() => {
    if (!burst) return undefined;
    const timeout = window.setTimeout(() => {
      setBurst((current) => (current?.id === burst.id ? null : current));
    }, 1_450);
    return () => window.clearTimeout(timeout);
  }, [burst]);

  if (!active) {
    return (
      <div className="wish-stack wish-stack--empty">
        <Icon name="heart" size={28} />
        <p>Pronto habrá palabras para brindar.</p>
      </div>
    );
  }

  const handleDragEnd = (_event, info) => {
    const wantsNext =
      (info.offset.x <= -SWIPE_DISTANCE &&
        info.velocity.x <= OPPOSITE_VELOCITY) ||
      info.velocity.x <= -SWIPE_VELOCITY;
    const wantsPrevious =
      (info.offset.x >= SWIPE_DISTANCE &&
        info.velocity.x >= -OPPOSITE_VELOCITY) ||
      info.velocity.x >= SWIPE_VELOCITY;

    if (wantsNext && !wantsPrevious) {
      goTo(1);
    } else if (wantsPrevious && !wantsNext) {
      goTo(-1);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(1);
    }
  };

  const numberLabel = `${String(currentIndex + 1).padStart(2, '0')} / ${String(
    total,
  ).padStart(2, '0')}`;

  return (
    <div className="wish-stack">
      <div className="wish-stack__deck">
        <div
          aria-hidden="true"
          className="wish-stack__ghost wish-stack__ghost--far"
        />
        <div
          aria-hidden="true"
          className="wish-stack__ghost wish-stack__ghost--near"
        />

        <div aria-hidden="true" className="wish-stack__confetti">
          <AnimatePresence>
            {burst?.pieces.map((piece) => (
              <motion.span
                key={`${burst.id}-${piece.id}`}
                animate={{
                  x: [0, piece.x * 0.85, piece.x],
                  y: [0, piece.rise, piece.fall],
                  opacity: [1, 1, 0],
                  rotate: [0, piece.rotate * 0.55, piece.rotate],
                  scale: [0.35, piece.scale, piece.scale * 0.8],
                }}
                className="confetti-piece"
                exit={{ opacity: 0 }}
                initial={{
                  x: 0,
                  y: 0,
                  opacity: 1,
                  rotate: 0,
                  scale: 0.35,
                }}
                style={{
                  backgroundColor: piece.color,
                  borderRadius: piece.round ? '999px' : '2px',
                  height: piece.size,
                  width: piece.size,
                }}
                transition={{
                  duration: piece.duration,
                  ease: motionTokens.easing.confetti,
                  times: [0, 0.42, 1],
                }}
              />
            ))}
          </AnimatePresence>
        </div>

        <AnimatePresence custom={direction} initial={false} mode="wait">
          <motion.article
            key={active.id}
            aria-label={`${active.label}: ${active.name}`}
            className={`wish-card ${dragEnabled ? '' : 'wish-card--static'}`.trim()}
            custom={direction}
            drag={dragEnabled ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            dragMomentum={false}
            dragSnapToOrigin
            dragTransition={{
              bounceDamping: springs.release.damping,
              bounceStiffness: springs.release.stiffness,
              restDelta: springs.release.restDelta,
            }}
            exit="exit"
            initial="enter"
            animate="center"
            onDragEnd={handleDragEnd}
            onKeyDown={handleKeyDown}
            role="group"
            style={{ '--accent': active.accent || '#ffd166' }}
            tabIndex={0}
            variants={reduceMotion ? reducedCardVariants : cardVariants}
            whileDrag={
              reduceMotion
                ? undefined
                : { scale: motionTokens.scale.pop, cursor: 'grabbing' }
            }
          >
            <div className="wish-card__top">
              <span className="wish-card__label">{active.label}</span>
              <span className="wish-card__number">{numberLabel}</span>
            </div>

            <blockquote className="wish-card__quote">
              {active.message}
            </blockquote>

            <span aria-hidden="true" className="wish-card__mark">
              ”
            </span>

            <footer className="wish-card__footer">
              <span aria-hidden="true" className="wish-card__avatar">
                {active.initials ||
                  String(active.name || '?')
                    .trim()
                    .slice(0, 2)
                    .toUpperCase()}
              </span>
              <span className="wish-card__person">
                <span className="wish-card__name">{active.name}</span>
                <span className="wish-card__role">{active.relationship}</span>
              </span>
              <span aria-hidden="true" className="wish-card__heart">
                <Icon name="heart" size={18} />
              </span>
            </footer>
          </motion.article>
        </AnimatePresence>
      </div>

      <div className="wish-stack__controls">
        <p aria-hidden="true" className="wish-stack__counter">
          <span className="wish-stack__counter-current">
            {String(currentIndex + 1).padStart(2, '0')}
          </span>
          <span className="wish-stack__counter-divider">/</span>
          <span>{String(total).padStart(2, '0')}</span>
        </p>

        <div className="wish-stack__nav">
          <button
            aria-label="Dedicatoria anterior"
            className="icon-button wish-stack__arrow"
            disabled={!canSlide}
            onClick={() => goTo(-1)}
            type="button"
          >
            <Icon name="arrowLeft" size={20} />
          </button>
          <button
            aria-label="Siguiente dedicatoria"
            className="icon-button wish-stack__arrow wish-stack__arrow--next"
            disabled={!canSlide}
            onClick={() => goTo(1)}
            type="button"
          >
            <Icon name="arrowRight" size={20} />
          </button>
        </div>
      </div>

      <p aria-atomic="true" aria-live="polite" className="sr-only">
        Dedicatoria {currentIndex + 1} de {total}: {active.label}.
      </p>
    </div>
  );
}
