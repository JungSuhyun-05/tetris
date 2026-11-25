export const COLS = 10;
export const ROWS = 22;
export const VISIBLE_ROWS = 20;
export const COLORS = { I: '#35d9e8', O: '#f3ca55', T: '#ab79ff', S: '#75df91', Z: '#ff6b78', J: '#6792ff', L: '#ff9b55' };
const SHAPES = {
  I: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], O: [[1,1],[1,1]],
  T: [[0,1,0],[1,1,1],[0,0,0]], S: [[0,1,1],[1,1,0],[0,0,0]],
  Z: [[1,1,0],[0,1,1],[0,0,0]], J: [[1,0,0],[1,1,1],[0,0,0]], L: [[0,0,1],[1,1,1],[0,0,0]]
};
const JLSTZ = {
  '0>1': [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]], '1>0': [[0,0],[1,0],[1,1],[0,-2],[1,-2]],
  '1>2': [[0,0],[1,0],[1,1],[0,-2],[1,-2]], '2>1': [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
  '2>3': [[0,0],[1,0],[1,-1],[0,2],[1,2]], '3>2': [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
  '3>0': [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]], '0>3': [[0,0],[1,0],[1,-1],[0,2],[1,2]]
};
const I_KICKS = {
  '0>1': [[0,0],[-2,0],[1,0],[-2,1],[1,-2]], '1>0': [[0,0],[2,0],[-1,0],[2,-1],[-1,2]],
  '1>2': [[0,0],[-1,0],[2,0],[-1,-2],[2,1]], '2>1': [[0,0],[1,0],[-2,0],[1,2],[-2,-1]],
  '2>3': [[0,0],[2,0],[-1,0],[2,-1],[-1,2]], '3>2': [[0,0],[-2,0],[1,0],[-2,1],[1,-2]],
  '3>0': [[0,0],[1,0],[-2,0],[1,2],[-2,-1]], '0>3': [[0,0],[-1,0],[2,0],[-1,-2],[2,1]]
};
const clone = matrix => matrix.map(row => [...row]);

export class TetrisGame {
  constructor(random = Math.random) { this.random = random; this.reset(); }
  reset() {
    this.board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    this.bag = []; this.queue = []; this.score = 0; this.lines = 0; this.level = 1;
    this.holdType = null; this.canHold = true; this.gameOver = false; this.paused = false;
    this.lockTimer = 0; this.lockResets = 0; this.gravityTimer = 0; this.lastAction = 'none';
    for (let i = 0; i < 4; i++) this.queue.push(this.drawType());
    this.spawn();
  }
  drawType() {
    if (!this.bag.length) {
      this.bag = Object.keys(SHAPES);
      for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; }
    }
    return this.bag.pop();
  }
  spawn(type = this.queue.shift()) {
    while (this.queue.length < 3) this.queue.push(this.drawType());
    this.active = { type, matrix: clone(SHAPES[type]), x: 3, y: 0, rotation: 0 };
    this.canHold = true; this.lockTimer = 0; this.lockResets = 0; this.gravityTimer = 0; this.lastAction = 'none';
    if (this.collides(this.active.matrix, this.active.x, this.active.y)) this.gameOver = true;
  }
  collides(matrix, x, y) {
    for (let r = 0; r < matrix.length; r++) for (let c = 0; c < matrix[r].length; c++) if (matrix[r][c]) {
      const bx = x + c, by = y + r;
      if (bx < 0 || bx >= COLS || by >= ROWS || (by >= 0 && this.board[by][bx])) return true;
    }
    return false;
  }
  move(dx) {
    if (this.gameOver || this.paused || !this.active || this.collides(this.active.matrix, this.active.x + dx, this.active.y)) return false;
    this.active.x += dx; this.lastAction = 'move'; this.resetLock(); return true;
  }
  rotate(direction = 1) {
    if (this.gameOver || this.paused || !this.active || this.active.type === 'O') return false;
    const old = this.active.rotation, next = (old + direction + 4) % 4;
    const matrix = direction === 1 ? this.active.matrix[0].map((_, i) => this.active.matrix.map(row => row[i]).reverse()) : this.active.matrix[0].map((_, i) => this.active.matrix.map(row => row[row.length - 1 - i]));
    const tests = (this.active.type === 'I' ? I_KICKS : JLSTZ)[`${old}>${next}`];
    for (const [dx, dy] of tests) if (!this.collides(matrix, this.active.x + dx, this.active.y - dy)) {
      this.active.x += dx; this.active.y -= dy; this.active.matrix = matrix; this.active.rotation = next; this.lastAction = direction === 1 ? 'rotate' : 'rotate'; this.resetLock(); return true;
    }
    return false;
  }
  resetLock() { if (this.lockTimer > 0 && this.lockResets < 15) { this.lockTimer = 0; this.lockResets++; } }
  softDrop() {
    if (!this.active || this.gameOver || this.paused) return false;
    if (!this.collides(this.active.matrix, this.active.x, this.active.y + 1)) { this.active.y++; this.score++; this.lastAction = 'drop'; this.lockTimer = 0; return true; }
    return false;
  }
  hardDrop() {
    if (!this.active || this.gameOver || this.paused) return 0;
    let distance = 0;
    while (!this.collides(this.active.matrix, this.active.x, this.active.y + 1)) { this.active.y++; distance++; }
    this.score += distance * 2; this.lastAction = 'hard-drop'; this.lockPiece(); return distance;
  }
  hold() {
    if (!this.canHold || this.gameOver || this.paused || !this.active) return false;
    const current = this.active.type, swap = this.holdType; this.holdType = current; this.canHold = false;
    if (swap) { this.active = { type: swap, matrix: clone(SHAPES[swap]), x: 3, y: 0, rotation: 0 }; if (this.collides(this.active.matrix, this.active.x, this.active.y)) this.gameOver = true; }
    else this.spawn();
    this.canHold = false; return true;
  }
  ghostY() { let y = this.active.y; while (!this.collides(this.active.matrix, this.active.x, y + 1)) y++; return y; }
  lockPiece() {
    if (!this.active) return;
    for (let r = 0; r < this.active.matrix.length; r++) for (let c = 0; c < this.active.matrix[r].length; c++) if (this.active.matrix[r][c]) {
      const y = this.active.y + r, x = this.active.x + c;
      if (y < 0) { this.gameOver = true; continue; }
      this.board[y][x] = this.active.type;
    }
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) if (this.board[r].every(Boolean)) { this.board.splice(r, 1); this.board.unshift(Array(COLS).fill(null)); cleared++; r++; }
    if (cleared) { this.lines += cleared; this.score += ([0,100,300,500,800][cleared] || cleared * 200) * this.level; this.level = Math.floor(this.lines / 10) + 1; }
    this.spawn();
  }
  tick(dt) {
    if (this.gameOver || this.paused || !this.active) return;
    this.gravityTimer += dt;
    const interval = Math.max(75, 800 * Math.pow(0.82, this.level - 1));
    while (this.gravityTimer >= interval) { this.gravityTimer -= interval; if (!this.collides(this.active.matrix, this.active.x, this.active.y + 1)) { this.active.y++; this.lockTimer = 0; } else break; }
    if (this.collides(this.active.matrix, this.active.x, this.active.y + 1)) { this.lockTimer += dt; if (this.lockTimer >= 500) this.lockPiece(); } else this.lockTimer = 0;
  }
}
