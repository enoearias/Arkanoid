# Sonido y progresión por niveles

**State:** Implementado  
**Date:** 2026-11-30  
**Depends on:** SPEC 01, SPEC 02  
**Objective:** Añadir efectos de sonido al rebotar y al destruir bloques, e implementar 10 niveles con velocidad y tamaño de paleta determinados por puntuación acumulada.

---

## Scope

**Dentro:**
- Reproducir `ball-bounce.mp3` al rebotar en paredes y paleta
- Reproducir `break-sound.mp3` al destruir un bloque
- 10 niveles calculados automáticamente desde la puntuación: `nivel = min(10, floor(score / 300) + 1)`
- Velocidad de pelota fija por nivel: `speed = BASE_SPEED * (1 + (nivel - 1) * 0.15)`
- Anchura de paleta que decrece linealmente: `paddleW = ORIGINAL_W * (1 - (nivel - 1) * (0.5 / 9))`
- HUD muestra el nivel actual junto a score y vidas
- Al completar el nivel 10 (score ≥ 2700 + bloques suficientes para llegar), la victoria regresa a la pantalla de inicio igual que hoy

**Fuera:**
- Música de fondo o pistas por nivel
- Pantalla de transición entre niveles (el nivel sube de forma transparente durante la partida)
- Variación de puntos por color de bloque
- Pausa forzada al subir de nivel
- Persistencia del nivel entre sesiones

---

## Data model

La mecánica "velocidad aumenta cada 10 bloques" de SPEC 01 queda **eliminada**; `ball.speed` se recalcula en cada tick desde el nivel.

```js
// Constantes nuevas en game.js
const BASE_SPEED   = /* valor actual de ball.speed al inicio */;
const ORIGINAL_PADDLE_W = /* valor actual de paddle.w al inicio de partida */;

// Derivados — calculados en cada frame, no almacenados en GameState
const level   = Math.min(10, Math.floor(GameState.score / 300) + 1);
const speed   = BASE_SPEED * (1 + (level - 1) * 0.15);
const paddleW = ORIGINAL_PADDLE_W * (1 - (level - 1) * (0.5 / 9));
```

`GameState` no recibe campos nuevos. `blocksDestroyed` puede eliminarse si ya no sirve para nada más; si se usa para otras cosas, se conserva sin cambios.

```js
// Instancias de Audio — creadas una vez al cargar, reutilizadas
const sfxBounce = new Audio('assets/assets/sounds/ball-bounce.mp3');
const sfxBreak  = new Audio('assets/assets/sounds/break-sound.mp3');
```

---

## Implementation plan

1. **Rutas de audio** — verificar la ruta real de los `.mp3` en el repo (están en `assets/assets/sounds/`). Crear `sfxBounce` y `sfxBreak` como constantes globales al inicio de `game.js` con `new Audio(ruta)`. No hace falta cargarlos explícitamente; el navegador los carga cuando se llama `.play()`.

2. **Helper `playSound(sfx)`** — función que hace `sfx.currentTime = 0; sfx.play().catch(() => {})`. El `.catch` silencia el error de autoplay policy sin romper el juego.

3. **Disparar `sfxBounce`** — en los tres puntos donde la pelota invierte dirección sin destruir bloque: rebote en pared superior, rebote en pared lateral (izquierda/derecha) y rebote en paleta. Añadir `playSound(sfxBounce)` en cada uno.

4. **Disparar `sfxBreak`** — en el punto donde se escribe `block.alive = false` (junto a `spawnExplosion`). Añadir `playSound(sfxBreak)` inmediatamente después.

5. **Eliminar mecánica de velocidad por bloques** — borrar el bloque condicional que incrementaba `ball.speed` cada 10 bloques. Extraer el valor actual de velocidad inicial como constante `BASE_SPEED`.

6. **Extraer `ORIGINAL_PADDLE_W`** — en `startGame()`, leer `paddle.w` justo al asignarlo y guardarlo en la constante `ORIGINAL_PADDLE_W`.

7. **Recalcular nivel, velocidad y paleta en cada frame** — al inicio de `update(now)`, antes de mover la pelota:
   ```js
   const level   = Math.min(10, Math.floor(GameState.score / 300) + 1);
   GameState.ball.speed  = BASE_SPEED * (1 + (level - 1) * 0.15);
   GameState.paddle.w    = ORIGINAL_PADDLE_W * (1 - (level - 1) * (0.5 / 9));
   ```
   El vector de velocidad `(vx, vy)` debe rescalarse para que su módulo sea siempre `ball.speed`.

8. **HUD — mostrar nivel** — en `renderPlaying()`, añadir "LVL X" al lado de score y vidas.

9. **Condición de victoria al nivel 10** — la condición existente "todos los bloques destruidos → volver al inicio" ya cubre esto. Sin cambios necesarios; documentar que la victoria completa ocurre solo cuando score ≥ 2700 y se limpian los bloques.

---

## Acceptance criteria

- [ ] Al rebotar en la pared superior se escucha `ball-bounce.mp3`
- [ ] Al rebotar en las paredes laterales se escucha `ball-bounce.mp3`
- [ ] Al rebotar en la paleta se escucha `ball-bounce.mp3`
- [ ] Al destruir un bloque se escucha `break-sound.mp3`
- [ ] Si el navegador bloquea autoplay, el juego sigue funcionando sin errores en consola
- [ ] El HUD muestra el nivel actual (1–10) durante la partida
- [ ] Con score 0–299 el nivel es 1; con score 300–599 el nivel es 2; con score 2700+ el nivel es 10
- [ ] La velocidad de la pelota en nivel 10 es ~2.35× la velocidad en nivel 1
- [ ] La anchura de la paleta en nivel 10 es ~50% de la anchura en nivel 1
- [ ] La paleta no pierde su posición central ni sale de los bordes al reducirse
- [ ] El incremento de velocidad por cada 10 bloques del spec 01 ya no existe
- [ ] Al completar el nivel 10 (todos los bloques rotos) se muestra el overlay de victoria y vuelve al inicio

---

## Decisions taken and discarded

- **Progresión por puntuación (no por bloques limpios)**: el usuario eligió umbrales cada 300 puntos. Permite subir de nivel en la misma pantalla de bloques sin necesidad de transición.
- **`new Audio()` sobre Web Audio API**: elegido por simplicidad; suficiente para efectos cortos. Web Audio añadiría latencia de setup sin beneficio observable.
- **`sfx.currentTime = 0` antes de `.play()`**: permite reiniciar el sonido si se activa mientras aún está reproduciéndose (p.ej. rebotes rápidos). Sin esto el segundo `.play()` sería ignorado por algunos navegadores.
- **Nivel calculado en tiempo de ejecución (no en GameState)**: nivel, velocidad y anchura se derivan de `score` en cada frame. Evita sincronización entre campos y simplifica el reset de partida.
- **`blocksDestroyed` conservado o eliminado**: no tiene uso tras eliminar la mecánica por bloques; se borra a menos que otro sistema dependa de él.
- **Paleta no se centra al subir de nivel**: la posición X no cambia; solo la anchura. Si la paleta queda parcialmente fuera del canvas, el clamp de posición existente la corrige en el siguiente frame.

---

## Identified risks

- **Autoplay policy**: los navegadores modernos bloquean `.play()` antes de un gesto del usuario. El `.catch(() => {})` en `playSound` previene crash; el primer sonido puede no reproducirse si el usuario no ha interactuado aún con la página (en la práctica, el Enter o clic para iniciar ya cuenta como gesto).
- **Rescalado de vector de velocidad**: al cambiar `ball.speed` a mitad de trayectoria hay que renormalizar `(vx, vy)`. Si se olvida, la pelota puede acelerar de forma no lineal.
