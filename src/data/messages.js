/**
 * Dedicatorias de la sección «Un brindis para cada quien».
 *
 * Edita, añade o elimina objetos con toda libertad. Mantén un `id` único por
 * tarjeta y usa colores hexadecimales legibles sobre fondo oscuro.
 *
 * Campos:
 * - label:        etiqueta corta que aparece arriba en la tarjeta.
 * - name:         persona o grupo al que va dedicada.
 * - relationship: una pista breve sobre quién es.
 * - initials:     una o dos letras para el círculo de la firma.
 * - accent:       color de acento de la tarjeta.
 * - message:      el texto de la dedicatoria.
 */
export const messages = [
  {
    id: 'mama',
    label: 'Para mamá',
    name: 'Mamá',
    relationship: 'Nuestro centro de gravedad',
    initials: 'M',
    accent: '#b88a3b',
    message:
      'Gracias por enseñarnos que el amor también se sirve caliente y que siempre hay un plato más en la mesa. Este año, que la vida te devuelva todo lo que nos das.',
  },
  {
    id: 'papa',
    label: 'Para papá',
    name: 'Papá',
    relationship: 'El que siempre tiene un plan (y un chiste)',
    initials: 'P',
    accent: '#b96b58',
    message:
      'Por los abrazos que arreglan sin decir nada y las historias que repetimos con gusto. Que el 2027 te encuentre con la música alta y la risa más alta todavía.',
  },
  {
    id: 'hermanos',
    label: 'Para mis hermanos',
    name: 'Hermanos',
    relationship: 'Cómplices de toda la vida',
    initials: 'H',
    accent: '#4d8c86',
    message:
      'Con ustedes las discusiones duran cinco minutos y las anécdotas, toda la vida. Que nunca nos falten motivos para celebrar ni pretextos para quedarnos un rato más.',
  },
  {
    id: 'abuelos',
    label: 'Para los abuelos',
    name: 'Abuelos',
    relationship: 'La raíz de todo lo bueno',
    initials: 'A',
    accent: '#718c4a',
    message:
      'Su mesa es nuestro lugar favorito del mundo. Gracias por la paciencia, los consejos dichos bajito y los postres que saben a infancia. Que el año nuevo los cuide tanto como ustedes nos cuidan.',
  },
  {
    id: 'amigos',
    label: 'Para la tropa',
    name: 'Amigos de siempre',
    relationship: 'Los que aparecen y se quedan',
    initials: 'T',
    accent: '#5a7da1',
    message:
      'No hicieron falta muchos planes: bastaba una llamada para llenar la noche. Que el 2027 nos traiga más viajes improvisados, más cumpleaños sorpresa y la misma certeza de que estamos para lo bueno y lo difícil.',
  },
  {
    id: 'tu',
    label: 'Para ti',
    name: 'Tú, que estás aquí',
    relationship: 'La persona que faltaba en la mesa',
    initials: 'TÚ',
    accent: '#9a6b86',
    message:
      'No importa si llegaste hace cinco minutos o si eres parte de esta historia desde siempre. Que este año te abrace despacio, te sorprenda bonito y te deje muchas razones para brindar.',
  },
];
