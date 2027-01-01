import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from 'motion/react';
import { motionTokens, springs } from '../lib/motion.js';
import { Dialog } from './Dialog.jsx';
import { Icon } from './Icons.jsx';

const STORAGE_KEY = 'ano-nuevo-2027:capsula:v1';
const MAX_NAME_LENGTH = 32;
const MAX_WISH_LENGTH = 240;
const MIN_WISH_LENGTH = 3;

const dateFormatter = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `deseo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function normalizeWish(rawWish) {
  if (!rawWish || typeof rawWish !== 'object') return null;

  const text =
    typeof rawWish.text === 'string'
      ? rawWish.text.trim().slice(0, MAX_WISH_LENGTH)
      : '';
  if (!text) return null;

  const rawName = typeof rawWish.name === 'string' ? rawWish.name.trim() : '';
  const createdAt = Number.isNaN(Date.parse(rawWish.createdAt))
    ? new Date().toISOString()
    : rawWish.createdAt;
  const updatedAt = Number.isNaN(Date.parse(rawWish.updatedAt))
    ? createdAt
    : rawWish.updatedAt;

  return {
    id:
      typeof rawWish.id === 'string' && rawWish.id.trim()
        ? rawWish.id
        : createId(),
    name: rawName.slice(0, MAX_NAME_LENGTH) || 'Anónimo',
    text,
    createdAt,
    updatedAt,
  };
}

function readStoredWishes() {
  if (typeof window === 'undefined') return [];
  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY);
    if (!rawValue) return [];
    const parsed = JSON.parse(rawValue);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeWish).filter(Boolean);
  } catch {
    // JSON corrupto, almacenamiento bloqueado o cuota agotada: empezamos vacío.
    return [];
  }
}

function formatWishDate(isoDate) {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Sin fecha';
  return dateFormatter.format(parsed).replace('.', '');
}

function buildWhatsAppText(wishes) {
  const body = wishes
    .map((wish) => `“${wish.text}”\n— ${wish.name}`)
    .join('\n\n');
  return [
    '✨ Mi cápsula de deseos · Año Nuevo 2027 ✨',
    '',
    body,
    '',
    'Escrito con cariño para recibir el año nuevo.',
  ].join('\n');
}

/**
 * Copia con la API moderna y, si no está disponible o falla, recurre al
 * textarea temporal + execCommand. Devuelve siempre un booleano, nunca lanza.
 */
async function copyToClipboard(text) {
  try {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Puede estar bloqueado por permisos o por un iframe: probamos el legado.
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '0';
    textarea.style.width = '1px';
    textarea.style.height = '1px';
    textarea.style.padding = '0';
    textarea.style.border = '0';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    const copied = document.execCommand('copy');
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}

/**
 * Cápsula de deseos local.
 *
 * - Persiste en localStorage (clave ano-nuevo-2027:capsula:v1).
 * - Permite crear, editar y borrar con confirmación accesible.
 * - «Copiar para WhatsApp» usa navigator.clipboard y dos niveles de fallback.
 * - Los datos nunca salen del dispositivo.
 */
export function Capsule2027({ onSaved, onNotify }) {
  const reduceMotion = useReducedMotion();
  const [wishes, setWishes] = useState(readStoredWishes);
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [manualCopy, setManualCopy] = useState('');
  const [copied, setCopied] = useState(false);

  const textareaRef = useRef(null);
  const copiedTimerRef = useRef(0);
  const lastPersistedRef = useRef(null);
  const persistErrorShownRef = useRef(false);

  const isEditing = Boolean(editingId);
  const counterId = 'wish-counter';
  const errorId = 'wish-error';

  // Persistencia: la primera pasada solo registra el estado inicial. Así un
  // navegador con almacenamiento bloqueado no muestra un error antes de tiempo.
  useEffect(() => {
    const serialized = JSON.stringify(wishes);

    if (lastPersistedRef.current === null) {
      lastPersistedRef.current = serialized;
      return;
    }
    if (lastPersistedRef.current === serialized) return;

    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
      lastPersistedRef.current = serialized;
      persistErrorShownRef.current = false;
    } catch {
      if (!persistErrorShownRef.current) {
        persistErrorShownRef.current = true;
        onNotify?.(
          'Tu navegador bloqueó el almacenamiento local. El deseo sigue en pantalla, pero no sobrevivirá al cierre.',
          'error',
        );
      }
    }
  }, [wishes, onNotify]);

  useEffect(
    () => () => {
      window.clearTimeout(copiedTimerRef.current);
    },
    [],
  );

  const resetForm = () => {
    setName('');
    setText('');
    setEditingId(null);
    setError('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const cleanText = text.trim();
    const cleanName = name.trim().slice(0, MAX_NAME_LENGTH) || 'Anónimo';

    if (cleanText.length < MIN_WISH_LENGTH) {
      setError(
        `Escribe al menos ${MIN_WISH_LENGTH} caracteres para que tu deseo tenga alas.`,
      );
      textareaRef.current?.focus();
      return;
    }
    if (cleanText.length > MAX_WISH_LENGTH) {
      setError(
        `El deseo no puede superar los ${MAX_WISH_LENGTH} caracteres.`,
      );
      textareaRef.current?.focus();
      return;
    }

    const timestamp = new Date().toISOString();

    if (editingId) {
      const existing = wishes.find((wish) => wish.id === editingId);
      if (!existing) {
        resetForm();
        setError('Ese deseo ya no existe. Puedes escribir uno nuevo.');
        return;
      }

      setWishes((currentWishes) =>
        currentWishes.map((wish) =>
          wish.id === editingId
            ? {
                ...wish,
                name: cleanName,
                text: cleanText,
                updatedAt: timestamp,
              }
            : wish,
        ),
      );
      resetForm();
      onSaved?.({ mode: 'edit', name: cleanName, wish: cleanText });
      return;
    }

    const newWish = {
      id: createId(),
      name: cleanName,
      text: cleanText,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    setWishes((currentWishes) => [newWish, ...currentWishes]);
    resetForm();
    onSaved?.({ mode: 'create', name: cleanName, wish: cleanText });
  };

  const handleEdit = (wish) => {
    setEditingId(wish.id);
    setName(wish.name === 'Anónimo' ? '' : wish.name);
    setText(wish.text);
    setError('');
    setDeleteOpen(false);

    window.requestAnimationFrame(() => {
      textareaRef.current?.focus({ preventScroll: true });
      textareaRef.current?.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'center',
      });
    });
  };

  const handleCancelEdit = () => {
    resetForm();
    textareaRef.current?.focus({ preventScroll: true });
  };

  const requestDelete = (wish) => {
    setDeleteCandidate(wish);
    setDeleteOpen(true);
  };

  const closeDeleteDialog = () => {
    setDeleteOpen(false);
  };

  const confirmDelete = () => {
    if (!deleteCandidate) return;
    const idToRemove = deleteCandidate.id;
    setWishes((currentWishes) =>
      currentWishes.filter((wish) => wish.id !== idToRemove),
    );
    if (editingId === idToRemove) resetForm();
    setDeleteOpen(false);
    onNotify?.('Deseo borrado. La cápsula queda lista para otra idea.', 'info');

    window.requestAnimationFrame(() => {
      textareaRef.current?.focus({ preventScroll: true });
    });
  };

  const handleCopy = async () => {
    if (wishes.length === 0) return;

    setManualCopy('');
    const shareText = buildWhatsAppText(wishes);
    const success = await copyToClipboard(shareText);

    if (success) {
      setCopied(true);
      window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => setCopied(false), 2_400);
      onNotify?.(
        'Texto copiado. Ya puedes pegarlo en WhatsApp.',
        'success',
      );
    } else {
      setManualCopy(shareText);
      onNotify?.(
        'No pudimos copiar automáticamente. Selecciona el texto de abajo y cópialo a mano.',
        'error',
      );
    }
  };

  return (
    <section
      aria-labelledby="capsule-title"
      className="capsule section"
      id="capsula"
    >
      <div className="container">
        <div className="capsule__head">
          <div className="capsule__intro">
            <p className="eyebrow">
              <span className="eyebrow__index">03</span>
              Cápsula de deseos
            </p>
            <h2 className="section-title" id="capsule-title">
              Una palabra hoy.
              <br />
              <em>Un faro mañana.</em>
            </h2>
          </div>
          <p className="capsule__lead">
            Escríbelo aquí, con calma. Cuando el año pida dirección, vuelve a
            leerlo. <strong>Solo se guarda en este navegador</strong>; nada
            viaja a ningún servidor.
          </p>
        </div>

        <div className="capsule__grid">
          <form
            aria-labelledby="wish-form-title"
            className="wish-form"
            noValidate
            onSubmit={handleSubmit}
          >
            <div className="wish-form__header">
              <div>
                <p className="wish-form__kicker">
                  {isEditing ? 'Editando tu deseo' : 'Tu deseo para 2027'}
                </p>
                <h3 id="wish-form-title">
                  {isEditing
                    ? 'Dale una nueva forma.'
                    : '¿Qué quieres recordar?'}
                </h3>
              </div>
              <span aria-hidden="true" className="wish-form__icon">
                <Icon name={isEditing ? 'pencil' : 'sparkles'} size={21} />
              </span>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="wish-name">
                Tu nombre <span>opcional</span>
              </label>
              <input
                autoComplete="given-name"
                className="field"
                id="wish-name"
                maxLength={MAX_NAME_LENGTH}
                name="wish-name"
                onChange={(event) => setName(event.target.value)}
                placeholder="Tu nombre o apodo"
                type="text"
                value={name}
              />
            </div>

            <div className="field-group">
              <div className="field-label-row">
                <label className="field-label" htmlFor="wish-text">
                  Tu deseo
                </label>
                <span
                  aria-live="off"
                  className="field-counter"
                  id={counterId}
                >
                  {text.length}/{MAX_WISH_LENGTH}
                </span>
              </div>
              <textarea
                aria-describedby={`${counterId}${error ? ` ${errorId}` : ''}`}
                aria-invalid={error ? 'true' : 'false'}
                className="field field--textarea"
                id="wish-text"
                maxLength={MAX_WISH_LENGTH}
                name="wish-text"
                onChange={(event) => {
                  setText(event.target.value);
                  if (error) setError('');
                }}
                placeholder="Que en 2027 no nos falte salud, tiempo juntos ni una buena excusa para brindar…"
                ref={textareaRef}
                required
                rows={5}
                value={text}
              />
            </div>

            {error && (
              <p className="form-error" id={errorId} role="alert">
                <Icon name="info" size={16} />
                {error}
              </p>
            )}

            <div className="wish-form__actions">
              <button
                className="button button--gold wish-form__submit"
                type="submit"
              >
                <Icon name={isEditing ? 'check' : 'sparkles'} size={18} />
                {isEditing ? 'Actualizar deseo' : 'Guardar deseo'}
              </button>
              {isEditing && (
                <button
                  className="button button--ghost"
                  onClick={handleCancelEdit}
                  type="button"
                >
                  Cancelar
                </button>
              )}
            </div>

            <p className="wish-form__privacy">
              <Icon name="lock" size={15} />
              Se queda en este navegador. No se envía a ningún servidor.
            </p>
          </form>

          <section className="wish-vault" aria-labelledby="vault-title">
            <div className="wish-vault__header">
              <div>
                <p className="wish-vault__kicker">Tus palabras</p>
                <h3 id="vault-title">
                  Deseos guardados{' '}
                  <span className="wish-vault__count">{wishes.length}</span>
                </h3>
              </div>
              <button
                className="button button--outline button--small wish-vault__copy"
                disabled={wishes.length === 0}
                onClick={handleCopy}
                type="button"
              >
                <Icon name={copied ? 'check' : 'copy'} size={17} />
                {copied ? '¡Copiado!' : 'Copiar para WhatsApp'}
              </button>
            </div>

            {wishes.length === 0 ? (
              <div className="wish-vault__empty">
                <span aria-hidden="true" className="wish-vault__empty-icon">
                  <Icon name="sparkles" size={26} />
                </span>
                <p className="wish-vault__empty-title">
                  Tu cápsula está esperando su primer deseo.
                </p>
                <p className="wish-vault__empty-copy">
                  El primero puede ser el tuyo. Empieza por algo pequeño y
                  verdadero.
                </p>
              </div>
            ) : (
              <ul className="wish-list">
                <AnimatePresence initial={false} mode="popLayout">
                  {wishes.map((wish) => (
                    <motion.li
                      key={wish.id}
                      animate={{ opacity: 1, y: 0 }}
                      className={`wish-item ${
                        editingId === wish.id ? 'is-editing' : ''
                      }`.trim()}
                      exit={
                        reduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: motionTokens.distance.md }
                      }
                      initial={
                        reduceMotion
                          ? { opacity: 0 }
                          : {
                              opacity: 0,
                              y: motionTokens.distance.sm,
                            }
                      }
                      transition={
                        reduceMotion
                          ? {
                              duration: motionTokens.duration.fast,
                              ease: motionTokens.easing.smooth,
                            }
                          : springs.gentle
                      }
                    >
                      <div className="wish-item__top">
                        <div className="wish-item__author">
                          <span
                            aria-hidden="true"
                            className="wish-item__dot"
                          />
                          <span>{wish.name}</span>
                        </div>
                        <time
                          className="wish-item__date"
                          dateTime={wish.createdAt}
                        >
                          {formatWishDate(wish.createdAt)}
                          {wish.updatedAt && wish.updatedAt !== wish.createdAt
                            ? ' · editado'
                            : ''}
                        </time>
                      </div>

                      <p className="wish-item__text">{wish.text}</p>

                      <div className="wish-item__actions">
                        <button
                          aria-label={`Editar deseo de ${wish.name}`}
                          className="wish-item__action"
                          onClick={() => handleEdit(wish)}
                          type="button"
                        >
                          <Icon name="pencil" size={15} />
                          Editar
                        </button>
                        <button
                          aria-label={`Borrar deseo de ${wish.name}`}
                          className="wish-item__action wish-item__action--delete"
                          onClick={() => requestDelete(wish)}
                          type="button"
                        >
                          <Icon name="trash" size={15} />
                          Borrar
                        </button>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}

            {manualCopy && (
              <div className="copy-fallback">
                <div className="copy-fallback__header">
                  <label htmlFor="manual-copy">
                    Copia manualmente este texto
                  </label>
                  <button
                    className="text-button"
                    onClick={() => setManualCopy('')}
                    type="button"
                  >
                    Ocultar
                  </button>
                </div>
                <textarea
                  className="field field--textarea copy-fallback__field"
                  id="manual-copy"
                  onFocus={(event) => event.currentTarget.select()}
                  readOnly
                  rows={6}
                  value={manualCopy}
                />
              </div>
            )}

            <p className="wish-vault__note">
              <Icon name="info" size={14} />
              Si cambias de navegador o borras los datos del sitio, tus deseos
              no estarán allí. Usa «Copiar para WhatsApp» para guardar una
              copia.
            </p>
          </section>
        </div>
      </div>

      <Dialog
        className="dialog-panel--confirm"
        describedBy="delete-wish-description"
        labelledBy="delete-wish-title"
        onClose={closeDeleteDialog}
        open={deleteOpen}
      >
        <p className="dialog-kicker">Cápsula 2027</p>
        <h2 className="dialog-title" id="delete-wish-title">
          ¿Borrar este deseo?
        </h2>
        <p className="dialog-description" id="delete-wish-description">
          Esta acción no se puede deshacer. El deseo desaparecerá de este
          navegador.
        </p>
        {deleteCandidate && (
          <blockquote className="dialog-quote">
            “{deleteCandidate.text}”
            <cite>— {deleteCandidate.name}</cite>
          </blockquote>
        )}
        <div className="dialog-actions">
          <button
            className="button button--ghost"
            data-autofocus
            onClick={closeDeleteDialog}
            type="button"
          >
            Cancelar
          </button>
          <button
            className="button button--danger"
            onClick={confirmDelete}
            type="button"
          >
            <Icon name="trash" size={17} />
            Borrar deseo
          </button>
        </div>
      </Dialog>
    </section>
  );
}
