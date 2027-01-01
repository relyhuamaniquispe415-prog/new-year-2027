import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from 'motion/react';
import { Capsule2027 } from './components/Capsule2027.jsx';
import { Countdown } from './components/Countdown.jsx';
import { Dialog } from './components/Dialog.jsx';
import { FireworksCanvas } from './components/FireworksCanvas.jsx';
import { Icon } from './components/Icons.jsx';
import { MomentPhoto, resolvePostcard } from './components/MomentPhoto.jsx';
import { SoundToggle } from './components/SoundToggle.jsx';
import { WishCardStack } from './components/WishCardStack.jsx';
import { gallery } from './data/gallery.js';
import { messages } from './data/messages.js';
import { assetUrl } from './lib/assets.js';
import { motionTokens, springs } from './lib/motion.js';

const NAV_LINKS = [
  { href: '#cuenta-atras', label: 'Cuenta atrás' },
  { href: '#dedicatorias', label: 'Dedicatorias' },
  { href: '#capsula', label: 'Cápsula' },
];

const TOAST_DURATION_MS = 4_800;

function Reveal({ children, className = '', delay = 0 }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: motionTokens.distance.lg }
      }
      transition={{
        ...springs.gentle,
        delay: reduceMotion ? 0 : delay * motionTokens.stagger,
      }}
      viewport={{ once: true, amount: 0.15 }}
      whileInView={
        reduceMotion ? undefined : { opacity: 1, y: 0 }
      }
    >
      {children}
    </motion.div>
  );
}

function Brand() {
  return (
    <>
      <span className="brand__mark">
        <span>27</span>
      </span>
      <span className="brand__name">
        Noche de <em>Deseos</em>
      </span>
      <span className="sr-only"> — Volver al inicio</span>
    </>
  );
}

/**
 * Orquestador de la noche:
 * - MotionConfig global con respeto por la preferencia del sistema.
 * - Estado de medianoche (fuegos + campana + modal de celebración).
 * - Toasts y diálogos de confirmación.
 * - Composición semántica de las secciones.
 */
export default function App() {
  const reduceMotion = useReducedMotion();
  const [dialog, setDialog] = useState(null);
  const [toast, setToast] = useState(null);
  const [midnightSignal, setMidnightSignal] = useState(0);
  const [chimeSignal, setChimeSignal] = useState(0);
  const [postcard, setPostcard] = useState(null);
  const handledMidnightRef = useRef(null);
  const toastIdRef = useRef(0);

  const notify = useCallback((message, tone = 'success') => {
    toastIdRef.current += 1;
    setToast({
      id: toastIdRef.current,
      message,
      tone,
    });
  }, []);

  const closeDialog = useCallback(() => {
    setDialog((current) =>
      current ? { ...current, open: false } : current,
    );
  }, []);

  const handleWishSaved = useCallback((payload) => {
    setDialog({
      kind: 'saved',
      open: true,
      mode: payload.mode,
      name: payload.name,
      wish: payload.wish,
    });
  }, []);

  const handleMidnight = useCallback((year) => {
    if (handledMidnightRef.current === year) return;
    handledMidnightRef.current = year;
    setMidnightSignal((value) => value + 1);
    setChimeSignal((value) => value + 1);
    setDialog({ kind: 'midnight', open: true, year });
  }, []);

  const openPostcard = useCallback((item) => {
    setPostcard({ ...item, open: true });
  }, []);

  const closePostcard = useCallback(() => {
    setPostcard((current) =>
      current ? { ...current, open: false } : current,
    );
  }, []);

  const handleReplayMidnight = useCallback(() => {
    setMidnightSignal((value) => value + 1);
    setChimeSignal((value) => value + 1);
    setDialog((current) =>
      current?.kind === 'midnight' && current.open
        ? { ...current, open: false }
        : current,
    );
    notify('Medianoche reencendida. Que siga la fiesta.', 'gold');
  }, [notify]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, TOAST_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const heroContainerVariants = {
    hidden: {},
    visible: {
      transition: reduceMotion
        ? {}
        : {
            staggerChildren: motionTokens.stagger,
            delayChildren: motionTokens.delay,
          },
    },
  };

  const heroItemVariants = reduceMotion
    ? {
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: {
            duration: motionTokens.duration.fast,
            ease: motionTokens.easing.smooth,
          },
        },
      }
    : {
        hidden: { opacity: 0, y: motionTokens.distance.lg },
        visible: {
          opacity: 1,
          y: 0,
          transition: springs.gentle,
        },
      };

  const toastMotion = reduceMotion
    ? { initial: { opacity: 0 }, exit: { opacity: 0 } }
    : {
        initial: {
          opacity: 0,
          y: motionTokens.distance.lg,
          scale: motionTokens.scale.subtle,
        },
        exit: {
          opacity: 0,
          y: motionTokens.distance.md,
          scale: motionTokens.scale.subtle,
        },
      };

  const savedDialogOpen = dialog?.kind === 'saved' && Boolean(dialog.open);
  const midnightDialogOpen =
    dialog?.kind === 'midnight' && Boolean(dialog.open);
  const postcardOpen = Boolean(postcard?.open);
  const lightboxMedia = postcard ? resolvePostcard(postcard) : null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="site" id="inicio">
        <div aria-hidden="true" className="site__backdrop" />
        <FireworksCanvas midnightSignal={midnightSignal} />

        <a className="skip-link" href="#contenido">
          Saltar al contenido
        </a>

        <div className="site__content">
          <header className="site-header">
            <div className="site-header__inner container">
              <a className="brand" href="#inicio">
                <Brand />
              </a>

              <nav aria-label="Navegación principal" className="site-nav">
                {NAV_LINKS.map((link) => (
                  <a className="site-nav__link" href={link.href} key={link.href}>
                    {link.label}
                  </a>
                ))}
              </nav>

              <div className="site-header__sound">
                <SoundToggle playSignal={chimeSignal} />
              </div>
            </div>
          </header>

          <main id="contenido">
            <section aria-labelledby="hero-title" className="hero hero--editorial">
              <div aria-hidden="true" className="hero__media">
                <img
                  alt=""
                  className="hero__photo"
                  decoding="async"
                  fetchPriority="high"
                  src={assetUrl('photos/portada-2027.webp')}
                />
                <span className="hero__shade" />
              </div>

              <div className="container hero__inner">
                <motion.div
                  animate="visible"
                  className="hero__copy"
                  initial="hidden"
                  variants={heroContainerVariants}
                >
                  <motion.p className="hero__date" variants={heroItemVariants}>
                    <span>31 · 12 · 2026</span>
                    <i aria-hidden="true" />
                    <span>01 · 01 · 2027</span>
                  </motion.p>

                  <motion.h1
                    className="hero__title"
                    id="hero-title"
                    variants={heroItemVariants}
                  >
                    <span>Gracias por</span>
                    <span>ser parte de</span>
                    <span>este camino.</span>
                  </motion.h1>

                  <motion.p className="hero__lead" variants={heroItemVariants}>
                    Que el 2027 venga cargado de energía renovada, encuentros y
                    grandes momentos juntos. Esta noche lo celebramos como mejor
                    sabemos: en buena compañía.
                  </motion.p>

                  <motion.div
                    className="hero__actions"
                    variants={heroItemVariants}
                  >
                    <a className="button button--gold" href="#capsula">
                      <Icon name="pencil" size={18} />
                      Escribir mi deseo
                    </a>
                    <a className="button button--ghost" href="#dedicatorias">
                      Leer las dedicatorias
                      <Icon name="arrowDown" size={17} />
                    </a>
                    <button
                      className="button button--ghost"
                      onClick={() =>
                        window.dispatchEvent(new Event('ano-nuevo:fireworks'))
                      }
                      type="button"
                    >
                      <Icon name="sparkles" size={18} />
                      Lanzar fuegos artificiales
                    </button>
                  </motion.div>
                </motion.div>

                <motion.div
                  aria-hidden="true"
                  className="hero__signature"
                  variants={heroItemVariants}
                >
                  <span className="hero__signature-line" />
                  <p>
                    Feliz Año Nuevo
                    <em>2027</em>
                  </p>
                </motion.div>
              </div>
            </section>

            <section
              aria-label="Cuenta regresiva para el próximo año"
              className="countdown-band"
              id="cuenta-atras"
            >
              <div className="container">
                <Countdown
                  onMidnight={handleMidnight}
                  onReplay={handleReplayMidnight}
                />
              </div>
            </section>

            <section
              aria-labelledby="memories-title"
              className="memories section"
              id="nosotros"
            >
              <div className="container memories__grid">
                <Reveal className="memories__collage">
                  <div className="postcards">
                    {gallery.map((item, index) => (
                      <MomentPhoto
                        item={item}
                        key={item.id}
                        onOpen={openPostcard}
                        priority={index === 0}
                      />
                    ))}
                  </div>
                </Reveal>

                <Reveal className="memories__copy" delay={1}>
                  <p className="eyebrow">
                    <span className="eyebrow__index">01</span>
                    Postales de la noche
                  </p>
                  <h2 className="section-title" id="memories-title">
                    Tres formas de decir <em>Feliz 2027.</em>
                  </h2>
                  <p className="section-lead">
                    Un árbol que se enciende, una copa que se levanta y unos
                    globos que lo dicen todo. Elijas la postal que elijas, el
                    mensaje es el mismo: gracias por estar.
                  </p>
                  <p className="memories__note">
                    Brindar. Abrazar. Quedarnos un rato más.
                  </p>
                </Reveal>
              </div>
            </section>

            <section
              aria-labelledby="wishes-title"
              className="wishes section"
              id="dedicatorias"
            >
              <div className="container wishes__grid">
                <Reveal className="wishes__intro">
                  <p className="eyebrow">
                    <span className="eyebrow__index">02</span>
                    Dedicatorias
                  </p>
                  <h2 className="section-title" id="wishes-title">
                    Un brindis para <em>cada quien.</em>
                  </h2>
                  <p className="section-lead">
                    Unas palabras para quienes hacen que la mesa se sienta como
                    en casa. Desliza o usa las flechas para leer todas.
                  </p>
                  <p className="wishes__hint">
                    <span aria-hidden="true" className="wishes__hint-icon">
                      <Icon name="arrowLeft" size={15} />
                      <Icon name="arrowRight" size={15} />
                    </span>
                    Arrastra la tarjeta o usa las flechas.
                  </p>
                </Reveal>

                <Reveal className="wishes__deck-wrap" delay={1}>
                  <WishCardStack messages={messages} />
                </Reveal>
              </div>
            </section>

            <Capsule2027
              onNotify={notify}
              onSaved={handleWishSaved}
            />
          </main>

          <footer aria-labelledby="footer-title" className="site-footer">
            <div className="container site-footer__inner">
              <div className="site-footer__headline">
                <p className="eyebrow">
                  Fin del recorrido · Principio de todo
                </p>
                <h2 className="site-footer__title" id="footer-title">
                  Nos vemos <em>cuando den las doce.</em>
                </h2>
              </div>

              <div className="site-footer__bottom">
                <a className="brand brand--footer" href="#inicio">
                  <Brand />
                </a>
                <p className="site-footer__credit">
                  Hecho con cariño para nuestra gente.
                  <br />
                  Sin servidores, sin prisa.
                </p>
                <a className="button button--quiet site-footer__up" href="#inicio">
                  Volver arriba
                  <Icon name="arrowUp" size={16} />
                </a>
              </div>
            </div>
          </footer>
        </div>

        <div
          aria-atomic="true"
          aria-live="polite"
          className="toast-region"
        >
          <AnimatePresence mode="wait">
            {toast && (
              <motion.div
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className={`toast toast--${toast.tone}`}
                key={toast.id}
                transition={
                  reduceMotion
                    ? {
                        duration: motionTokens.duration.fast,
                        ease: motionTokens.easing.smooth,
                      }
                    : springs.snappy
                }
                {...toastMotion}
              >
                <span aria-hidden="true" className="toast__icon">
                  <Icon
                    name={
                      toast.tone === 'error'
                        ? 'info'
                        : toast.tone === 'gold'
                          ? 'sparkles'
                          : 'check'
                    }
                    size={18}
                  />
                </span>
                <p className="toast__message">{toast.message}</p>
                <button
                  aria-label="Cerrar aviso"
                  className="toast__close"
                  onClick={() => setToast(null)}
                  type="button"
                >
                  <Icon name="close" size={16} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <Dialog
          className="dialog-panel--saved"
          describedBy="saved-dialog-description"
          labelledBy="saved-dialog-title"
          onClose={closeDialog}
          open={savedDialogOpen}
        >
          {dialog?.kind === 'saved' && (
            <>
              <span aria-hidden="true" className="dialog-emblem">
                <Icon name="sparkles" size={25} />
              </span>
              <p className="dialog-kicker">Cápsula 2027</p>
              <h2 className="dialog-title" id="saved-dialog-title">
                {dialog.mode === 'edit'
                  ? 'Deseo actualizado'
                  : 'Deseo guardado'}
              </h2>
              <p className="dialog-description" id="saved-dialog-description">
                {dialog.mode === 'edit'
                  ? `Listo, ${dialog.name}. Tu nueva versión ya vive en la cápsula.`
                  : `Listo, ${dialog.name}. Tu deseo ya vive en esta cápsula.`}{' '}
                Puedes releerlo, editarlo o borrarlo cuando quieras.
              </p>
              <blockquote className="dialog-quote">
                “{dialog.wish}”
              </blockquote>
              <div className="dialog-actions dialog-actions--center">
                <button
                  className="button button--gold"
                  data-autofocus
                  onClick={closeDialog}
                  type="button"
                >
                  <Icon name="check" size={18} />
                  Seguir escribiendo
                </button>
              </div>
            </>
          )}
        </Dialog>

        <Dialog
          className="dialog-panel--celebration"
          describedBy="midnight-dialog-description"
          labelledBy="midnight-dialog-title"
          onClose={closeDialog}
          open={midnightDialogOpen}
        >
          {dialog?.kind === 'midnight' && (
            <>
              <span aria-hidden="true" className="celebration__stars">
                <Icon name="sparkles" size={26} />
                <Icon name="star" size={13} />
                <Icon name="star" size={9} />
              </span>
              <p className="dialog-kicker">La noche era nuestra</p>
              <h2 className="celebration__title" id="midnight-dialog-title">
                ¡Feliz Año Nuevo!
              </h2>
              <p aria-hidden="true" className="celebration__year">
                {dialog.year}
              </p>
              <p
                className="dialog-description celebration__description"
                id="midnight-dialog-description"
              >
                Que el {dialog.year} nos encuentre cerca, con salud, risas y la
                mesa llena. Lo mejor todavía no tiene fecha.
              </p>
              <div className="dialog-actions dialog-actions--center">
                <button
                  className="button button--gold"
                  data-autofocus
                  onClick={closeDialog}
                  type="button"
                >
                  Seguir celebrando
                </button>
                <button
                  className="button button--ghost"
                  onClick={handleReplayMidnight}
                  type="button"
                >
                  <Icon name="sparkles" size={17} />
                  Revivir medianoche
                </button>
              </div>
            </>
          )}
        </Dialog>

        <Dialog
          className="dialog-panel--postcard"
          describedBy="postcard-dialog-note"
          labelledBy="postcard-dialog-caption"
          onClose={closePostcard}
          open={postcardOpen}
        >
          {postcard && lightboxMedia && (
            <figure className="postcard-lightbox">
              <img
                alt={lightboxMedia.alt}
                className="postcard-lightbox__image"
                src={lightboxMedia.src}
              />
              <figcaption>
                <p className="dialog-kicker" id="postcard-dialog-note">
                  {postcard.note}
                </p>
                <p
                  className="postcard-lightbox__caption"
                  id="postcard-dialog-caption"
                >
                  {postcard.caption}
                </p>
              </figcaption>
            </figure>
          )}
        </Dialog>
      </div>
    </MotionConfig>
  );
}
