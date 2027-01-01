/**
 * Sincroniza los archivos opcionales de public/ con el código de la app.
 *
 * Así evitamos peticiones 404 cuando todavía no existen las fotos ni el audio:
 * los componentes consultan este manifiesto generado antes de pedir el archivo.
 * Se ejecuta automáticamente con `npm run dev` y `npm run build`.
 */
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(projectRoot, 'public');
const outputFile = path.join(projectRoot, 'src', 'generated', 'publicAssets.js');

let photos = [];
try {
  const entries = await readdir(path.join(publicDir, 'photos'), {
    withFileTypes: true,
  });
  photos = entries
    .filter(
      (entry) =>
        entry.isFile() && /\.(webp|png|jpe?g|avif)$/i.test(entry.name),
    )
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
} catch {
  photos = [];
}

let audioFiles = [];
try {
  const entries = await readdir(path.join(publicDir, 'audio'), {
    withFileTypes: true,
  });
  audioFiles = entries
    .filter(
      (entry) =>
        entry.isFile() && /\.(mp3|m4a|ogg|wav)$/i.test(entry.name),
    )
    .map((entry) => entry.name)
    .sort((a, b) => {
      const aChime = /^chime\./i.test(a);
      const bChime = /^chime\./i.test(b);
      if (aChime !== bChime) return aChime ? -1 : 1;
      return a.localeCompare(b);
    });
} catch {
  audioFiles = [];
}

const hasCustomAudio = audioFiles.length > 0;

const source = [
  '// Archivo generado por scripts/sync-public-assets.mjs. No editar a mano.',
  '// Vuelve a ejecutar `npm run assets:sync` tras añadir fotos o audio.',
  `export const availablePhotos = ${JSON.stringify(photos, null, 2)};`,
  `export const availableAudio = ${JSON.stringify(audioFiles, null, 2)};`,
  '',
].join('\n');

await mkdir(path.dirname(outputFile), { recursive: true });
await writeFile(outputFile, source, 'utf8');

console.log(
  `[assets] ${photos.length} foto(s) detectada(s) · audio ${hasCustomAudio ? audioFiles[0] : 'sintetizado'}.`,
);
