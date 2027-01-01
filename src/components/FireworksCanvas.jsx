import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { subscribeToBeats } from '../lib/beatBus.js';

const TAU = Math.PI * 2;
// Presupuesto de píxeles del lienzo: mantiene el degradado de estelas a 60 fps
// también en portátiles retina y monitores 4K, sin sacrificar el brillo.
const MAX_CANVAS_PIXELS = 4_000_000;

const GOLD_PALETTE = ['#ffd166', '#fff1bd', '#ffb347', '#fff8e8'];
const MIDNIGHT_PALETTES = [
  GOLD_PALETTE,
  ['#ffd166', '#ff897d', '#ff9bd2', '#fff8e8'],
  ['#63e6d5', '#7ec8ff', '#b8fff4', '#fff8e8'],
  ['#ffd166', '#b9f27c', '#fff1bd', '#ff9bd2'],
];
const AMBIENT_PALETTES = [
  ['#ffd166', '#fff1bd', '#ff897d'],
  ['#63e6d5', '#7ec8ff', '#b8fff4'],
  ['#ff897d', '#ff9bd2', '#ffd166'],
  ['#b9f27c', '#63e6d5', '#fff8e8'],
  ['#c5b3ff', '#7ec8ff', '#ff9bd2'],
];
const CLICK_PALETTES = [
  ['#ffd166', '#fff1bd', '#ff897d'],
  ['#63e6d5', '#b8fff4', '#7ec8ff'],
  ['#ff9bd2', '#ffd166', '#fff8e8'],
  ['#b9f27c', '#ffd166', '#63e6d5'],
];

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function hexToRgb(hex) {
  const clean = String(hex).replace('#', '');
  const expanded =
    clean.length === 3
      ? clean
          .split('')
          .map((character) => character + character)
          .join('')
      : clean;
  const numeric = Number.parseInt(expanded, 16);
  if (!Number.isFinite(numeric)) return '255, 209, 102';
  return `${(numeric >> 16) & 255}, ${(numeric >> 8) & 255}, ${numeric & 255}`;
}

/**
 * Cielo de fuegos artificiales en Canvas 2D.
 *
 * - Un estallido por cada clic/toque (sin bloquear la interacción de la página).
 * - Ráfagas ambientales suaves cuando hay movimiento permitido.
 * - `midnightSignal` dispara una secuencia dorada de varios segundos.
 * - Se pausa al ocultar la pestaña, limita el DPR y recicla partículas para
 *   mantener el trabajo por fotograma bajo control.
 * - Con `prefers-reduced-motion` se muestra una versión más suave (menos partículas), pero los fuegos siguen visibles.
 */
export function FireworksCanvas({ midnightSignal = 0 }) {
  const canvasRef = useRef(null);
  const controllerRef = useRef(null);
  const lastMidnightRef = useRef(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const context = canvas.getContext('2d');
    if (!context) return undefined;

    const compact = window.matchMedia('(max-width: 700px)').matches;
    const maxParticles = compact ? 650 : 1_400;
    const size = { width: window.innerWidth, height: window.innerHeight };

    const particles = [];
    const flashes = [];
    let ambientTimer = 0;
    let welcomeTimer = 0;
    let frameId = 0;
    let lastFrame = 0;
    let running = false;
    const midnightTimers = new Set();

    const resizeCanvas = () => {
      size.width = window.innerWidth;
      size.height = window.innerHeight;
      const preferredDpr = Math.min(
        window.devicePixelRatio || 1,
        compact ? 1.75 : 2,
      );
      const budgetDpr = Math.sqrt(
        MAX_CANVAS_PIXELS / Math.max(1, size.width * size.height),
      );
      const dpr = Math.max(0.35, Math.min(preferredDpr, budgetDpr));
      canvas.width = Math.max(1, Math.round(size.width * dpr));
      canvas.height = Math.max(1, Math.round(size.height * dpr));
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.lineCap = 'round';
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });

    const clearMidnightTimers = () => {
      midnightTimers.forEach((timer) => window.clearTimeout(timer));
      midnightTimers.clear();
    };

    const addFlash = (x, y, radius, color, life = 0.25) => {
      flashes.push({
        x,
        y,
        radius,
        color,
        rgb: hexToRgb(color),
        life,
        maxLife: life,
      });
    };

    /**
     * Crea una explosión. `ring` reparte las velocidades en un anillo; el resto
     * usa una distribución radial para lograr una peonía más orgánica.
     */
    const explode = (
      x,
      y,
      {
        count = 72,
        palette = GOLD_PALETTE,
        radius = 170,
        life = 1.6,
        gravity = 95,
        drag = 0.972,
        ring = false,
        trail = 3,
        sparkChance = 0.28,
      } = {},
    ) => {
      const amount = Math.max(
        10,
        Math.round(count * (compact ? 0.7 : 1) * (reduceMotion ? 0.42 : 1)),
      );
      const baseAngle = randomBetween(0, TAU);

      for (let index = 0; index < amount; index += 1) {
        const angle =
          baseAngle +
          (index / amount) * TAU +
          randomBetween(-0.11, 0.11);
        const speedFactor = ring
          ? randomBetween(0.9, 1.06)
          : 0.24 + 0.76 * Math.sqrt(Math.random());
        const speed = radius * speedFactor;
        const particleLife = life * randomBetween(0.78, 1.12);

        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: particleLife,
          maxLife: particleLife,
          size: randomBetween(1.1, 2.5) * (compact ? 0.92 : 1),
          color: pick(palette),
          gravity,
          drag,
          trail,
          spark: Math.random() < sparkChance,
          twinkle: randomBetween(0, TAU),
          twinkleSpeed: randomBetween(16, 28),
        });
      }

      if (particles.length > maxParticles) {
        particles.splice(0, particles.length - maxParticles);
      }

      addFlash(x, y, radius * 0.92, palette[0], 0.24);
      startLoop();
    };

    const drawFrame = (timestamp) => {
      frameId = 0;
      if (document.hidden) {
        running = false;
        return;
      }

      const delta = clamp((timestamp - lastFrame) / 1000, 0.001, 0.034);
      lastFrame = timestamp;
      const frameFactor = delta * 60;

      // Desvanece los trazos anteriores sin necesidad de limpiar el canvas.
      context.globalCompositeOperation = 'destination-out';
      context.globalAlpha = 1;
      context.fillStyle = `rgba(0, 0, 0, ${1 - Math.pow(0.89, frameFactor)})`;
      context.fillRect(0, 0, size.width, size.height);
      context.globalCompositeOperation = 'lighter';

      for (let index = flashes.length - 1; index >= 0; index -= 1) {
        const flash = flashes[index];
        flash.life -= delta;
        if (flash.life <= 0) {
          flashes.splice(index, 1);
          continue;
        }

        const ratio = flash.life / flash.maxLife;
        const gradient = context.createRadialGradient(
          flash.x,
          flash.y,
          0,
          flash.x,
          flash.y,
          flash.radius,
        );
        gradient.addColorStop(0, `rgba(${flash.rgb}, ${0.28 * ratio})`);
        gradient.addColorStop(0.4, `rgba(${flash.rgb}, ${0.1 * ratio})`);
        gradient.addColorStop(1, `rgba(${flash.rgb}, 0)`);
        context.globalAlpha = 1;
        context.fillStyle = gradient;
        context.fillRect(
          flash.x - flash.radius,
          flash.y - flash.radius,
          flash.radius * 2,
          flash.radius * 2,
        );
      }

      for (let index = particles.length - 1; index >= 0; index -= 1) {
        const particle = particles[index];
        particle.life -= delta;

        if (
          particle.life <= 0 ||
          particle.y > size.height + 90 ||
          particle.y < -120 ||
          particle.x < -140 ||
          particle.x > size.width + 140
        ) {
          particles.splice(index, 1);
          continue;
        }

        const damping = Math.pow(particle.drag, frameFactor);
        particle.vx *= damping;
        particle.vy = particle.vy * damping + particle.gravity * delta;
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;

        const lifeRatio = clamp(particle.life / particle.maxLife, 0, 1);
        let alpha = clamp(lifeRatio * 2.5, 0, 1);
        if (particle.spark) {
          const twinkle =
            0.55 +
            0.45 *
              Math.abs(
                Math.sin(
                  particle.twinkle +
                    (particle.maxLife - particle.life) * particle.twinkleSpeed,
                ),
              );
          alpha *= twinkle;
        }

        const trailScale = particle.trail * 0.009;
        context.globalAlpha = alpha;
        context.strokeStyle = particle.color;
        context.lineWidth = particle.size * (0.65 + lifeRatio * 0.35);
        context.beginPath();
        context.moveTo(
          particle.x - particle.vx * trailScale,
          particle.y - particle.vy * trailScale,
        );
        context.lineTo(particle.x, particle.y);
        context.stroke();

        if (particle.spark) {
          context.globalAlpha = alpha * 0.9;
          context.fillStyle = '#fff8e8';
          const sparkSize = particle.size * 0.8;
          context.fillRect(
            particle.x - sparkSize / 2,
            particle.y - sparkSize / 2,
            sparkSize,
            sparkSize,
          );
        }
      }

      context.globalAlpha = 1;

      if (particles.length > 0 || flashes.length > 0) {
        frameId = window.requestAnimationFrame(drawFrame);
      } else {
        context.clearRect(0, 0, size.width, size.height);
        context.globalCompositeOperation = 'source-over';
        running = false;
      }
    };

    function startLoop() {
      if (running || document.hidden) return;
      running = true;
      lastFrame = performance.now();
      frameId = window.requestAnimationFrame(drawFrame);
    }

    const launchAmbient = () => {
      const palette = pick(AMBIENT_PALETTES);
      const x = randomBetween(size.width * 0.14, size.width * 0.86);
      const y = randomBetween(
        Math.max(130, size.height * 0.14),
        Math.max(165, size.height * 0.43),
      );
      const base = Math.min(size.width, size.height);
      explode(x, y, {
        count: randomBetween(54, 74),
        palette,
        radius: clamp(base * 0.17, 105, 205),
        life: randomBetween(1.35, 1.7),
        gravity: 82,
        ring: Math.random() < 0.3,
        trail: 2.7,
        sparkChance: 0.22,
      });
    };

    /**
     * Estallido disparado por un golpe rítmico de la música. La intensidad
     * (0–1) modula tamaño, duración y cantidad de chispas.
     */
    const launchBeat = (strength = 0.6) => {
      if (document.hidden) return;
      const level = clamp(strength, 0.25, 1);
      const base = Math.min(size.width, size.height);
      const palette = pick(CLICK_PALETTES);

      explode(
        randomBetween(size.width * 0.14, size.width * 0.86),
        randomBetween(
          Math.max(150, size.height * 0.18),
          Math.max(210, size.height * 0.55),
        ),
        {
          count: 40 + level * 42,
          palette,
          radius: clamp(base * (0.14 + level * 0.14), 95, 265),
          life: 1.18 + level * 0.55,
          gravity: 98,
          drag: 0.974,
          ring: Math.random() < 0.2,
          trail: 3,
          sparkChance: 0.3,
        },
      );
    };

    const scheduleAmbient = (delay = randomBetween(4_200, 7_200)) => {
      window.clearTimeout(ambientTimer);
      if (document.hidden) return;
      ambientTimer = window.setTimeout(() => {
        if (document.hidden) return;
        launchAmbient();
        scheduleAmbient();
      }, delay);
    };

    const handlePointerDown = (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      explode(event.clientX, event.clientY, {
        count: randomBetween(40, 58),
        palette: pick(CLICK_PALETTES),
        radius: randomBetween(88, 150),
        life: randomBetween(1.05, 1.4),
        gravity: 118,
        trail: 2.4,
        sparkChance: 0.34,
      });
    };

    /**
     * Secuencia especial de medianoche: apertura dorada, diez ráfagas de colores
     * y un cierre ancho. Se cancela si se pide otra o si el componente se va.
     */
    const launchMidnight = () => {
      clearMidnightTimers();
      const base = Math.min(size.width, size.height);
      const shells = [
        {
          delay: 0,
          x: 0.5,
          y: 0.31,
          count: 142,
          palette: GOLD_PALETTE,
          radius: clamp(base * 0.34, 190, 330),
          life: 2.15,
          ring: true,
        },
        {
          delay: 420,
          x: 0.24,
          y: 0.25,
          count: 84,
          palette: MIDNIGHT_PALETTES[1],
          radius: clamp(base * 0.22, 130, 225),
          life: 1.8,
        },
        {
          delay: 690,
          x: 0.76,
          y: 0.27,
          count: 86,
          palette: MIDNIGHT_PALETTES[2],
          radius: clamp(base * 0.23, 135, 235),
          life: 1.8,
        },
      ];

      const extraShells = compact ? 6 : 9;
      for (let index = 0; index < extraShells; index += 1) {
        shells.push({
          delay: 1_050 + index * 390 + randomBetween(0, 120),
          x: randomBetween(0.14, 0.86),
          y: randomBetween(0.18, 0.5),
          count: randomBetween(62, 90),
          palette: MIDNIGHT_PALETTES[index % MIDNIGHT_PALETTES.length],
          radius: clamp(base * randomBetween(0.17, 0.27), 110, 250),
          life: randomBetween(1.65, 2.05),
          ring: index % 3 === 1,
        });
      }

      shells.push({
        delay: compact ? 3_650 : 4_850,
        x: 0.5,
        y: 0.38,
        count: 175,
        palette: GOLD_PALETTE,
        radius: clamp(base * 0.42, 200, 390),
        life: 2.3,
        ring: true,
      });

      shells.forEach((shell) => {
        const timer = window.setTimeout(() => {
          midnightTimers.delete(timer);
          if (document.hidden) return;
          explode(shell.x * size.width, shell.y * size.height, {
            count: shell.count,
            palette: shell.palette,
            radius: shell.radius,
            life: shell.life,
            gravity: 74,
            drag: 0.976,
            ring: shell.ring,
            trail: 3.6,
            sparkChance: 0.34,
          });
        }, shell.delay);
        midnightTimers.add(timer);
      });
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        window.clearTimeout(ambientTimer);
        if (frameId) {
          window.cancelAnimationFrame(frameId);
          frameId = 0;
        }
        running = false;
        return;
      }

      if (particles.length > 0 || flashes.length > 0) {
        startLoop();
      }
      scheduleAmbient();
    };

    window.addEventListener('pointerdown', handlePointerDown, {
      passive: true,
    });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const handleLaunchRequest = () => launchBeat(0.95);
    window.addEventListener('ano-nuevo:fireworks', handleLaunchRequest);

    controllerRef.current = { midnight: launchMidnight };
    const unsubscribeBeats = subscribeToBeats(({ strength }) =>
      launchBeat(strength),
    );
    // Estallido de bienvenida: se ve aunque el navegador bloquee el autoplay o
    // el enlace se abra desde WhatsApp/Instagram en el móvil. No espera a un
    // gesto ni a que la música empiece.
    welcomeTimer = window.setTimeout(() => {
      if (!document.hidden) launchBeat(0.9);
    }, 420);
    scheduleAmbient(randomBetween(1_700, 2_500));

    return () => {
      unsubscribeBeats();
      window.clearTimeout(ambientTimer);
      window.clearTimeout(welcomeTimer);
      window.removeEventListener('ano-nuevo:fireworks', handleLaunchRequest);
      clearMidnightTimers();
      if (frameId) window.cancelAnimationFrame(frameId);
      running = false;
      particles.length = 0;
      flashes.length = 0;
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('resize', resizeCanvas);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      controllerRef.current = null;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.globalCompositeOperation = 'source-over';
      context.globalAlpha = 1;
    };
  }, [reduceMotion]);

  useEffect(() => {
    if (midnightSignal === lastMidnightRef.current) return;
    lastMidnightRef.current = midnightSignal;
    controllerRef.current?.midnight();
  }, [midnightSignal]);

  return (
    <canvas
      aria-hidden="true"
      className="fireworks-canvas"
      ref={canvasRef}
    />
  );
}
