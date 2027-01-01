import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from 'motion/react';
import { motionTokens, springs } from '../lib/motion.js';
import { Icon } from './Icons.jsx';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function getFocusableElements(panel) {
  return Array.from(panel.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (element) =>
      element instanceof HTMLElement &&
      element.getAttribute('aria-hidden') !== 'true' &&
      element.getClientRects().length > 0,
  );
}

/**
 * Modal accesible y animado.
 *
 * Incluye trampa de foco, cierre con Escape, bloqueo de scroll y devolución del
 * foco al elemento que abrió la ventana. Se monta en un portal para que ningún
 * contexto de apilamiento de las secciones lo recorte.
 */
export function Dialog({
  open,
  onClose,
  labelledBy,
  describedBy,
  children,
  className = '',
  closeLabel = 'Cerrar ventana',
}) {
  const reduceMotion = useReducedMotion();
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;

    const panel = panelRef.current;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = 'hidden';

    const focusFirstElement = () => {
      if (!panel) return;
      const preferred = panel.querySelector('[data-autofocus]');
      const focusable = getFocusableElements(panel);
      const target =
        preferred instanceof HTMLElement
          ? preferred
          : focusable[0] ?? panel;
      target.focus({ preventScroll: true });
    };

    // El panel ya está montado cuando corre el efecto: el foco no se pierde.
    focusFirstElement();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current?.();
        return;
      }

      if (event.key !== 'Tab' || !panel) return;

      const focusable = getFocusableElements(panel);
      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      const focusOutside = !panel.contains(active);

      if (event.shiftKey && (active === first || focusOutside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || focusOutside)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      root.style.overflow = previousOverflow;
      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (typeof document === 'undefined') return null;

  const panelMotion = reduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 } }
    : {
        initial: {
          opacity: 0,
          y: motionTokens.distance.lg,
          scale: motionTokens.scale.subtle,
        },
        animate: { opacity: 1, y: 0, scale: 1 },
      };

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="dialog-layer"
          className="dialog-layer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: motionTokens.duration.fast,
            ease: motionTokens.easing.smooth,
          }}
        >
          <div
            aria-hidden="true"
            className="dialog-backdrop"
            onClick={() => onCloseRef.current?.()}
          />
          <motion.div
            ref={panelRef}
            aria-describedby={describedBy}
            aria-labelledby={labelledBy}
            aria-modal="true"
            className={`dialog-panel ${className}`.trim()}
            role="dialog"
            tabIndex={-1}
            {...panelMotion}
            transition={springs.gentle}
          >
            <button
              aria-label={closeLabel}
              className="icon-button dialog-close"
              onClick={() => onCloseRef.current?.()}
              type="button"
            >
              <Icon name="close" size={20} />
            </button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
