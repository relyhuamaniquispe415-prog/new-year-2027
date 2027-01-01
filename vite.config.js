import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

/**
 * En desarrollo, escucha public/photos y public/audio. Al añadir o quitar una
 * foto o un MP3 regenera el manifiesto y recarga la página: el archivo nuevo se
 * usa al instante, sin reiniciar el servidor ni tocar código.
 * En build no se ejecuta: el script prebuild ya sincroniza el manifiesto.
 */
function publicAssetsWatchPlugin() {
  let timer;

  return {
    name: 'public-assets-watch',
    apply: 'serve',
    configureServer(server) {
      const publicDir = path.resolve(projectRoot, 'public');
      const syncScript = path.join(projectRoot, 'scripts', 'sync-public-assets.mjs');

      const refresh = (file) => {
        const normalized = path.resolve(file);
        const insidePhotos = normalized.startsWith(path.join(publicDir, 'photos') + path.sep);
        const insideAudio = normalized.startsWith(path.join(publicDir, 'audio') + path.sep);
        if (!insidePhotos && !insideAudio) return;

        clearTimeout(timer);
        timer = setTimeout(() => {
          try {
            execFileSync(process.execPath, [syncScript], {
              cwd: projectRoot,
              stdio: 'inherit',
            });
            server.ws.send({ type: 'full-reload' });
          } catch (error) {
            server.config.logger.error(`[assets] ${error.message}`);
          }
        }, 180);
      };

      server.watcher.add(publicDir);
      server.watcher.on('add', refresh);
      server.watcher.on('unlink', refresh);
    },
  };
}

// El nombre del repositorio de GitHub Pages debe ser `ano-nuevo-2027`.
// Si lo cambias, actualiza también esta base (con las dos barras).
export default defineConfig({
  base: '/ano-nuevo-2027/',
  plugins: [react(), publicAssetsWatchPlugin()],
  build: {
    target: 'es2020',
    cssCodeSplit: true,
  },
});
