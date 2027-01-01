/**
 * Construye la URL de un archivo de public/ respetando la base de Vite.
 * GitHub Pages sirve el sitio en /ano-nuevo-2027/, no en la raíz del dominio.
 */
export function assetUrl(path = '') {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  const cleanPath = String(path).replace(/^\/+/, '');
  return `${base}${cleanPath}`;
}
