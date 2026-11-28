// game.js — MVP Arkanoid

const canvas = document.getElementById('gameCanvas');
const ctx    = canvas.getContext('2d');
const W = canvas.width;   // 480
const H = canvas.height;  // 640

// ── Estado global ────────────────────────────────────────────────────────────

const GameState = {
  screen: 'start',   // 'start' | 'playing' | 'gameover'
  score:  0,
  lives:  3,
  blocksDestroyed: 0,
  paddle: {},
  ball:   {},
  blocks: [],
};

// ── Transiciones de pantalla ─────────────────────────────────────────────────

function handleInput() {
  if (GameState.screen === 'start')    { startGame();    return; }
  if (GameState.screen === 'gameover') { resetToStart(); return; }
}

function startGame() {
  GameState.screen = 'playing';
}

function resetToStart() {
  GameState.screen = 'start';
  GameState.score  = 0;
  GameState.lives  = 3;
  GameState.blocksDestroyed = 0;
}

// ── Bucle principal ───────────────────────────────────────────────────────────

function update() {
  // lógica de juego — se implementa en pasos posteriores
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

function renderStart()    { /* paso 3 */ }
function renderPlaying()  { /* pasos 4-8 */ }
function renderGameOver() { /* paso 9 */ }

// ── Entrada ───────────────────────────────────────────────────────────────────

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') handleInput();
});

canvas.addEventListener('click', () => handleInput());

// ── Arranque ──────────────────────────────────────────────────────────────────

loadSpritesheet(() => {
  console.log('Spritesheet cargado OK');
  requestAnimationFrame(loop);
});
