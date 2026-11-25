import { TetrisGame } from './game.js';
import { renderBoard, renderSide } from './render.js';
import { attachInput } from './input.js';

const views = [...document.querySelectorAll('[data-view]')];
const game = new TetrisGame();
const board = document.querySelector('#game-canvas'), hold = document.querySelector('#hold-canvas'), next = document.querySelector('#next-canvas');
const scoreValue = document.querySelector('#score-value'), levelValue = document.querySelector('#level-value'), linesValue = document.querySelector('#lines-value');
let view = location.hash.slice(2) || '', last = 0, raf = 0, gameOverHandled = false, renderedLines = 0;
function show(name) {
  view = name; views.forEach(section => section.classList.toggle('hidden', section.dataset.view !== name));
  if (location.hash !== `#/${name}`) history.replaceState(null, '', `#/${name}`);
  if (name === 'scores') loadScores();
  if (name === 'play') { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  else { cancelAnimationFrame(raf); raf = 0; }
}
function update() {
  if (game.score === 0 && game.lines === 0 && game.board.every(row => row.every(cell => !cell))) {
    gameOverHandled = false; renderedLines = 0;
    document.querySelector('#score-form').classList.add('hidden');
  }
  if (game.lines > renderedLines) {
    renderedLines = game.lines;
    board.classList.remove('line-clear'); void board.offsetWidth; board.classList.add('line-clear');
  }
  renderBoard(board, game); renderSide(hold, next, game);
  scoreValue.textContent = String(game.score).padStart(6, '0'); levelValue.textContent = String(game.level).padStart(2, '0'); linesValue.textContent = String(game.lines).padStart(2, '0');
  document.querySelector('#pause-overlay').classList.toggle('hidden', !game.paused);
  if (game.gameOver && !gameOverHandled) { gameOverHandled = true; document.querySelector('#score-form').classList.remove('hidden'); show('scores'); }
}
function loop(now) {
  if (view !== 'play') { raf = 0; return; }
  const dt = Math.min(50, now - last); last = now;
  if (!game.paused && !game.gameOver) { game.tick(dt); repeat(dt); }
  update(); raf = requestAnimationFrame(loop);
}
const repeat = attachInput(game, update);
function start() { game.reset(); gameOverHandled = false; renderedLines = 0; show('play'); update(); }
document.addEventListener('click', event => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'start' || action === 'restart') start();
  if (action === 'home') show('home');
  if (action === 'show-scores') show('scores');
  if (action === 'pause') { game.paused = !game.paused; update(); }
});
window.addEventListener('hashchange', () => { const target = location.hash.slice(2); if (['home','play','scores'].includes(target) && target !== view) show(target); });
async function loadScores() {
  try {
    const response = await fetch('/api/scores'); if (!response.ok) throw new Error('score request failed');
    const scores = await response.json(), list = document.querySelector('#score-list'); list.replaceChildren();
    if (!scores.length) { const empty = document.createElement('li'); empty.className = 'empty-score'; empty.textContent = '아직 등록된 기록이 없습니다. 첫 번째 기록을 남겨보세요.'; list.append(empty); }
    scores.forEach((row, index) => { const item = document.createElement('li'); item.innerHTML = `<span class="rank">${String(index + 1).padStart(2, '0')}</span><span class="player">${escapeHtml(row.name)}</span><strong>${Number(row.score).toLocaleString()}</strong>`; list.append(item); });
  } catch { document.querySelector('#score-list').textContent = '랭킹을 불러오지 못했습니다.'; }
}
function escapeHtml(value) { const span = document.createElement('span'); span.textContent = value; return span.innerHTML; }
document.querySelector('#score-form').addEventListener('submit', async event => {
  event.preventDefault(); const input = document.querySelector('#player-name'), name = input.value.trim();
  if (!name) { input.focus(); return; }
  const response = await fetch('/api/scores', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({name, score:game.score}) });
  if (response.ok) { input.value = ''; document.querySelector('#score-form').classList.add('hidden'); loadScores(); }
});
window.addEventListener('resize', () => { if (view === 'play') update(); });
show(['home','play','scores'].includes(view) ? view : 'home'); update();
