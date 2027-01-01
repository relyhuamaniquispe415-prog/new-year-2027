/**
 * Postales de la sección «Tres formas de decir Feliz 2027».
 *
 * `file` es el nombre exacto dentro de public/photos/. Mientras no exista, la
 * app muestra `fallback` sin lanzar peticiones 404. Ejecuta
 * `npm run assets:sync` (o reinicia `npm run dev`) tras añadir o cambiar fotos.
 * Las postales actuales son versiones WebP optimizadas de las imágenes que
 * estaban en public/photos/image2.png, image4.png e image6.png.
 */
export const gallery = [
  {
    id: 'arbol',
    file: 'postal-arbol.webp',
    fallback: 'photos/fallback-1.svg',
    note: 'Postal 01',
    caption: 'Un árbol, mil luces y el mismo deseo de siempre.',
    photoAlt:
      'Árbol de Navidad iluminado junto a un mensaje dorado de Feliz y Próspero Año Nuevo 2027.',
    fallbackAlt:
      'Ilustración de cuatro personas brindando frente a una luna dorada, alrededor de una mesa.',
  },
  {
    id: 'brindis',
    file: 'postal-brindis.webp',
    fallback: 'photos/fallback-2.svg',
    note: 'Postal 02',
    caption: 'Por lo vivido. Por todo lo que viene.',
    photoAlt:
      'Dos copas de champán brindando junto a una felicitación de Feliz 2027.',
    fallbackAlt:
      'Ilustración de una fiesta bajo fuegos artificiales, con manos levantadas y confeti.',
  },
  {
    id: 'globos',
    file: 'postal-globos.webp',
    fallback: 'photos/fallback-1.svg',
    note: 'Postal 03',
    caption: 'Que el 2027 llegue con motivos para celebrar.',
    photoAlt: 'Globos metálicos dorados con la cifra 2027 sobre un fondo claro.',
    fallbackAlt:
      'Ilustración de cuatro personas brindando frente a una luna dorada, alrededor de una mesa.',
  },
];
