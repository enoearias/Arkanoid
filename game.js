// game.js — MVP Arkanoid

const canvas = document.getElementById('gameCanvas');
const ctx    = canvas.getContext('2d');
const W = canvas.width;   // 800
const H = canvas.height;  // 600

// ── Constantes ────────────────────────────────────────────────────────────────

const PADDLE_W     = 120;
const PADDLE_H     = 14;
const PADDLE_Y     = H - 40;
const PADDLE_SPEED = 6;

const BALL_SIZE          = 16;
const BALL_INITIAL_SPEED = 8;
const BASE_SPEED         = BALL_INITIAL_SPEED;
const ORIGINAL_PADDLE_W  = PADDLE_W;

const BLOCK_COLS     = 10;
const BLOCK_ROWS     = 6;
const BLOCK_W        = 72;
const BLOCK_H        = 18;
const BLOCK_GAP      = 4;
const BLOCK_OFFSET_X = 20;
const BLOCK_OFFSET_Y = 70;
const BLOCK_COLORS   = ['gray','red','yellow','cyan','magenta','hotpink','green'];
const BLOCK_POINTS   = 10;

const HUD_H = 40; // reserva superior para score y vidas

// ── Audio ─────────────────────────────────────────────────────────────────────

const sfxBounce = new Audio('assets/sounds/ball-bounce.mp3');
const sfxBreak  = new Audio('assets/sounds/break-sound.mp3');

function playSound(sfx) { sfx.currentTime = 0; sfx.play().catch(() => {}); }

// ── Estado global ────────────────────────────────────────────────────────────

const GameState = {
  screen: 'start',   // 'start' | 'playing' | 'gameover'
  score:  0,
  lives:  3,
  blocksDestroyed: 0,
  paddle:     { x: W / 2 - PADDLE_W / 2, y: PADDLE_Y, w: PADDLE_W, h: PADDLE_H },
  ball:       {},
  blocks:     [],
  explosions: [],
};

// ── Entrada: teclas y ratón ───────────────────────────────────────────────────

const keys = {};
let mouseX = -1;   // -1 = sin movimiento de ratón aún

// ── Transiciones de pantalla ─────────────────────────────────────────────────

function handleInput() {
  if (GameState.screen === 'start')    { startGame();    return; }
  if (GameState.screen === 'gameover') { resetToStart(); return; }
}

function launchBall() {
  const angle = (Math.random() * 60 + 60) * (Math.PI / 180); // 60°–120° (hacia arriba)
  const s = GameState.ball.speed;
  GameState.ball.x  = W / 2 - BALL_SIZE / 2;
  GameState.ball.y  = PADDLE_Y - BALL_SIZE - 4;
  GameState.ball.vx = s * Math.cos(angle) * (Math.random() < 0.5 ? 1 : -1);
  GameState.ball.vy = -Math.abs(s * Math.sin(angle));
}

function buildBlocks() {
  const blocks = [];
  for (let row = 0; row < BLOCK_ROWS; row++) {
    for (let col = 0; col < BLOCK_COLS; col++) {
      blocks.push({
        x:     BLOCK_OFFSET_X + col * (BLOCK_W + BLOCK_GAP),
        y:     BLOCK_OFFSET_Y + row * (BLOCK_H + BLOCK_GAP),
        w:     BLOCK_W,
        h:     BLOCK_H,
        color: BLOCK_COLORS[Math.floor(Math.random() * BLOCK_COLORS.length)],
        alive: true,
      });
    }
  }
  return blocks;
}

function startGame() {
  GameState.screen          = 'playing';
  GameState.score           = 0;
  GameState.lives           = 3;
  GameState.blocksDestroyed = 0;
  GameState.paddle = { x: W / 2 - PADDLE_W / 2, y: PADDLE_Y, w: PADDLE_W, h: PADDLE_H };
  GameState.ball   = { x: 0, y: 0, vx: 0, vy: 0, speed: BALL_INITIAL_SPEED };
  GameState.blocks     = buildBlocks();
  GameState.explosions = [];
  launchBall();
}

function resetToStart() {
  GameState.screen      = 'start';
  GameState.score       = 0;
  GameState.lives       = 3;
  GameState.blocksDestroyed = 0;
  GameState.explosions  = [];
}

// ── Explosiones ───────────────────────────────────────────────────────────────

function spawnExplosion(block, now) {
  GameState.explosions.push({
    x: block.x, y: block.y, w: block.w, h: block.h,
    color: block.color,
    startTime: now,
  });
}

// ── Lógica ────────────────────────────────────────────────────────────────────

function updateBall() {
  const b = GameState.ball;
  const p = GameState.paddle;

  b.x += b.vx;
  b.y += b.vy;

  // paredes izquierda y derecha
  if (b.x <= 0)            { b.x = 0;            b.vx = Math.abs(b.vx);  playSound(sfxBounce); }
  if (b.x + BALL_SIZE >= W) { b.x = W - BALL_SIZE; b.vx = -Math.abs(b.vx); playSound(sfxBounce); }

  // pared superior
  if (b.y <= 0) { b.y = 0; b.vy = Math.abs(b.vy); playSound(sfxBounce); }

  // rebote en paleta
  if (
    b.vy > 0 &&
    b.x + BALL_SIZE > p.x &&
    b.x < p.x + p.w &&
    b.y + BALL_SIZE >= p.y &&
    b.y + BALL_SIZE <= p.y + p.h + Math.abs(b.vy)
  ) {
    b.y  = p.y - BALL_SIZE;
    b.vy = -Math.abs(b.vy);
    playSound(sfxBounce);
    // desviación según dónde golpea la paleta
    const hit = (b.x + BALL_SIZE / 2 - p.x) / p.w; // 0..1
    b.vx = b.speed * (hit * 2 - 1) * 1.2;
    // mantener módulo constante
    const mag = Math.hypot(b.vx, b.vy);
    b.vx = b.vx / mag * b.speed;
    b.vy = -Math.abs(b.vy / mag * b.speed);
  }

  // pelota cae por el borde inferior
  if (b.y > H) {
    GameState.lives -= 1;
    if (GameState.lives <= 0) {
      GameState.screen = 'gameover';
    } else {
      launchBall();
    }
  }
}

function updateBlocks(now) {
  const b = GameState.ball;

  for (const block of GameState.blocks) {
    if (!block.alive) continue;

    // AABB
    if (
      b.x + BALL_SIZE > block.x &&
      b.x < block.x + block.w &&
      b.y + BALL_SIZE > block.y &&
      b.y < block.y + block.h
    ) {
      block.alive = false;
      spawnExplosion(block, now);
      playSound(sfxBreak);
      GameState.score           += BLOCK_POINTS;
      GameState.blocksDestroyed += 1;

      // victoria: todos los bloques destruidos → inicio
      // La victoria completa (nivel 10) ocurre cuando score ≥ 2700 y se limpian todos los bloques.
      if (GameState.blocks.every(bl => !bl.alive)) {
        GameState.screen = 'start';
      }

      // determinar lado de colisión para rebotar correctamente
      const overlapL = (b.x + BALL_SIZE) - block.x;
      const overlapR = (block.x + block.w) - b.x;
      const overlapT = (b.y + BALL_SIZE) - block.y;
      const overlapB = (block.y + block.h) - b.y;
      const minH = Math.min(overlapL, overlapR);
      const minV = Math.min(overlapT, overlapB);

      if (minH < minV) {
        b.vx = overlapL < overlapR ? -Math.abs(b.vx) : Math.abs(b.vx);
      } else {
        b.vy = overlapT < overlapB ? -Math.abs(b.vy) : Math.abs(b.vy);
      }

      break; // un bloque por frame para evitar doble rebote
    }
  }
}

function updatePaddle() {
  const p = GameState.paddle;

  // ratón y teclado operan simultáneamente; el teclado ajusta sobre la posición del ratón
  if (mouseX >= 0) p.x = mouseX - p.w / 2;
  if (keys['ArrowLeft'])  p.x -= PADDLE_SPEED;
  if (keys['ArrowRight']) p.x += PADDLE_SPEED;

  p.x = Math.max(0, Math.min(W - p.w, p.x));
}

// ── Bucle principal ───────────────────────────────────────────────────────────

function updateExplosions(now) {
  GameState.explosions = GameState.explosions.filter(
    e => now - e.startTime < EXPLOSION_DURATION
  );
}

function update(now) {
  if (GameState.screen !== 'playing') return;

  const level = Math.min(10, Math.floor(GameState.score / 300) + 1);
  const b = GameState.ball;
  const newSpeed = BASE_SPEED * (1 + (level - 1) * 0.15);
  const mag = Math.hypot(b.vx, b.vy);
  if (mag > 0) { b.vx = b.vx / mag * newSpeed; b.vy = b.vy / mag * newSpeed; }
  b.speed = newSpeed;
  GameState.paddle.w = ORIGINAL_PADDLE_W * (1 - (level - 1) * (0.5 / 9));

  updatePaddle();
  updateBall();
  updateBlocks(now);
  updateExplosions(now);
}

function drawExplosions(now) {
  for (const e of GameState.explosions) {
    const frameIndex = Math.min(3,
      Math.floor((now - e.startTime) / EXPLOSION_DURATION * 4)
    );
    drawFrame(ctx, EXPLOSION_FRAMES[e.color][frameIndex], e.x, e.y, e.w, e.h);
  }
}

function render(now) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  if      (GameState.screen === 'start')    renderStart();
  else if (GameState.screen === 'playing')  renderPlaying(now);
  else if (GameState.screen === 'gameover') renderGameOver();
}

function loop(now) {
  update(now);
  render(now);
  requestAnimationFrame(loop);
}

// ── Pantallas (stubs) ─────────────────────────────────────────────────────────

function renderStart() {
  ctx.textAlign = 'center';

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 48px monospace';
  ctx.fillText('ARKANOID', W / 2, H / 2 - 100);

  ctx.fillStyle = '#aaa';
  ctx.font = '18px monospace';
  ctx.fillText('← → o ratón para mover la paleta', W / 2, H / 2 - 20);

  ctx.fillStyle = '#ff0';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('Enter o clic para jugar', W / 2, H / 2 + 40);
}
function renderHUD() {
  // score — esquina superior izquierda
  ctx.textAlign    = 'left';
  ctx.font         = 'bold 20px monospace';
  ctx.fillStyle    = '#fff';
  ctx.fillText('SCORE  ' + GameState.score, 14, 26);

  // nivel — centro superior
  const level = Math.min(10, Math.floor(GameState.score / 300) + 1);
  ctx.textAlign = 'center';
  ctx.fillText('LVL ' + level, W / 2, 26);

  // vidas como pelotitas — esquina superior derecha
  for (let i = 0; i < GameState.lives; i++) {
    const bx = W - 14 - (i + 1) * (BALL_SIZE + 4);
    drawSprite(ctx, 'ball', bx, 10, BALL_SIZE, BALL_SIZE);
  }

  // línea separadora
  ctx.strokeStyle = '#333';
  ctx.lineWidth   = 1;
  ctx.beginPath();
  ctx.moveTo(0, HUD_H);
  ctx.lineTo(W, HUD_H);
  ctx.stroke();
}

function renderPlaying(now) {
  renderHUD();
  for (const block of GameState.blocks) {
    if (block.alive) drawSprite(ctx, 'block_' + block.color, block.x, block.y, block.w, block.h);
  }
  drawExplosions(now);
  const p = GameState.paddle;
  const b = GameState.ball;
  drawSprite(ctx, 'paddle', p.x, p.y, p.w, p.h);
  drawSprite(ctx, 'ball',   b.x, b.y, BALL_SIZE, BALL_SIZE);
}
function renderGameOver() {
  ctx.textAlign = 'center';

  ctx.fillStyle = '#f00';
  ctx.font      = 'bold 56px monospace';
  ctx.fillText('GAME OVER', W / 2, H / 2 - 80);

  ctx.fillStyle = '#fff';
  ctx.font      = '24px monospace';
  ctx.fillText('SCORE FINAL:  ' + GameState.score, W / 2, H / 2);

  ctx.fillStyle = '#ff0';
  ctx.font      = 'bold 20px monospace';
  ctx.fillText('Enter o clic para volver al inicio', W / 2, H / 2 + 70);
}

// ── Entrada ───────────────────────────────────────────────────────────────────

document.addEventListener('keydown', (e) => {
  keys[e.key] = true;
  if (e.key === 'Enter') handleInput();
  if (['ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
});

document.addEventListener('keyup', (e) => { keys[e.key] = false; });

// limpiar teclas si la ventana pierde foco (evita teclas "pegadas")
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = e.clientX - rect.left;
});

canvas.addEventListener('mouseleave', () => { mouseX = -1; });

canvas.addEventListener('click', () => handleInput());

// ── Arranque ──────────────────────────────────────────────────────────────────

loadSpritesheet(() => {
  console.log('Spritesheet cargado OK');
  requestAnimationFrame(loop);
});
