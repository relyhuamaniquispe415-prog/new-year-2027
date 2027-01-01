import { useCallback, useEffect, useRef, useState } from 'react';
import { availableAudio } from '../generated/publicAssets.js';
import { assetUrl } from '../lib/assets.js';
import { emitBeat } from '../lib/beatBus.js';
import { Icon } from './Icons.jsx';

// Se acepta cualquier MP3/M4A/OGG/WAV que haya en public/audio/; chime.* tiene
// prioridad si hay varios. Si no hay ninguno, se usa la síntesis Web Audio.
const CUSTOM_AUDIO_URL = availableAudio[0]
  ? assetUrl(`audio/${availableAudio[0]}`)
  : null;
const HAS_CUSTOM_AUDIO = Boolean(CUSTOM_AUDIO_URL);
const VISIBLE_LABEL = HAS_CUSTOM_AUDIO ? 'Música' : 'Sonido';
const SYNTH_NOTES = [
  { frequency: 659.25, offset: 0, level: 0.14, duration: 1.8 },
  { frequency: 783.99, offset: 0.2, level: 0.125, duration: 1.9 },
  { frequency: 1046.5, offset: 0.4, level: 0.12, duration: 2.30 },
];
const SYNTH_PARTIALS = [
  { ratio: 1, level: 1, decay: 1 },
  { ratio: 2.005, level: 0.2, decay: 0.62 },
  { ratio: 3.01, level: 0.075, decay: 0.4 },
  { ratio: 4.18, level: 0.035, decay: 0.26 },
];

function createAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;

  try {
    return new AudioContextClass();
  } catch {
    return null;
  }
}

/**
 * Campana sintetizada con Web Audio API (fallback si no hay archivo de audio).
 * Cada nota suma parciales sinusoidales con decaimientos distintos.
 */
function playSyntheticChime(context) {
  const startAt = context.currentTime + 0.03;
  const master = context.createGain();
  master.gain.setValueAtTime(0.72, startAt);
  master.connect(context.destination);

  SYNTH_NOTES.forEach(({ frequency, offset, level, duration }) => {
    SYNTH_PARTIALS.forEach(({ ratio, level: partialLevel, decay }) => {
      const noteStart = startAt + offset;
      const partialDuration = duration * decay;
      const oscillator = context.createOscillator();
      const gain = context.createGain();

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency * ratio, noteStart);
      gain.gain.setValueAtTime(0.0001, noteStart);
      gain.gain.exponentialRampToValueAtTime(
        Math.max(0.0002, level * partialLevel),
        noteStart + 0.018,
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        noteStart + partialDuration,
      );

      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(noteStart);
      oscillator.stop(noteStart + partialDuration + 0.04);
    });
  });

  window.setTimeout(() => {
    try {
      master.disconnect();
    } catch {
      // El contexto ya se cerró; no queda nada que desconectar.
    }
  }, 3_200);
}

/**
 * Música de fondo y campana de medianoche.
 *
 * Con un archivo en public/audio/:
 * - Intenta reproducirlo automáticamente al cargar la página (si el navegador
 *   lo permite por su política de autoplay).
 * - Si el navegador lo bloquea, se arma un desbloqueo por gesto: el primer
 *   toque, clic o tecla en cualquier parte de la página inicia la música.
 * - Los archivos largos se reproducen en bucle; los cortos funcionan como
 *   campana puntual.
 * - Un AnalyserNode lee la energía grave en tiempo real y emite un beat por
 *   cada golpe rítmico; FireworksCanvas lo escucha y lanza una explosión.
 * - El grafo de audio se crea una sola vez y se reutiliza; nunca se decodifica
 *   el MP3 completo en memoria (importante para pistas largas).
 *
 * Sin archivo: se mantiene la campana de tres notas sintetizada y el botón
 * manual de siempre.
 */
export function SoundToggle({ playSignal = 0 }) {
  const [enabled, setEnabled] = useState(false);
  const [needsUnlock, setNeedsUnlockState] = useState(false);
  const [audioIssue, setAudioIssue] = useState(false);

  const enabledRef = useRef(false);
  const wantsSoundRef = useRef(HAS_CUSTOM_AUDIO);
  const manualMuteRef = useRef(false);
  const needsUnlockRef = useRef(false);
  const startingRef = useRef(false);
  const mountedRef = useRef(false);
  const contextRef = useRef(null);
  const audioRef = useRef(null);
  const sourceRef = useRef(null);
  const analyserRef = useRef(null);
  const gainRef = useRef(null);
  const contextHookedRef = useRef(false);
  const beatRafRef = useRef(0);
  const baselineRef = useRef(null);
  const lastBeatRef = useRef(0);
  const gestureCleanupRef = useRef(() => {});
  const lastSignalRef = useRef(0);

  const setNeedsUnlock = useCallback((value) => {
    needsUnlockRef.current = value;
    setNeedsUnlockState(value);
  }, []);

  const ensureContext = useCallback(() => {
    if (!contextRef.current) {
      contextRef.current = createAudioContext();
    }
    return contextRef.current;
  }, []);

  const stopBeatLoop = useCallback(() => {
    if (beatRafRef.current) {
      window.cancelAnimationFrame(beatRafRef.current);
      beatRafRef.current = 0;
    }
  }, []);

  const detachGestureListeners = useCallback(() => {
    const detach = gestureCleanupRef.current;
    gestureCleanupRef.current = () => {};
    detach();
  }, []);

  const ensureAudioGraph = useCallback(() => {
    if (!HAS_CUSTOM_AUDIO) return null;
    const context = ensureContext();
    if (!context) return null;

    // Si el sistema suspende el contexto (cambio de pestaña, bloqueo de
    // pantalla…), lo reanudamos mientras la música siga activada.
    if (!contextHookedRef.current) {
      context.addEventListener('statechange', () => {
        if (
          context.state === 'suspended' &&
          enabledRef.current &&
          !manualMuteRef.current
        ) {
          context.resume().catch(() => {});
        }
      });
      contextHookedRef.current = true;
    }

    if (!audioRef.current) {
      const audio = new Audio(CUSTOM_AUDIO_URL);
      audio.preload = 'auto';
      audio.loop = true;

      // Una pista larga es música de fondo (bucle). Un archivo corto es una
      // campana puntual y no debe repetirse cada dos segundos.
      audio.addEventListener('loadedmetadata', () => {
        audio.loop = Number.isFinite(audio.duration) && audio.duration > 12;
      });
      audio.addEventListener('ended', () => {
        if (audioRef.current === audio && !audio.loop) {
          enabledRef.current = false;
          setEnabled(false);
          stopBeatLoop();
        }
      });
      audioRef.current = audio;
    }

    if (!sourceRef.current) {
      try {
        const source = context.createMediaElementSource(audioRef.current);
        const analyser = context.createAnalyser();
        const gain = context.createGain();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.35;
        gain.gain.value = 0.92;
        source.connect(analyser);
        analyser.connect(gain);
        gain.connect(context.destination);
        sourceRef.current = source;
        analyserRef.current = analyser;
        gainRef.current = gain;
      } catch {
        // Si el grafo de análisis falla, el elemento <audio> sigue pudiendo
        // sonar por su ruta nativa; simplemente no habrá beats.
      }
    }

    return context;
  }, [ensureContext, stopBeatLoop]);

  /**
   * Detecta los golpes rítmicos por flujo espectral en los graves y medios-graves
   * (≈ 40–360 Hz).
   *
   * Un beat es un aumento brusco de energía respecto al fotograma anterior, no
   * solo un nivel alto: así una nota sostenida no dispara fuegos sin parar.
   * La línea base adaptativa se actualiza despacio y el enfriamiento de 330 ms
   * evita ráfagas dobles por armónicos. La intensidad 0–1 modula cada estallido.
   */
  const startBeatLoop = useCallback(() => {
    stopBeatLoop();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const analyser = analyserRef.current;
    const context = contextRef.current;
    if (!analyser || !context) return;

    const bins = new Uint8Array(analyser.frequencyBinCount);
    const binHz = context.sampleRate / analyser.fftSize;
    const lowBins = Math.max(4, Math.min(14, Math.round(360 / binHz)));
    let previousEnergy = null;
    baselineRef.current = null;
    lastBeatRef.current = 0;

    const tick = () => {
      beatRafRef.current = 0;
      const audio = audioRef.current;
      if (
        !mountedRef.current ||
        !enabledRef.current ||
        !audio ||
        audio.paused
      ) {
        return;
      }

      analyser.getByteFrequencyData(bins);
      let sum = 0;
      for (let index = 1; index <= lowBins; index += 1) {
        sum += bins[index];
      }
      const energy = sum / lowBins;

      // Primer fotograma: solo calibrar.
      if (baselineRef.current === null || previousEnergy === null) {
        baselineRef.current = energy;
        previousEnergy = energy;
        beatRafRef.current = window.requestAnimationFrame(tick);
        return;
      }

      baselineRef.current +=
        (energy - baselineRef.current) *
        (energy > baselineRef.current ? 0.02 : 0.004);

      const baseline = baselineRef.current;
      const delta = energy - baseline;
      const flux = Math.max(0, energy - previousEnergy);
      previousEnergy = energy;
      const now = performance.now();

      if (
        flux > Math.max(2.5, baseline * 0.02) &&
        energy > baseline * 1.04 &&
        now - lastBeatRef.current > 330
      ) {
        lastBeatRef.current = now;
        const strength = Math.min(1, Math.max(0.35, flux / 18));
        // Absorbe parte del pico para no volver a disparar en el mismo golpe.
        baselineRef.current = baseline + delta * 0.22;
        emitBeat(strength);
      }

      beatRafRef.current = window.requestAnimationFrame(tick);
    };

    beatRafRef.current = window.requestAnimationFrame(tick);
  }, [stopBeatLoop]);

  const playSynth = useCallback(async () => {
    const context = ensureContext();
    if (!context) return false;
    try {
      if (context.state === 'suspended') await context.resume();
      if (context.state !== 'running') return false;
      playSyntheticChime(context);
      return true;
    } catch {
      return false;
    }
  }, [ensureContext]);

  /**
   * Inicia la pista personalizada. El primer intento es automático; si el
   * navegador lo bloquea, se repetirá dentro del primer gesto del usuario.
   */
  const startCustomPlayback = useCallback(
    async ({ fromGesture = false } = {}) => {
      if (!HAS_CUSTOM_AUDIO) return false;
      if (enabledRef.current && audioRef.current && !audioRef.current.paused) {
        return true;
      }
      if (startingRef.current) return false;
      startingRef.current = true;

      try {
        const context = ensureAudioGraph();
        const audio = audioRef.current;
        if (!context || !audio) {
          if (mountedRef.current) setAudioIssue(true);
          return false;
        }

        if (audio.ended) audio.currentTime = 0;
        let started = false;

        try {
          if (context.state === 'suspended') {
            const resumePromise = context.resume();
            resumePromise.catch(() => {});
            if (fromGesture) await resumePromise;
          }

          await audio.play();

          // Un AudioContext creado antes de un gesto puede quedar suspendido
          // aunque play() resuelva. Esperamos un instante y comprobamos.
          if (context.state !== 'running') {
            await Promise.race([
              context.resume().catch(() => {}),
              new Promise((resolve) => {
                window.setTimeout(resolve, 280);
              }),
            ]);
          }

          started = context.state === 'running' && !audio.paused;
        } catch {
          started = false;
        }

        if (!mountedRef.current || audioRef.current !== audio) return false;

        if (started) {
          // Pequeño fundido de entrada para que la música no entre de golpe.
          if (gainRef.current) {
            const now = context.currentTime;
            gainRef.current.gain.cancelScheduledValues(now);
            gainRef.current.gain.setValueAtTime(0.0001, now);
            gainRef.current.gain.exponentialRampToValueAtTime(0.92, now + 1.3);
          }
          enabledRef.current = true;
          setEnabled(true);
          setNeedsUnlock(false);
          setAudioIssue(false);
          startBeatLoop();
          detachGestureListeners();
          return true;
        }

        audio.pause();
        enabledRef.current = false;
        setEnabled(false);

        if (wantsSoundRef.current && !manualMuteRef.current) {
          if (context.state === 'suspended') {
            setNeedsUnlock(true);
          } else {
            setAudioIssue(true);
          }
        }
        return false;
      } finally {
        startingRef.current = false;
      }
    },
    [ensureAudioGraph, startBeatLoop, detachGestureListeners, setNeedsUnlock],
  );

  const beginCustomFromGesture = useCallback(() => {
    if (!HAS_CUSTOM_AUDIO || manualMuteRef.current || !wantsSoundRef.current) {
      return;
    }
    void startCustomPlayback({ fromGesture: true });
  }, [startCustomPlayback]);

  // Montaje: intenta autoplay y, si el navegador lo bloquea, deja armado el
  // desbloqueo por primer gesto en cualquier parte de la página.
  useEffect(() => {
    mountedRef.current = true;

    if (!HAS_CUSTOM_AUDIO) {
      return () => {
        mountedRef.current = false;
        stopBeatLoop();
        const context = contextRef.current;
        if (context && context.state !== 'closed') context.close().catch(() => {});
        contextRef.current = null;
      };
    }

    const unlockFromPointer = (event) => {
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest('.sound-toggle, .audio-unlock')
      ) {
        return;
      }
      beginCustomFromGesture();
    };

    const unlockFromKeyboard = (event) => {
      if (event.repeat) return;
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest('.sound-toggle, .audio-unlock')
      ) {
        return;
      }
      beginCustomFromGesture();
    };

    window.addEventListener('pointerdown', unlockFromPointer, {
      capture: true,
      passive: true,
    });
    window.addEventListener('keydown', unlockFromKeyboard, { capture: true });
    // iOS/Safari pueden exigir un gesto más "completo" que pointerdown para
    // desbloquear Web Audio; click y touchend son el mismo desbloqueo.
    window.addEventListener('touchend', unlockFromPointer, {
      capture: true,
      passive: true,
    });
    window.addEventListener('click', unlockFromPointer, { capture: true });
    gestureCleanupRef.current = () => {
      window.removeEventListener('pointerdown', unlockFromPointer, {
        capture: true,
      });
      window.removeEventListener('keydown', unlockFromKeyboard, {
        capture: true,
      });
      window.removeEventListener('touchend', unlockFromPointer, {
        capture: true,
      });
      window.removeEventListener('click', unlockFromPointer, { capture: true });
    };

    // Si el navegador suspende la reproducción al ocultar la pestaña, al
    // volver intentamos retomar la pista donde estaba (nunca desde el inicio).
    const ensureContinuity = () => {
      if (
        document.hidden ||
        !mountedRef.current ||
        !enabledRef.current ||
        manualMuteRef.current
      ) {
        return;
      }
      const context = contextRef.current;
      const audio = audioRef.current;
      if (context?.state === 'suspended') context.resume().catch(() => {});
      if (audio && audio.paused && !audio.ended) audio.play().catch(() => {});
      if (!beatRafRef.current) startBeatLoop();
    };
    const handleVisibility = () => {
      if (!document.hidden) ensureContinuity();
    };
    window.addEventListener('focus', ensureContinuity);
    window.addEventListener('pageshow', ensureContinuity);
    document.addEventListener('visibilitychange', handleVisibility);

    // Un pequeño retraso deja que la portada pinte antes de abrir el búfer.
    const autoTimer = window.setTimeout(() => {
      if (
        !mountedRef.current ||
        manualMuteRef.current ||
        enabledRef.current ||
        !wantsSoundRef.current
      ) {
        return;
      }
      void startCustomPlayback();
    }, 350);

    return () => {
      mountedRef.current = false;
      window.clearTimeout(autoTimer);
      window.removeEventListener('focus', ensureContinuity);
      window.removeEventListener('pageshow', ensureContinuity);
      document.removeEventListener('visibilitychange', handleVisibility);
      detachGestureListeners();
      stopBeatLoop();
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audioRef.current = null;
      }
      sourceRef.current = null;
      analyserRef.current = null;
      gainRef.current = null;
      contextHookedRef.current = false;
      const context = contextRef.current;
      if (context && context.state !== 'closed') context.close().catch(() => {});
      contextRef.current = null;
      startingRef.current = false;
    };
  }, [
    beginCustomFromGesture,
    detachGestureListeners,
    startBeatLoop,
    startCustomPlayback,
    stopBeatLoop,
  ]);

  // Revivir medianoche: sin archivo, campana sintetizada; con música, si estaba
  // detenida se intenta reanudar (el clic de quien pulsa ya es un gesto).
  useEffect(() => {
    if (playSignal <= 0 || playSignal === lastSignalRef.current) return undefined;
    lastSignalRef.current = playSignal;

    if (HAS_CUSTOM_AUDIO) {
      if (manualMuteRef.current || needsUnlockRef.current) return undefined;
      const audio = audioRef.current;
      if (audio && !audio.paused) return undefined;
      wantsSoundRef.current = true;
      let active = true;
      startCustomPlayback().then((started) => {
        if (active && !started && mountedRef.current && wantsSoundRef.current) {
          setNeedsUnlock(true);
        }
      });
      return () => {
        active = false;
      };
    }

    if (!enabledRef.current) return undefined;
    let active = true;
    playSynth().then((played) => {
      if (active && !played && mountedRef.current) {
        enabledRef.current = false;
        setEnabled(false);
        setAudioIssue(true);
      }
    });
    return () => {
      active = false;
    };
  }, [playSignal, playSynth, setNeedsUnlock, startCustomPlayback]);

  const handleToggle = async () => {
    setAudioIssue(false);

    if (HAS_CUSTOM_AUDIO) {
      if (enabledRef.current) {
        audioRef.current?.pause();
        stopBeatLoop();
        enabledRef.current = false;
        setEnabled(false);
        wantsSoundRef.current = false;
        manualMuteRef.current = true;
        setNeedsUnlock(false);
        return;
      }

      wantsSoundRef.current = true;
      manualMuteRef.current = false;
      setNeedsUnlock(false);
      await startCustomPlayback({ fromGesture: true });
      return;
    }

    // Sin archivo de audio: campana sintetizada bajo demanda.
    const nextEnabled = !enabledRef.current;
    enabledRef.current = nextEnabled;
    setEnabled(nextEnabled);
    wantsSoundRef.current = nextEnabled;
    manualMuteRef.current = !nextEnabled;

    if (!nextEnabled) {
      if (contextRef.current?.state === 'running') {
        try {
          await contextRef.current.suspend();
        } catch {
          // El contexto puede haberse cerrado; el botón ya quedó en silencio.
        }
      }
      return;
    }

    const context = ensureContext();
    if (context?.state === 'suspended') context.resume().catch(() => {});
    const played = await playSynth();
    if (!played) {
      enabledRef.current = false;
      setEnabled(false);
      setAudioIssue(true);
    }
  };

  const stateLabel = audioIssue
    ? 'Sin audio'
    : enabled
      ? 'Activo'
      : needsUnlock
        ? 'Activar'
        : 'Inactivo';

  const activateFromPrompt = () => {
    wantsSoundRef.current = true;
    manualMuteRef.current = false;
    setNeedsUnlock(false);
    void startCustomPlayback({ fromGesture: true });
  };

  return (
    <>
      <button
        aria-pressed={enabled}
        className={`sound-toggle ${enabled ? 'is-on' : ''}`.trim()}
        onClick={handleToggle}
        title={
          audioIssue
            ? 'No se pudo iniciar el audio'
            : enabled
              ? 'Música activada: pulsa para silenciar'
              : 'Activar música y sonido de medianoche'
        }
        type="button"
      >
        <span className="sound-toggle__icon" aria-hidden="true">
          <Icon name={enabled ? 'volume' : 'volumeOff'} size={17} />
        </span>
        <span className="sound-toggle__label">{VISIBLE_LABEL}</span>
        <span
          className={`sound-toggle__state ${enabled ? 'is-on' : ''}`.trim()}
        >
          {stateLabel}
        </span>
        <span
          aria-hidden="true"
          className={`sound-bars ${enabled ? 'is-on' : ''}`.trim()}
        >
          <i />
          <i />
          <i />
        </span>
      </button>

      <span aria-live="polite" className="sr-only" role="status">
        {audioIssue
          ? 'No se pudo iniciar el audio en este navegador. La página sigue funcionando sin sonido.'
          : enabled
            ? 'Música activada.'
            : needsUnlock
              ? 'El navegador bloqueó la reproducción automática. Toca la pantalla o pulsa una tecla para activar la música.'
              : ''}
      </span>

      {needsUnlock && wantsSoundRef.current && (
        <button
          className="audio-unlock"
          onClick={activateFromPrompt}
          type="button"
        >
          <span aria-hidden="true" className="audio-unlock__icon">
            <Icon name="volume" size={17} />
          </span>
          <span className="audio-unlock__copy">
            <strong>Activa la música</strong>
            <span>Toca en cualquier lugar para escucharla</span>
          </span>
        </button>
      )}
    </>
  );
}
