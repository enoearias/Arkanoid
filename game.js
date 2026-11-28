// game.js — MVP Arkanoid

const canvas = document.getElementById('gameCanvas');
const ctx    = canvas.getContext('2d');
const W = canvas.width;   // 480
const H = canvas.height;  // 640

// ── Constantes ────────────────────────────────────────────────────────────────

const PADDLE_W     = 96;
const PADDLE_H     = 14;
const PADDLE_Y     = H - 40;
const PADDLE_SPEED = 5;

const BALL_SIZE          = 16;
const BALL_INITIAL_SPEED = 4;
const BALL_SPEED_CAP     = BALL_INITIAL_SPEED * 2;

// ── Estado global ────────────────────────────────────────────────────────────

const GameState = {
  screen: 'start',   // 'start' | 'playing' | 'gameover'
  score:  0,
  lives:  3,
  blocksDestroyed: 0,
  paddle: { x: W / 2 - PADDLE_W / 2, y: PADDLE_Y, w: PADDLE_W, h: PADDLE_H },
  ball:   {},
  blocks: [],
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

function startGame() {
  GameState.screen = 'playing';
  GameState.paddle = { x: W / 2 - PADDLE_W / 2, y: PADDLE_Y, w: PADDLE_W, h: PADDLE_H };
  GameState.ball   = { x: 0, y: 0, vx: 0, vy: 0, speed: BALL_INITIAL_SPEED };
  launchBall();
}

function resetToStart() {
  GameState.screen = 'start';
  GameState.score  = 0;
  GameState.lives  = 3;
  GameState.blocksDestroyed = 0;
}

// ── Lógica ────────────────────────────────────────────────────────────────────

function updateBall() {
  const b = GameState.ball;
  const p = GameState.paddle;

  b.x += b.vx;
  b.y += b.vy;

  // paredes izquierda y derecha
  if (b.x <= 0)            { b.x = 0;            b.vx = Math.abs(b.vx); }
  if (b.x + BALL_SIZE >= W) { b.x = W - BALL_SIZE; b.vx = -Math.abs(b.vx); }

  // pared superior
  if (b.y <= 0) { b.y = 0; b.vy = Math.abs(b.vy); }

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

function updatePaddle() {
  const p = GameState.paddle;

  if (mouseX >= 0) {
    p.x = mouseX - p.w / 2;
  } else {
    if (keys['ArrowLeft'])  p.x -= PADDLE_SPEED;
    if (keys['ArrowRight']) p.x += PADDLE_SPEED;
  }

  p.x = Math.max(0, Math.min(W - p.w, p.x));
}

// ── Bucle principal ───────────────────────────────────────────────────────────

function update() {
  if (GameState.screen !== 'playing') return;
  updatePaddle();
  updateBall();
}

function render() {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, W, H);

  if      (GameState.screen === 'start')    renderStart();
  else if (GameState.screen === 'playing')  renderPlaying();
  else if (GameState.screen === 'gameover') renderGameOver();
}

function loop() {
  update();
  render();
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
function renderPlaying() {
  const p = GameState.paddle;
  const b = GameState.ball;
  drawSprite(ctx, 'paddle', p.x, p.y, p.w, p.h);
  drawSprite(ctx, 'ball',   b.x, b.y, BALL_SIZE, BALL_SIZE);
}
function renderGameOver() { /* paso 9 */ }

// ── Entrada ───────────────────────────────────────────────────────────────────

document.addEventListener('keydown', (e) => {
  keys[e.key] = true;
  if (e.key === 'Enter') handleInput();
  if (['ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
});

document.addEventListener('keyup', (e) => { keys[e.key] = false; });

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
