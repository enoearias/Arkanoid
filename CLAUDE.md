# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

Juego tipo Arkanoid/Breakout en HTML, CSS y JavaScript puro — **cero dependencias**, sin build, sin package manager. Implementado con 3 specs completadas.

## Ejecutar

Abrir el `index.html` en navegador. Si la carga del spritesheet falla por CORS (`file://` + `getImageData`/canvas), servir con un server estático, p.ej. `python -m http.server`.

No hay tests, lint ni build.

## Archivos principales

- `index.html` — punto de entrada; carga `assets/spritesheet.js` y `game.js`.
- `game.js` — toda la lógica del juego (loop, física, render, input).
- `styles.css` — estilos mínimos.

## Assets (`assets/assets/`)

- `spritesheet-breakout.png` — atlas de sprites.
- `spritesheet.js` — script global (sin módulos ES) que expone:
  - `SPRITES`: coords `{sx, sy, sw, sh}` de `paddle`, `ball` y `blocks.<color>` (gray, red, yellow, cyan, magenta, hotpink, green).
  - `EXPLOSION_FRAMES[color]`: 4 frames de animación de explosión por color; `EXPLOSION_DURATION = 150` (ms).
  - `loadSpritesheet(cb)`: carga async, copia la imagen a un canvas offscreen; llama `cb` al terminar.
  - `drawSprite(ctx, name, x, y, w, h)`: nombres `'paddle'`, `'ball'`, `'block_<color>'`.
  - `drawFrame(ctx, frame, x, y, w, h)`: dibuja un frame arbitrario (p.ej. de explosión).
- `sounds/ball-bounce.mp3`, `sounds/break-sound.mp3`.

**Rutas:** `spritesheet.js` usa `'assets/assets/spritesheet-breakout.png'`; los `.mp3` están en `assets/assets/sounds/`.

## Features implementadas

### SPEC 01 — MVP jugable
- Pantallas: inicio, jugando y game over.
- Paleta controlable con ←/→ y ratón (posición X).
- 60 bloques (10 × 6) con colores aleatorios de 7 disponibles.
- Sistema de 3 vidas; al agotarlas → Game Over.
- Victoria al romper todos los bloques → vuelve al inicio.
- HUD con score y vidas.
- Sprites del spritesheet para paleta, pelota y bloques.

### SPEC 02 — Animación de explosión
- Al destruir un bloque se reproduce una animación de 4 frames en su posición exacta.
- Usa `EXPLOSION_FRAMES[color]` y `drawFrame`; duración 150 ms.
- Múltiples explosiones simultáneas en `GameState.explosions[]`.
- El bloque desaparece al instante; la animación es puramente cosmética.

### SPEC 03 — Sonido y progresión por niveles
- `ball-bounce.mp3` al rebotar en paredes y paleta; `break-sound.mp3` al destruir bloque.
- Sonido disparado con `playSound(sfx)` que hace `sfx.currentTime = 0; sfx.play().catch(() => {})`.
- **10 niveles** calculados desde la puntuación: `nivel = min(10, floor(score / 300) + 1)`.
- Velocidad de pelota por nivel: `speed = BASE_SPEED * (1 + (nivel - 1) * 0.15)`.
- Anchura de paleta decrece: `paddleW = ORIGINAL_W * (1 - (nivel - 1) * (0.5 / 9))`.
- HUD muestra nivel (LVL X) junto a score y vidas.
- La mecánica de "velocidad cada 10 bloques" del SPEC 01 fue eliminada; nivel, velocidad y anchura se recalculan en cada frame desde `score`.

## Estado del GameState

```js
GameState {
  screen: 'start' | 'playing' | 'gameover',
  score: number,
  lives: number,            // inicia en 3
  paddle: { x, y, w, h },
  ball:   { x, y, vx, vy, speed },
  blocks: Block[],          // 60 elementos (10 cols × 6 filas)
  explosions: Explosion[],  // animaciones en curso
}
```

No hay persistencia; el estado vive solo en memoria.
