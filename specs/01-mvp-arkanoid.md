# MVP Arkanoid Jugable

**State:** Implementado  
**Date:** 2026-11-28  
**Depends on:** —  
**Objective:** Implementar un MVP jugable de Arkanoid con pantallas de inicio y game over, paleta controlable por teclado y ratón, 60 bloques de colores aleatorios, sistema de 3 vidas y puntuación con velocidad creciente.

---

## Scope

**Dentro:**
- Pantalla de bienvenida/inicio con instrucciones
- Pantalla de juego: pelota, paleta, 60 bloques (10 × 6), HUD con score y vidas
- Pantalla de Game Over con score final
- Controles: teclado (←/→) y ratón (paleta sigue cursor X)
- Sistema de 3 vidas; al agotarlas → Game Over → pantalla de inicio
- Victoria al romper todos los bloques → vuelve a pantalla de inicio
- Sprites del spritesheet existente (`paddle`, `ball`, `block_<color>`)
- Velocidad de pelota que aumenta cada 10 bloques rotos
- Colores de bloques aleatorios de los 7 disponibles en cada partida
- Overlay semitransparente de "Game Over" (0 vidas) y "!Ganaste¡" (todos los bloques rotos)

**Fuera:**
- Sonidos (excluidos explícitamente)
- Power-ups
- Múltiples niveles o progresión de niveles
- High scores o persistencia entre sesiones
- Animaciones de explosión (frames existen, quedan para spec futuro)
- Pantalla de victoria separada
- Diferenciación de puntos por color de bloque

---

## Data model

```js
// Estado global — objeto mutable único
GameState {
  screen: 'start' | 'playing' | 'gameover',
  score: number,
  lives: number,            // inicia en 3
  blocksDestroyed: number,  // contador para disparar aumento de velocidad

  paddle: { x, y, w, h },
  ball:   { x, y, vx, vy, speed },  // speed = módulo base; vx/vy se escalan

  blocks: Block[],  // 60 elementos (10 cols × 6 filas)
}

Block {
  x, y, w, h,
  color: string,    // uno de: 'gray','red','yellow','cyan','magenta','hotpink','green'
  alive: boolean,
}
```

No se introduce persistencia; el estado vive solo en memoria durante la sesión.

---

## Implementation plan

1. **Estructura de archivos**: crear `index.html`, `game.js` y `styles.css` en la raíz del proyecto. Parchear `assets/assets/spritesheet.js`: cambiar la ruta interna de `'assets/spritesheet-breakout.png'` a `'assets/assets/spritesheet-breakout.png'` para que funcione con `index.html` en la raíz. Verificar que la página carga sin errores de consola (canvas visible, spritesheet cargado).

2. **Sistema de pantallas**: implementar el bucle `requestAnimationFrame` y un dispatcher que renderiza `start`, `playing` o `gameover` según `GameState.screen`. Las transiciones se gatillan con Enter o clic en el canvas. Sistema funcional aunque las pantallas estén vacías.

3. **Pantalla de inicio**: dibujar título "ARKANOID", instrucciones de control y "Enter o clic para jugar". Pantalla centrada en el canvas.

4. **Paleta**: dibujar con `drawSprite(ctx, 'paddle', …)`; mover con ←/→ (velocidad fija por frame) y seguir la posición X del ratón sobre el canvas. Limitar a los bordes del canvas.

5. **Pelota y física de rebote**: lanzar la pelota al iniciar partida en dirección diagonal. Rebotar en paredes top, left, right y en la paleta (invertir `vy`). Si la pelota cae por el borde inferior: restar 1 vida y relanzar desde el centro; si `lives === 0` → `screen = 'gameover'`. Dibujada con `drawSprite(ctx, 'ball', …)`.

6. **Bloques**: generar 60 bloques en 10 columnas × 6 filas con colores aleatorios al iniciar cada partida. Dibujar con `drawSprite(ctx, 'block_<color>', …)`. Colisión pelota–bloque (AABB): marcar `alive = false`, incrementar `score` y `blocksDestroyed`.

7. **HUD y condición de victoria**: mostrar `score` y `lives` en el canvas durante la partida. Cuando `blocks.filter(b => b.alive).length === 0` → `screen = 'start'` (no game over).

8. **Incremento de velocidad**: cada vez que `blocksDestroyed` sea múltiplo de 10 (y > 0), aumentar `ball.speed` en un 10 %. Establecer un cap en 2× la velocidad inicial para que el juego siga siendo jugable.

9. **Pantalla de Game Over**: mostrar "GAME OVER", score final e instrucción para volver. Enter o clic → reiniciar `GameState` completo y `screen = 'start'`.

---

## Acceptance criteria

- [ ] Abrir `index.html` con un servidor estático no produce errores en consola
- [ ] La pantalla de inicio se muestra al cargar y tras una victoria o game over
- [ ] Presionar Enter o clicar inicia la partida
- [ ] La paleta se mueve con ← → y sigue la posición X del ratón sobre el canvas
- [ ] La pelota rebota en las tres paredes (top, left, right)
- [ ] La pelota rebota en la paleta
- [ ] Al caer la pelota por el borde inferior se pierde 1 vida y la pelota se relanza
- [ ] Con 0 vidas restantes se muestra la pantalla de Game Over con el score final
- [ ] Se generan 60 bloques (10 × 6) con colores aleatorios al iniciar cada partida
- [ ] Al colisionar pelota–bloque, el bloque desaparece y el score sube
- [ ] Al destruir todos los bloques la partida termina y vuelve a la pantalla de inicio
- [ ] La velocidad de la pelota aumenta cada 10 bloques destruidos
- [ ] La velocidad no supera 2× la velocidad inicial
- [ ] La pantalla de Game Over permite volver al inicio con Enter o clic

---

## Decisions taken and discarded

- **Ruta del spritesheet**: se parchea `spritesheet.js` para usar `assets/assets/spritesheet-breakout.png`, manteniendo `index.html` en la raíz. Alternativa descartada: mover `index.html` dentro de `assets/` (complicaría la estructura).
- **Pantalla de victoria**: no hay pantalla separada; al ganar se vuelve directamente al inicio. Pantalla dedicada queda para spec futuro.
- **Animaciones de explosión**: los frames existen en el spritesheet pero se omiten en este MVP.
- **Sonidos**: excluidos explícitamente por decisión del usuario; se añadirán en spec futuro.
- **Puntos por color**: todos los bloques valen igual; diferenciación queda para spec futuro.
- **Cap de velocidad**: 2× la velocidad inicial como límite para garantizar jugabilidad.

---

## Identified risks

- **CORS con canvas + `file://`**: `getImageData` falla sin servidor. El juego requiere `python -m http.server` o equivalente; documentar en comentario del HTML.
- **Colisión pelota–bloque imprecisa**: AABB simple puede causar que la pelota atraviese un bloque si la velocidad es muy alta. Mitigación: el cap de velocidad (2×) reduce este riesgo en la práctica.
