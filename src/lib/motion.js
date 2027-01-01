/**
 * Tokens compartidos por todas las animaciones con motion/react.
 *
 * Los componentes no inventan duraciones, distancias ni físicas de resorte:
 * parten de este vocabulario para que toda la experiencia se mueva igual.
 */
export const motionTokens = Object.freeze({
  duration: Object.freeze({
    instant: 0.08,
    fast: 0.18,
    normal: 0.35,
    slow: 0.6,
    crawl: 1,
  }),
  easing: Object.freeze({
    smooth: [0.22, 1, 0.36, 1],
    sharp: [0.4, 0, 0.2, 1],
    linear: [0, 0, 1, 1],
    confetti: [0.16, 0.84, 0.44, 1],
  }),
  distance: Object.freeze({
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 48,
    card: 220,
  }),
  scale: Object.freeze({
    subtle: 0.98,
    press: 0.95,
    pop: 1.04,
  }),
  stagger: 0.08,
  delay: 0.1,
});

export const springs = Object.freeze({
  snappy: Object.freeze({ type: 'spring', stiffness: 300, damping: 30 }),
  gentle: Object.freeze({ type: 'spring', stiffness: 120, damping: 14 }),
  bouncy: Object.freeze({ type: 'spring', stiffness: 400, damping: 10 }),
  instant: Object.freeze({ type: 'spring', stiffness: 600, damping: 35 }),
  release: Object.freeze({
    type: 'spring',
    stiffness: 200,
    damping: 20,
    restDelta: 0.001,
  }),
});
