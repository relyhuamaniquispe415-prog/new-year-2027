# Noche de Deseos 2027

**Sitio publicado:** [https://relyhuamaniquispe415-prog.github.io/new-year-2027/](https://relyhuamaniquispe415-prog.github.io/new-year-2027/)

Una experiencia web estática para recibir el Año Nuevo en familia y con amigos. Portada fotográfica, cuenta atrás real, dedicatorias arrastrables, fuegos artificiales en Canvas, una cápsula de deseos que vive en el navegador y un despliegue gratuito en GitHub Pages.

![Vista previa de Noche de Deseos 2027](public/og-image.png)

## Lo que incluye

- **Cuenta atrás en tiempo real** hacia el próximo 1 de enero a las 00:00 (hora local), con disparo exacto de medianoche, botón **Revivir medianoche** y modo después de medianoche: si la página se abre pasada la medianoche, apunta directamente al siguiente 1 de enero (2028) sin popup automático ni ceros congelados.
- **Fuegos artificiales en Canvas 2D**: estallidos al hacer clic o tocar, ráfagas ambientales, una secuencia dorada especial de medianoche y **explosiones sincronizadas con el beat de la música**. Se pintan **por encima de las tarjetas y secciones** (con fusión aditiva para no tapar la lectura), sin bloquear clics; la cabecera, los avisos y los modales siguen quedando por encima. Se pausan al ocultar la pestaña.
- **Mazo de dedicatorias** con `motion/react`: arrastre con umbral de distancia/velocidad, botones anterior/siguiente, navegación con flechas del teclado, resortes y confeti.
- **Cápsula de deseos** persistida en `localStorage`: crear, editar, borrar con confirmación, copiar para WhatsApp y fallback manual si el portapapeles está bloqueado.
- **Música automática con plan B para autoplay**: al cargar intenta reproducir `public/audio/musica-2027.mp3`; si Chrome/Safari lo bloquea, el primer toque, clic o tecla en cualquier parte de la página la inicia automáticamente y un aviso discreto lo explica. El navegador no permite saltarse esa política sin interacción previa.
- **Beats → fuegos artificiales**: un `AnalyserNode` mide el flujo de energía grave/medio-grave en tiempo real y emite un beat por cada golpe rítmico; cada beat lanza una explosión cuya intensidad modula tamaño y duración.
- **Portada cinematográfica y postales editoriales**: las imágenes aportadas se optimizaron a WebP y se integraron en una portada a sangre y un mosaico de tres postales ampliables en un lightbox accesible. Si falta una postal, entra una ilustración SVG local sin provocar 404 ni imágenes rotas.
- **Accesibilidad**: HTML semántico, foco visible, modales con trampa de foco/Escape/bloqueo de scroll, objetivos táctiles cómodos y soporte real de `prefers-reduced-motion`.
- **Open Graph listo para WhatsApp**, favicon propio, fuente local y diseño mobile-first con CSS nativo.

## Stack

- [React 19](https://react.dev/) + [Vite 8](https://vite.dev/)
- [`motion`](https://motion.dev/) (`motion/react`) para animaciones, gestos y `AnimatePresence`
- CSS nativo con variables `:root` (sin Tailwind ni librerías de UI)
- `@fontsource-variable/fraunces` + `@fontsource-variable/manrope`: tipografías incluidas en el bundle, sin CDN
- Canvas 2D + Web Audio API + `localStorage`; cero backend, cero cookies, cero secretos

## Probar en local

Requisitos: Node.js `^20.19.0 || >=22.12.0` (recomendado Node 22 LTS) y npm.

```bash
npm install
npm run dev
```

Abre exactamente **http://localhost:5173/new-year-2027/**. La ruta `/new-year-2027/` es necesaria porque Vite usa la misma base que GitHub Pages; si el puerto 5173 está ocupado, Vite mostrará el puerto alternativo en la terminal.

Para comprobar la compilación de producción:

```bash
npm run build
npm run preview
```

La vista previa queda en **http://localhost:4173/new-year-2027/** y sirve exactamente el contenido de `dist/`.

Verificación rápida completa:

```bash
npm install && npm run build
```

## Personalizar

### 1. Dedicatorias

Edita `src/data/messages.js`. Cada objeto tiene:

| Campo | Uso |
| --- | --- |
| `id` | Identificador único de la tarjeta. |
| `label` | Etiqueta superior, por ejemplo `Para mamá`. |
| `name` | Persona o grupo protagonista. |
| `relationship` | Descripción breve que aparece bajo el nombre. |
| `initials` | Una o dos letras del círculo de la firma. |
| `accent` | Color hexadecimal del acento de la tarjeta. |
| `message` | Texto de la dedicatoria. |

Puedes añadir, quitar o reordenar tarjetas. La interfaz se adapta a cualquier cantidad; con una sola tarjeta los controles de avance se desactivan automáticamente.

### 2. Fotos

Las imágenes aportadas (`image1.png` … `image6.png`) se revisaron y optimizaron. Se usaron la 1, 2, 4 y 6:

| Archivo final en `public/photos/` | Origen | Uso |
| --- | --- | --- |
| `portada-2027.webp` | `image1.png` | Fondo a sangre de la portada. |
| `postal-arbol.webp` | `image2.png` (recorte inferior para retirar la marca) | Postal vertical del mosaico. |
| `postal-brindis.webp` | `image4.png` (recorte del marco) | Postal horizontal del mosaico. |
| `postal-globos.webp` | `image6.png` | Postal pequeña del mosaico. |

`image3.png` (calendario en ruso) e `image5.png` (marca de agua de stock) no se muestran: no encajaban con un resultado profesional en español. Los seis originales se conservan fuera del despliegue, en `originales/`, para que decidas.

Para cambiar las postales, reemplaza los cuatro archivos WebP manteniendo sus nombres o edita `src/data/gallery.js` (`file`, `fallback`, `photoAlt`, `fallbackAlt`, `caption`, `note`). La portada se referencia en `src/App.jsx` como `photos/portada-2027.webp`. Para que el mosaico mantenga sus proporciones, ajusta `aspect-ratio` en `src/styles/editorial.css` si usas imágenes con otra relación.

Si añades o quitas fotos con `npm run dev` en marcha, el plugin de Vite las detecta, regenera el manifiesto y recarga la página automáticamente. También puedes ejecutar `npm run assets:sync` a mano. `npm run build` lo hace antes de compilar.

### 3. Música y audio de medianoche

1. Deja tu archivo en `public/audio/`. Sirve cualquier nombre y formato habitual: `.mp3`, `.m4a`, `.ogg` o `.wav`. Si hay varios, `chime.*` tiene prioridad.
2. Con `npm run dev` en marcha no tienes que hacer nada más: el plugin de Vite detecta el archivo, regenera el manifiesto y recarga la página. Para producción, `npm run build` lo detecta antes de compilar.
3. La pista se reproduce sola si el navegador lo permite. Si no, aparece **«Activa la música · Toca en cualquier lugar para escucharla»** y el primer gesto en cualquier parte de la página la inicia; también puedes pulsar el botón **Música** de la cabecera. Una vez iniciada, el botón sirve para pausar o reanudar.
4. Las pistas de más de 12 s se reproducen en bucle; las cortas funcionan como campana puntual. El botón y el aviso desaparecen cuando el audio ya está sonando.
5. La reproducción no se reinicia al guardar deseos, cambiar de dedicatoria, abrir el lightbox ni pulsar **Revivir medianoche**. Si el sistema suspende el audio al ocultar la pestaña o bloquear la pantalla, al volver se intenta reanudar en el mismo punto.

El proyecto incluye `public/audio/musica-2027.mp3` (33 min 17 s, 120 kbps). Para cambiarlo, reemplázalo por otro archivo con el mismo nombre o deja cualquier otro audio en `public/audio/`. Si no hay ninguno, entra la campana de tres notas sintetizada con Web Audio API y no se pide ningún archivo inexistente.

**Sobre el autoplay:** los navegadores (Chrome incluido) bloquean el sonido automático en visitas nuevas sin interacción; no existe una forma legítima de saltarse esa política. Esta implementación intenta reproducir igualmente, y cuando el navegador lo bloquea convierte el primer gesto cotidiano (tocar, hacer clic o pulsar una tecla) en el desbloqueo. Si el visitante ya interactuó con el sitio o el navegador permite autoplay, suena sin hacer nada.

### 4. Imagen para redes y WhatsApp

`public/og-image.png` es una tarjeta de 1200 × 630 px. Puedes reemplazarla por otra del mismo tamaño. La plantilla editable con la que se generó está en `scripts/og-card.html`.

Las etiquetas Open Graph están en `index.html`. GitHub Pages sirve el sitio en un subdirectorio y no conocemos tu usuario antes de publicar, así que `og:image` se resuelve con `%BASE_URL%og-image.png` → `/new-year-2027/og-image.png`. La mayoría de clientes modernos resuelven esa ruta contra la URL de la página; si un cliente antiguo exige una URL absoluta, edita las etiquetas `og:image` y `twitter:image` de `index.html` con tu URL final de GitHub Pages.

### 5. Textos, colores y marca

- Marca, hero, navegación, secciones y pie: `src/App.jsx`.
- Paleta, tipografías, medidas y radios base: bloque `:root` al inicio de `src/styles/global.css`.
- Dirección editorial final (portada fotográfica, franja de cuenta atrás, postales, tarjetas de papel y superficies planas): `src/styles/editorial.css`.
- Animaciones ambientales y reglas de movimiento reducido: `src/styles/animations.css`.
- Tokens de duración, easings y resortes para `motion/react`: `src/lib/motion.js`.

## Subir a GitHub

El repositorio debe llamarse **`new-year-2027`** para que coincida con `base: '/new-year-2027/'` de `vite.config.js`. Si prefieres otro nombre, cambia esa base por `/<tu-repo>/` antes de compilar; las rutas de `public/` se construyen con `import.meta.env.BASE_URL`.

### Opción A · GitHub CLI

Con [GitHub CLI](https://cli.github.com/) instalado y autenticado (`gh auth login`):

```bash
git init
git add .
git commit -m "feat: publicar Noche de Deseos 2027"
git branch -M main
gh auth status
gh repo create new-year-2027 --public --source=. --remote=origin
```

Ese último comando crea el repositorio y configura `origin`, pero **no sube commits** (no lleva `--push`). Antes de publicar, activa Pages con los tres clics de la sección siguiente y después ejecuta `git push -u origin main`.

### Opción B · Crear el repositorio en github.com

1. En GitHub, crea un repositorio público llamado `new-year-2027` **sin** README, `.gitignore` ni licencia iniciales.
2. Desde la carpeta del proyecto, prepara el commit y el remoto (todavía sin `git push`):

```bash
git init
git add .
git commit -m "feat: publicar Noche de Deseos 2027"
git branch -M main
git remote add origin https://github.com/relyhuamaniquispe415-prog/new-year-2027.git
```

Sustituye `relyhuamaniquispe415-prog` por tu nombre de usuario real de GitHub.

## Activar GitHub Pages (3 clics)

Con el repositorio ya creado (vacío, aún sin commits) y el remoto configurado, activa Pages **antes del primer `git push`** para que el primer despliegue salga verde:

1. En el repositorio, clic en **Settings**.
2. En la barra lateral izquierda, clic en **Pages**.
3. En **Build and deployment → Source**, elige **GitHub Actions** (y pulsa **Save** si aparece).

Ahora sí, publica tu rama principal:

```bash
git push -u origin main
```

Ese push dispara el workflow. En cuanto termine en verde, la web estará online en `https://relyhuamaniquispe415-prog.github.io/new-year-2027/`.

Si ya habías hecho `git push` antes de activar Pages y el trabajo de deploy falló, activa Pages con esos mismos clics y ve a **Actions → Deploy static site to GitHub Pages → Run workflow** para relanzarlo.

El workflow `.github/workflows/deploy.yml` se encarga del resto:

- Se dispara con cada push a `main` y también manualmente (`workflow_dispatch`).
- Instala con `npm ci` y compila con `npm run build`.
- Publica `dist/` con las acciones oficiales `configure-pages`, `upload-pages-artifact` y `deploy-pages`.
- Usa los permisos `pages: write`, `id-token: write` y `contents: read`.

Cuando el trabajo **Deploy to GitHub Pages** termine en verde, tu web estará en:

```text
https://relyhuamaniquispe415-prog.github.io/new-year-2027/
```

La URL exacta aparece en la salida del job y en **Settings → Pages**.

## Estructura del proyecto

```text
new-year-2027/
├── .github/workflows/deploy.yml
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── README.md
├── originales/                  # imágenes originales aportadas, fuera de public/
├── public/
│   ├── favicon.svg
│   ├── og-image.png
│   ├── photos/
│   │   ├── portada-2027.webp
│   │   ├── postal-arbol.webp
│   │   ├── postal-brindis.webp
│   │   ├── postal-globos.webp
│   │   ├── fallback-1.svg
│   │   └── fallback-2.svg
│   └── audio/
│       └── musica-2027.mp3
├── scripts/
│   ├── sync-public-assets.mjs
│   └── og-card.html
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── components/
    │   ├── Capsule2027.jsx
    │   ├── Countdown.jsx
    │   ├── Dialog.jsx
    │   ├── FireworksCanvas.jsx
    │   ├── Icons.jsx
    │   ├── MomentPhoto.jsx
    │   ├── SoundToggle.jsx
    │   └── WishCardStack.jsx
    ├── data/
    │   ├── gallery.js
    │   └── messages.js
    ├── generated/publicAssets.js
    ├── lib/
    │   ├── assets.js
    │   ├── beatBus.js
    │   ├── motion.js
    │   └── newYear.js
    └── styles/
        ├── animations.css
        ├── editorial.css
        └── global.css
```

El sitio incluye la pista `public/audio/musica-2027.mp3`; puedes cambiarla por otra en `public/audio/`. Las postales tienen fallback SVG; la portada debe existir (se incluye ya optimizada).

## Detalles técnicos que conviene conocer

- **Sin 404 por assets opcionales**: `scripts/sync-public-assets.mjs` corre en `predev` y `prebuild`, y un plugin de Vite lo relanza al añadir o quitar archivos en desarrollo. Escribe un manifiesto mínimo en `src/generated/publicAssets.js`; los componentes lo consultan antes de pedir una foto o el audio.
- **Rutas compatibles con subdirectorios**: en JavaScript toda ruta de `public/` pasa por `assetUrl()` (`src/lib/assets.js`), que usa `import.meta.env.BASE_URL`. En `index.html`, Vite sustituye `%BASE_URL%` por esa misma base al compilar (favicon, Open Graph y Twitter Card).
- **Fechas**: la cuenta regresiva usa la hora local del visitante y siempre apunta al próximo 1 de enero estrictamente futuro. Al cruzar la medianoche con la página abierta dispara la celebración una sola vez y pasa la cuenta al año siguiente. Si se abre después de las doce, no hay popup automático ni 00:00:00 congelado: se ve directamente la cuenta al próximo año. El temporizador se reprograma por tramos para evitar el límite de ~24,8 días de `setTimeout`.
- **Rendimiento**: el canvas limita el DPR y el presupuesto de píxeles, recicla partículas, reduce la carga en pantallas pequeñas y detiene el bucle cuando no hay nada que dibujar o la pestaña está oculta. Las animaciones de `motion/react` trabajan con transform/opacity; los indicadores y el ecualizador son CSS puro.
- **Capas de los fuegos**: el lienzo es `position: fixed`, `pointer-events: none`, `z-index: 30` y `mix-blend-mode: screen`. `.site__content` no crea contexto de apilamiento, de modo que los fuegos quedan sobre las tarjetas pero por debajo de cabecera (50), toasts (80), modales (100) y enlace de salto (200).
- **Música, autoplay y beats**: el MP3 se reproduce mediante un único `HTMLAudioElement` enrutado por `MediaElementAudioSourceNode → AnalyserNode → GainNode → destino`; no se decodifica en memoria, así que una pista de 33 minutos no consume cientos de MB de RAM. El detector compara el flujo de energía de ≈ 40–360 Hz con una línea base adaptativa, exige un aumento claro y aplica un enfriamiento de 330 ms. `SoundToggle` emite el beat por `beatBus.js` y `FireworksCanvas` lo convierte en una explosión; `App` no se vuelve a renderizar por cada golpe. Con `prefers-reduced-motion` el detector y el lienzo siguen activos, pero cada estallido usa menos partículas.
- **Movimiento reducido**: `MotionConfig reducedMotion="user"` desactiva transformaciones; el arrastre y el confeti se desactivan en `WishCardStack`; los bucles CSS se detienen. Los fuegos artificiales no desaparecen: se dibujan con menos partículas y los beats se siguen detectando. La cuenta atrás, los botones, los formularios y los modales siguen siendo completamente usables.
- **Persistencia local**: los deseos se guardan bajo la clave `new-year-2027:capsula:v1` en `localStorage`. Si el navegador bloquea el almacenamiento, el deseo permanece en pantalla durante la sesión y se avisa con un toast; no se pierde la interactividad.
- **Portapapeles**: se usa `navigator.clipboard.writeText()` en contextos seguros (HTTPS o localhost); si falla, se intenta `document.execCommand('copy')`; si también falla, aparece un textarea con el texto ya seleccionable para copiarlo a mano.
- **Privacidad**: no hay backend, analítica, cookies, fuentes remotas ni peticiones a terceros. Todo lo necesario se sirve desde el mismo GitHub Pages.

## Solución de problemas

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| La página carga en blanco en local | Abriste `http://localhost:5173/` sin la base. | Usa `http://localhost:5173/new-year-2027/`. |
| GitHub Pages muestra 404 en los assets | El repositorio no se llama `new-year-2027` o Pages sigue configurado con «Deploy from a branch». | Ajusta `base` en `vite.config.js` y elige **GitHub Actions** como Source en Settings → Pages. |
| Mis fotos nuevas no aparecen en desarrollo | El manifiesto se generó antes de añadirlas. | Reinicia `npm run dev` o ejecuta `npm run assets:sync` y recarga. |
| No se oye la música | El navegador bloqueó el autoplay o la pista no carga. | Toca en cualquier lugar o pulsa el aviso **Activa la música**. Si no hay archivo, entra la campana sintetizada; si existe pero está dañado, sustitúyelo por un MP3 válido. |
| «Copiar para WhatsApp» no copia | El navegador bloquea el portapapeles. | La app probará el método clásico y, si ambos fallan, mostrará el texto para copiarlo a mano. |
| Los deseos no están en otro dispositivo | `localStorage` es local por navegador. | Es el comportamiento esperado: usa «Copiar para WhatsApp» para compartirlos o guardar una copia. |

## Verificación antes de publicar

```bash
npm install && npm run build
npm run preview
```

En la vista previa:

1. Comprueba la cuenta atrás y pulsa **Revivir medianoche** (fuegos + toast dorado).
2. Activa **Sonido** y verifica que el botón cambia a **Activo**.
3. Arrastra una dedicatoria o usa las flechas; prueba también las flechas del teclado con la tarjeta enfocada.
4. Guarda un deseo, recarga y comprueba que sigue ahí; edítalo, cópialo y bórralo.
5. Activa la emulación `prefers-reduced-motion: reduce` en las DevTools y verifica que todo sigue funcionando; los fuegos se ven con menos partículas.

Hecho con cariño para brindar, recordar y encender fuegos. **Nos vemos en el 2027.**
