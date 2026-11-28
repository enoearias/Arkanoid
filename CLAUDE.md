# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

Juego tipo Arkanoid/Breakout en HTML, CSS y JavaScript puro — **cero dependencias**, sin build, sin package manager. Aún no implementado: solo existen assets.

## Ejecutar

Abrir el `index.html` en navegador. Si la carga del spritesheet falla por CORS (`file://` + `getImageData`/canvas), servir con un server estático, p.ej. `python -m http.server`.

No hay tests, lint ni build.

## Assets existentes (`assets/assets/`)

- `spritesheet-breakout.png` — atlas de sprites.
- `spritesheet.js` — script global (sin módulos ES) que expone:
  - `SPRITES`: coords `{sx, sy, sw, sh}` de `paddle`, `ball` y `blocks.<color>` (gray, red, yellow, cyan, magenta, hotpink, green).
  - `EXPLOSION_FRAMES[color]`: 4 frames de animación de explosión por color; `EXPLOSION_DURATION = 150` (ms).
  - `loadSpritesheet(cb)`: carga async, copia la imagen a un canvas offscreen; llama `cb` al terminar.
  - `drawSprite(ctx, name, x, y, w, h)`: nombres `'paddle'`, `'ball'`, `'block_<color>'`.
  - `drawFrame(ctx, frame, x, y, w, h)`: dibuja un frame arbitrario (p.ej. de explosión).
- `sounds/ball-bounce.mp3`, `sounds/break-sound.mp3`.

**Ojo con rutas:** `loadSpritesheet` usa `'assets/spritesheet-breakout.png'` relativo al HTML. Con la estructura actual (`assets/assets/...`), el `index.html` debe ir dentro de `assets/`, o hay que mover/ajustar la carpeta o la ruta.
