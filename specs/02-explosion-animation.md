# Destrucción de bloques con animación

**State:** Implementado  
**Date:** 2026-11-30  
**Depends on:** SPEC 01  
**Objective:** Añadir animación de explosión de 4 frames al destruir cada bloque, usando los assets ya existentes en el spritesheet.

---

## Scope

**Dentro:**
- Animación de explosión de 4 frames al destruir un bloque (usando `EXPLOSION_FRAMES[color]` y `drawFrame`)
- Duración fija de 150 ms por explosión (`EXPLOSION_DURATION`)
- Múltiples explosiones simultáneas en un array
- El bloque desaparece al instante (física sin cambios); la explosión se renderiza en su hueco

**Fuera:**
- Cambios en la física o en la detección de colisiones
- Pausa o slow-motion durante la animación
- Animación de explosión en la paleta o en las paredes
- Power-ups u otros efectos visuales

---

## Data model

Se añade un único campo a `GameState` y se define una nueva estructura:

```js
GameState {
  // ... campos existentes sin cambio ...
  explosions: Explosion[],  // NUEVO — inicia [] en startGame() y resetToStart()
}

Explosion {
  x, y, w, h,       // coords y dimensiones del bloque destruido
  color: string,    // índice en EXPLOSION_FRAMES
  startTime: number // performance.now() al momento de la colisión
}
```

Cálculo del frame a renderizar en cada tick:
```js
const frameIndex = Math.min(3,
  Math.floor((now - e.startTime) / EXPLOSION_DURATION * 4)
);
```
Una explosión expira cuando `now - e.startTime >= EXPLOSION_DURATION`.

---

## Implementation plan

1. **Inicializar el array** — añadir `explosions: []` a `GameState`. En `startGame()` y en `resetToStart()` asignar `GameState.explosions = []`.

2. **`spawnExplosion(block)`** — función que hace push de `{ x: block.x, y: block.y, w: block.w, h: block.h, color: block.color, startTime: performance.now() }` a `GameState.explosions`.

3. **Colisión pelota–bloque** — en el punto donde se escribe `block.alive = false`, añadir inmediatamente después:
   ```js
   spawnExplosion(block);
   ```

4. **`updateExplosions(now)`** — reemplazar `GameState.explosions` por el resultado de filtrar las que aún no han expirado:
   ```js
   GameState.explosions = GameState.explosions.filter(
     e => now - e.startTime < EXPLOSION_DURATION
   );
   ```
   Llamar desde `update(now)` al final, antes de retornar.

5. **`drawExplosions(now)`** — iterar `GameState.explosions`, calcular `frameIndex` y llamar `drawFrame(ctx, EXPLOSION_FRAMES[e.color][frameIndex], e.x, e.y, e.w, e.h)`. Llamar desde `renderPlaying()` justo después de dibujar los bloques vivos y antes del HUD.

---

## Acceptance criteria

- [ ] Al destruir un bloque aparece una animación de 4 frames en su posición exacta
- [ ] La animación usa el sprite del color correcto del bloque
- [ ] La animación dura ~150 ms y desaparece sin intervención manual
- [ ] Destruir varios bloques seguidos muestra múltiples explosiones simultáneas sin interferencia
- [ ] El juego no pausa ni ralentiza durante las animaciones
- [ ] `GameState.explosions` queda vacío al iniciar o reiniciar una partida

---

## Decisions taken and discarded

- **Bloque visible durante animación**: descartado. El bloque desaparece al instante (`alive = false`); la explosión se renderiza en el hueco. Mantiene la física limpia.
- **Pausa en colisión**: descartada. Las animaciones son puramente cosméticas; el gameloop sigue a 60 fps sin interrupción.
- **Una sola explosión a la vez**: descartada. Un array permite N explosiones simultáneas, necesario cuando la pelota destruye bloques rápido.

---

## Identified risks

Ninguno identificado en este scope.
