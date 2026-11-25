import { COLS, ROWS, VISIBLE_ROWS, COLORS } from './game.js';

function drawMatrix(ctx, matrix, x, y, size, color, alpha = 1) {
  ctx.globalAlpha = alpha;
  for (let r = 0; r < matrix.length; r++) for (let c = 0; c < matrix[r].length; c++) if (matrix[r][c]) {
    const px = (x + c) * size, py = (y + r) * size;
    ctx.fillStyle = color; ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
    ctx.fillStyle = 'rgba(255,255,255,.24)'; ctx.fillRect(px + 3, py + 3, size - 6, Math.max(2, size * .1));
    ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(px + 3, py + size - 5, size - 6, 2);
  }
  ctx.globalAlpha = 1;
}
export function renderBoard(canvas, game) {
  const ctx = canvas.getContext('2d'), w = canvas.width / COLS, h = canvas.height / VISIBLE_ROWS;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(139,157,194,.09)'; ctx.lineWidth = 1;
  for (let c = 0; c <= COLS; c++) { ctx.beginPath(); ctx.moveTo(c * w, 0); ctx.lineTo(c * w, canvas.height); ctx.stroke(); }
  for (let r = 0; r <= VISIBLE_ROWS; r++) { ctx.beginPath(); ctx.moveTo(0, r * h); ctx.lineTo(canvas.width, r * h); ctx.stroke(); }
  for (let r = 2; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (game.board[r][c]) drawMatrix(ctx, [[1]], c, r - 2, w, COLORS[game.board[r][c]]);
  if (game.active) {
    drawMatrix(ctx, game.active.matrix, game.active.x, game.ghostY() - 2, w, COLORS[game.active.type], .22);
    drawMatrix(ctx, game.active.matrix, game.active.x, game.active.y - 2, w, COLORS[game.active.type]);
  }
}
function drawPreview(canvas, type) {
  const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!type) return;
  const { matrix, color } = type;
  const size = Math.min(22, 112 / Math.max(matrix.length, matrix[0].length));
  const ox = (canvas.width - matrix[0].length * size) / 2, oy = (112 - matrix.length * size) / 2;
  ctx.save(); ctx.translate(ox, oy); drawMatrix(ctx, matrix, 0, 0, size, color); ctx.restore();
}
export function renderSide(holdCanvas, nextCanvas, game) {
  drawPreview(holdCanvas, game.holdType ? { matrix: shape(game.holdType), color: COLORS[game.holdType] } : null);
  const ctx = nextCanvas.getContext('2d'); ctx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  game.queue.slice(0, 3).forEach((piece, i) => {
    const matrix = shape(piece), size = 17, x = (nextCanvas.width - matrix[0].length * size) / 2, y = i * 80 + 5;
    ctx.save(); ctx.translate(x, y); drawMatrix(ctx, matrix, 0, 0, size, COLORS[piece]); ctx.restore();
  });
}
function shape(type) {
  const shapes = { I:[[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], O:[[1,1],[1,1]], T:[[0,1,0],[1,1,1],[0,0,0]], S:[[0,1,1],[1,1,0],[0,0,0]], Z:[[1,1,0],[0,1,1],[0,0,0]], J:[[1,0,0],[1,1,1],[0,0,0]], L:[[0,0,1],[1,1,1],[0,0,0]] };
  return shapes[type];
}
