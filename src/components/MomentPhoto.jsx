import { availablePhotos } from '../generated/publicAssets.js';
import { assetUrl } from '../lib/assets.js';
import { Icon } from './Icons.jsx';

/**
 * Resuelve la fuente y el texto alternativo de una postal. Si el archivo
 * configurado no existe, usa la ilustración SVG de respaldo: nunca se pide un
 * recurso ausente ni se muestra una imagen rota.
 */
export function resolvePostcard(item) {
  const hasCustomPhoto = availablePhotos.includes(item.file);
  return {
    src: hasCustomPhoto
      ? assetUrl(`photos/${item.file}`)
      : assetUrl(item.fallback),
    alt: hasCustomPhoto ? item.photoAlt : item.fallbackAlt,
  };
}

/**
 * Una postal del mosaico editorial con dos estados posibles (foto o fallback).
 * El botón de ampliar abre el lightbox accesible que App monta con Dialog.
 */
export function MomentPhoto({ item, priority = false, onOpen }) {
  const { src, alt } = resolvePostcard(item);

  return (
    <figure className={`postcard postcard--${item.id}`}>
      <div className="postcard__frame">
        <img
          alt={alt}
          className="postcard__image"
          decoding="async"
          draggable="false"
          loading={priority ? 'eager' : 'lazy'}
          src={src}
        />
        {onOpen && (
          <button
            aria-label={`Ampliar postal: ${item.caption}`}
            className="postcard__zoom"
            onClick={() => onOpen(item)}
            type="button"
          >
            <Icon name="arrowUpRight" size={16} />
          </button>
        )}
      </div>
      <figcaption className="postcard__caption">
        <span className="postcard__note">{item.note}</span>
        <span className="postcard__text">{item.caption}</span>
      </figcaption>
    </figure>
  );
}
