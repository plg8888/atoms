import { renderShell, type Tune } from './shell'

/* ------------------------------------------------------------------ */
/* 贪吃蛇                                                              */
/* ------------------------------------------------------------------ */

export function snake(t: Tune): string {
  const hud = `<span class="chip">分数 <b id="score">0</b></span>
      <span class="chip">最高 <b id="best">0</b></span>
      <span class="chip">长度 <b id="len">3</b></span>`

  const stage = `    <div class="board" style="max-width:440px;margin:0 auto">
      <canvas id="cv" width="440" height="440"></canvas>
    </div>
    <div class="pad" id="pad">
      <span class="gap"></span><button data-dir="up" aria-label="上">↑</button><span class="gap"></span>
      <button data-dir="left" aria-label="左">←</button><button data-dir="down" aria-label="下">↓</button><button data-dir="right" aria-label="右">→</button>
    </div>`

  const script = `(function () {
var T = __g.tune();
var N = T.cols || 20;
var SPD = T.speed || 1;
var cv = document.getElementById('cv');
var ctx = cv.getContext('2d');
var S = cv.width / N;
var accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#6d4df5';
var soft = getComputedStyle(document.documentElement).getPropertyValue('--accent-soft').trim() || '#9d85ff';
var snake, dir, next, food, score, dead, paused, acc, last;
var best = __g.get('snake.best', 0);
var elScore = document.getElementById('score');
var elBest = document.getElementById('best');
var elLen = document.getElementById('len');
elBest.textContent = best;

function reset() {
  var mid = Math.floor(N / 2);
  snake = [{ x: mid, y: mid }, { x: mid - 1, y: mid }, { x: mid - 2, y: mid }];
  dir = { x: 1, y: 0 };
  next = { x: 1, y: 0 };
  score = 0; dead = false; paused = false; acc = 0; last = 0;
  spawn(); upd(); draw();
}
function spawn() {
  var guard = 0;
  do {
    food = { x: __g.rnd(N), y: __g.rnd(N) };
    guard++;
  } while (guard < 400 && snake.some(function (s) { return s.x === food.x && s.y === food.y; }));
}
function upd() {
  elScore.textContent = score;
  elLen.textContent = snake.length;
}
function turn(x, y) {
  if (dead) return;
  if (x === -dir.x && y === -dir.y) return;
  next = { x: x, y: y };
}
function step() {
  dir = next;
  var head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
  if (head.x < 0 || head.y < 0 || head.x >= N || head.y >= N) return over();
  for (var i = 0; i < snake.length - 1; i++) {
    if (snake[i].x === head.x && snake[i].y === head.y) return over();
  }
  snake.unshift(head);
  if (head.x === food.x && head.y === food.y) { score += 10; spawn(); }
  else snake.pop();
  upd();
}
function over() {
  dead = true;
  if (score > best) { best = score; __g.set('snake.best', best); elBest.textContent = best; }
}
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}
function draw() {
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = 'rgba(255,255,255,.018)';
  for (var i = 0; i < N; i++) {
    for (var j = 0; j < N; j++) {
      if ((i + j) % 2 === 0) ctx.fillRect(i * S, j * S, S, S);
    }
  }
  var pulse = 1 + Math.sin(Date.now() / 260) * 0.08;
  ctx.save();
  ctx.shadowColor = soft; ctx.shadowBlur = 18;
  ctx.fillStyle = soft;
  ctx.beginPath();
  ctx.arc(food.x * S + S / 2, food.y * S + S / 2, (S / 2 - 2) * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  for (var k = snake.length - 1; k >= 0; k--) {
    var seg = snake[k];
    var isHead = k === 0;
    ctx.fillStyle = isHead ? soft : accent;
    ctx.globalAlpha = isHead ? 1 : 0.55 + (0.45 * (snake.length - k)) / snake.length;
    rr(seg.x * S + 2, seg.y * S + 2, S - 4, S - 4, isHead ? S * 0.3 : S * 0.26);
  }
  ctx.globalAlpha = 1;

  var head = snake[0];
  var cx = head.x * S + S / 2;
  var cy = head.y * S + S / 2;
  ctx.fillStyle = '#0a0b10';
  var ox = dir.y !== 0 ? S * 0.18 : 0;
  var oy = dir.x !== 0 ? S * 0.18 : 0;
  ctx.beginPath();
  ctx.arc(cx + ox + dir.x * 2, cy + oy + dir.y * 2, Math.max(1.4, S * 0.075), 0, Math.PI * 2);
  ctx.arc(cx - ox + dir.x * 2, cy - oy + dir.y * 2, Math.max(1.4, S * 0.075), 0, Math.PI * 2);
  ctx.fill();

  if (dead || paused) {
    ctx.fillStyle = 'rgba(10,11,16,.72)';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = '600 22px -apple-system,"PingFang SC",sans-serif';
    ctx.fillText(dead ? '游戏结束' : '已暂停', cv.width / 2, cv.height / 2 - 8);
    ctx.fillStyle = 'rgba(255,255,255,.62)';
    ctx.font = '13px -apple-system,"PingFang SC",sans-serif';
    ctx.fillText(dead ? '得分 ' + score + ' · 点击重新开始' : '按空格继续', cv.width / 2, cv.height / 2 + 20);
  }
}

var lastTime = 0;
function loop(ts) {
  if (!lastTime) lastTime = ts;
  var dt = Math.min(80, ts - lastTime);
  lastTime = ts;
  if (!dead && !paused) {
    acc += dt;
    var interval = 132 / SPD;
    while (acc >= interval) { acc -= interval; step(); }
  }
  draw();
  requestAnimationFrame(loop);
}

document.addEventListener('keydown', function (e) {
  var k = e.key;
  if (k === 'ArrowUp' || k === 'w' || k === 'W') { turn(0, -1); e.preventDefault(); }
  else if (k === 'ArrowDown' || k === 's' || k === 'S') { turn(0, 1); e.preventDefault(); }
  else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { turn(-1, 0); e.preventDefault(); }
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') { turn(1, 0); e.preventDefault(); }
  else if (k === ' ') {
    e.preventDefault();
    if (dead) reset();
    else paused = !paused;
  }
});

document.getElementById('pad').addEventListener('click', function (e) {
  var b = e.target.closest('button');
  if (!b) return;
  var d = b.getAttribute('data-dir');
  if (d === 'up') turn(0, -1);
  else if (d === 'down') turn(0, 1);
  else if (d === 'left') turn(-1, 0);
  else if (d === 'right') turn(1, 0);
});

var tx = 0, ty = 0;
cv.addEventListener('touchstart', function (e) {
  var p = e.touches[0]; tx = p.clientX; ty = p.clientY;
}, { passive: true });
cv.addEventListener('touchend', function (e) {
  var p = e.changedTouches[0];
  var dx = p.clientX - tx, dy = p.clientY - ty;
  if (Math.abs(dx) < 18 && Math.abs(dy) < 18) { if (dead) reset(); else paused = !paused; return; }
  if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? 1 : -1, 0);
  else turn(0, dy > 0 ? 1 : -1);
}, { passive: true });

window.__restart = reset;
reset();
requestAnimationFrame(loop);
})();`

  return renderShell({
    id: 'snake',
    title: '贪吃蛇',
    subtitle: '吃到食物变长，撞墙或咬到自己就结束',
    accent: '#22c55e',
    soft: '#4ade80',
    hud,
    stage,
    script,
    hint: '<span class="kbd">↑↓←→</span> / <span class="kbd">WASD</span> 转向，<span class="kbd">空格</span> 暂停，手机可滑动或点方向键',
    tune: t,
  })
}

/* ------------------------------------------------------------------ */
/* 俄罗斯方块                                                          */
/* ------------------------------------------------------------------ */

export function tetris(t: Tune): string {
  const hud = `<span class="chip">分数 <b id="score">0</b></span>
      <span class="chip">消行 <b id="lines">0</b></span>
      <span class="chip">等级 <b id="level">1</b></span>`

  const stage = `    <div class="tetris-row">
      <div class="board"><canvas id="cv" width="240" height="480"></canvas></div>
      <div class="side">
        <div class="nextbox"><span>下一个</span><canvas id="pv" width="88" height="88"></canvas></div>
        <div class="keys">
          <p><span class="kbd">← →</span> 移动</p>
          <p><span class="kbd">↑</span> 旋转</p>
          <p><span class="kbd">↓</span> 加速</p>
          <p><span class="kbd">空格</span> 直落</p>
        </div>
      </div>
    </div>
    <div class="pad" id="pad">
      <span class="gap"></span><button data-act="rotate">↻</button><span class="gap"></span>
      <button data-act="left">←</button><button data-act="down">↓</button><button data-act="right">→</button>
    </div>`

  const css = `
    .tetris-row{display:flex;gap:14px;justify-content:center;align-items:flex-start;flex-wrap:wrap}
    .tetris-row .board{width:226px;flex:0 0 auto}
    .side{display:flex;flex-direction:column;gap:12px;min-width:104px}
    .nextbox{
      display:flex;flex-direction:column;gap:6px;align-items:center;padding:10px;border-radius:12px;
      background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.08);
    }
    .nextbox span{font-size:11px;color:#8b93a7}
    .nextbox canvas{width:80px;height:80px}
    .keys p{margin:4px 0;font-size:11.5px;color:#8b93a7}
    @media(max-width:520px){.side{flex-direction:row;align-items:center}.keys{display:none}}
  `

  const script = `(function () {
var T = __g.tune();
var SPD = T.speed || 1;
var COLS = 10, ROWS = 20, S = 24;
var cv = document.getElementById('cv');
var ctx = cv.getContext('2d');
var pv = document.getElementById('pv');
var pctx = pv.getContext('2d');
var COLORS = { I: '#22d3ee', J: '#60a5fa', L: '#fb923c', O: '#facc15', S: '#34d399', T: '#a78bfa', Z: '#f87171' };
var SHAPES = {
  I: [[1, 1, 1, 1]],
  J: [[1, 0, 0], [1, 1, 1]],
  L: [[0, 0, 1], [1, 1, 1]],
  O: [[1, 1], [1, 1]],
  S: [[0, 1, 1], [1, 1, 0]],
  T: [[0, 1, 0], [1, 1, 1]],
  Z: [[1, 1, 0], [0, 1, 1]]
};
var grid, cur, next, score, lines, level, over, paused, acc, last, dropMs;
var elScore = document.getElementById('score');
var elLines = document.getElementById('lines');
var elLevel = document.getElementById('level');

function emptyGrid() {
  var g = [];
  for (var y = 0; y < ROWS; y++) {
    g.push(new Array(COLS).fill(0));
  }
  return g;
}
function pick() {
  var keys = Object.keys(SHAPES);
  var k = keys[__g.rnd(keys.length)];
  return { k: k, m: SHAPES[k].map(function (r) { return r.slice(); }), x: 3, y: 0 };
}
function reset() {
  grid = emptyGrid();
  cur = pick(); next = pick();
  score = 0; lines = 0; level = 1; over = false; paused = false;
  acc = 0; last = 0; dropMs = 720 / SPD;
  hud(); draw(); drawNext();
}
function hud() {
  elScore.textContent = score;
  elLines.textContent = lines;
  elLevel.textContent = level;
}
function collide(m, ox, oy) {
  for (var y = 0; y < m.length; y++) {
    for (var x = 0; x < m[y].length; x++) {
      if (!m[y][x]) continue;
      var gx = ox + x, gy = oy + y;
      if (gx < 0 || gx >= COLS || gy >= ROWS) return true;
      if (gy >= 0 && grid[gy][gx]) return true;
    }
  }
  return false;
}
function rotateM(m) {
  var h = m.length, w = m[0].length, out = [];
  for (var y = 0; y < w; y++) {
    out.push([]);
    for (var x = 0; x < h; x++) {
      out[y].push(m[h - 1 - x][y]);
    }
  }
  return out;
}
function move(dx) {
  if (over || paused) return;
  if (!collide(cur.m, cur.x + dx, cur.y)) { cur.x += dx; draw(); }
}
function down() {
  if (over || paused) return;
  if (!collide(cur.m, cur.x, cur.y + 1)) { cur.y += 1; draw(); }
  else lock();
}
function rotatePiece() {
  if (over || paused) return;
  var m = rotateM(cur.m);
  var kicks = [0, 1, -1, 2, -2];
  for (var i = 0; i < kicks.length; i++) {
    if (!collide(m, cur.x + kicks[i], cur.y)) {
      cur.m = m; cur.x += kicks[i]; draw(); return;
    }
  }
}
function hardDrop() {
  if (over || paused) return;
  while (!collide(cur.m, cur.x, cur.y + 1)) { cur.y += 1; score += 2; }
  lock();
}
function lock() {
  for (var y = 0; y < cur.m.length; y++) {
    for (var x = 0; x < cur.m[y].length; x++) {
      if (cur.m[y][x]) {
        var gy = cur.y + y, gx = cur.x + x;
        if (gy >= 0) grid[gy][gx] = cur.k;
      }
    }
  }
  clearLines();
  cur = next;
  next = pick();
  cur.x = 3; cur.y = 0;
  if (collide(cur.m, cur.x, cur.y)) over = true;
  hud(); draw(); drawNext();
}
function clearLines() {
  var cleared = 0;
  for (var y = ROWS - 1; y >= 0; y--) {
    var full = true;
    for (var x = 0; x < COLS; x++) if (!grid[y][x]) { full = false; break; }
    if (full) {
      grid.splice(y, 1);
      grid.unshift(new Array(COLS).fill(0));
      cleared++;
      y++;
    }
  }
  if (cleared) {
    lines += cleared;
    score += [0, 100, 300, 500, 800][cleared] * level;
    var nextLevel = Math.floor(lines / 10) + 1;
    if (nextLevel > level) {
      level = nextLevel;
      dropMs = Math.max(110, 720 / (SPD * level));
    }
    hud();
  }
}
function cell(c, x, y, size) {
  c.fillStyle = COLORS[cur.k] || '#9d85ff';
  c.fillRect(x + 1, y + 1, size - 2, size - 2);
  c.fillStyle = 'rgba(255,255,255,.22)';
  c.fillRect(x + 1, y + 1, size - 2, 3);
}
function drawCell(c, gx, gy, key, size, ox, oy) {
  c.fillStyle = COLORS[key] || '#9d85ff';
  c.fillRect(ox + gx * size + 1, oy + gy * size + 1, size - 2, size - 2);
  c.fillStyle = 'rgba(255,255,255,.2)';
  c.fillRect(ox + gx * size + 1, oy + gy * size + 1, size - 2, 3);
}
function draw() {
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = 'rgba(255,255,255,.02)';
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.strokeStyle = 'rgba(255,255,255,.05)';
  ctx.lineWidth = 1;
  for (var gx = 0; gx <= COLS; gx++) {
    ctx.beginPath(); ctx.moveTo(gx * S, 0); ctx.lineTo(gx * S, ROWS * S); ctx.stroke();
  }
  for (var gy = 0; gy <= ROWS; gy++) {
    ctx.beginPath(); ctx.moveTo(0, gy * S); ctx.lineTo(COLS * S, gy * S); ctx.stroke();
  }
  for (var y = 0; y < ROWS; y++) {
    for (var x = 0; x < COLS; x++) {
      if (grid[y][x]) drawCell(ctx, x, y, grid[y][x], S, 0, 0);
    }
  }
  for (var cy = 0; cy < cur.m.length; cy++) {
    for (var cx = 0; cx < cur.m[cy].length; cx++) {
      if (cur.m[cy][cx] && cur.y + cy >= 0) drawCell(ctx, cur.x + cx, cur.y + cy, cur.k, S, 0, 0);
    }
  }
  if (over || paused) {
    ctx.fillStyle = 'rgba(10,11,16,.74)';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = '600 20px -apple-system,"PingFang SC",sans-serif';
    ctx.fillText(over ? '游戏结束' : '已暂停', cv.width / 2, cv.height / 2 - 6);
    ctx.fillStyle = 'rgba(255,255,255,.6)';
    ctx.font = '12.5px -apple-system,"PingFang SC",sans-serif';
    ctx.fillText(over ? '得分 ' + score : '按 P 继续', cv.width / 2, cv.height / 2 + 20);
  }
}
function drawNext() {
  pctx.clearRect(0, 0, pv.width, pv.height);
  var m = next.m, size = 16;
  var w = m[0].length * size, h = m.length * size;
  var ox = (pv.width - w) / 2, oy = (pv.height - h) / 2;
  for (var y = 0; y < m.length; y++) {
    for (var x = 0; x < m[y].length; x++) {
      if (m[y][x]) drawCell(pctx, x, y, next.k, size, ox, oy);
    }
  }
}

var lastTime = 0;
function loop(ts) {
  if (!lastTime) lastTime = ts;
  var dt = Math.min(120, ts - lastTime);
  lastTime = ts;
  if (!over && !paused) {
    acc += dt;
    if (acc >= dropMs) { acc = 0; down(); }
  }
  draw();
  requestAnimationFrame(loop);
}

document.addEventListener('keydown', function (e) {
  var k = e.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') { move(-1); e.preventDefault(); }
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') { move(1); e.preventDefault(); }
  else if (k === 'ArrowDown' || k === 's' || k === 'S') { down(); e.preventDefault(); }
  else if (k === 'ArrowUp' || k === 'w' || k === 'W') { rotatePiece(); e.preventDefault(); }
  else if (k === ' ') { hardDrop(); e.preventDefault(); }
  else if (k === 'p' || k === 'P') { paused = !paused; }
});

document.getElementById('pad').addEventListener('click', function (e) {
  var b = e.target.closest('button');
  if (!b) return;
  var a = b.getAttribute('data-act');
  if (a === 'left') move(-1);
  else if (a === 'right') move(1);
  else if (a === 'down') down();
  else if (a === 'rotate') rotatePiece();
});

window.__restart = reset;
reset();
requestAnimationFrame(loop);
})();`

  return renderShell({
    id: 'tetris',
    title: '俄罗斯方块',
    subtitle: '消满整行得分，堆到顶部就结束',
    accent: '#8b5cf6',
    soft: '#c4b5fd',
    hud,
    stage,
    css,
    script,
    hint: '<span class="kbd">←→</span> 移动 <span class="kbd">↑</span> 旋转 <span class="kbd">↓</span> 加速 <span class="kbd">空格</span> 直落 <span class="kbd">P</span> 暂停',
    tune: t,
    maxWidth: 560,
  })
}

/* ------------------------------------------------------------------ */
/* 打砖块                                                              */
/* ------------------------------------------------------------------ */

export function breakout(t: Tune): string {
  const hud = `<span class="chip">分数 <b id="score">0</b></span>
      <span class="chip">生命 <b id="lives">3</b></span>
      <span class="chip">最高 <b id="best">0</b></span>`

  const stage = `    <div class="board" style="max-width:480px;margin:0 auto">
      <canvas id="cv" width="480" height="330"></canvas>
    </div>`

  const script = `(function () {
var T = __g.tune();
var SPD = T.speed || 1;
var cv = document.getElementById('cv');
var ctx = cv.getContext('2d');
var W = cv.width, H = cv.height;
var accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#6d4df5';
var soft = getComputedStyle(document.documentElement).getPropertyValue('--accent-soft').trim() || '#9d85ff';
var COLORS = ['#f87171', '#fb923c', '#facc15', '#34d399', '#60a5fa'];
var paddle, ball, bricks, score, lives, playing, dead, keys;
var best = __g.get('breakout.best', 0);
var elScore = document.getElementById('score');
var elLives = document.getElementById('lives');
var elBest = document.getElementById('best');
elBest.textContent = best;

function reset() {
  paddle = { w: 86, h: 10, x: W / 2 - 43, y: H - 30, speed: 7.4 };
  ball = { r: 6, x: W / 2, y: H - 48, vx: 0, vy: 0, stuck: true };
  bricks = [];
  var cols = 8, rows = 5, pad = 18, gap = 6;
  var bw = (W - pad * 2 - gap * (cols - 1)) / cols;
  for (var r = 0; r < rows; r++) {
    for (var c = 0; c < cols; c++) {
      bricks.push({
        x: pad + c * (bw + gap),
        y: 42 + r * 24,
        w: bw, h: 16,
        color: COLORS[r % COLORS.length],
        alive: true
      });
    }
  }
  score = 0; lives = 3; playing = false; dead = false;
  keys = {};
  hud(); draw();
}
function hud() {
  elScore.textContent = score;
  elLives.textContent = lives;
}
function launch() {
  if (dead) { reset(); return; }
  if (ball.stuck) {
    ball.stuck = false;
    var ang = (-Math.PI / 2) + (Math.random() - 0.5) * 0.7;
    var v = 4.6 * SPD;
    ball.vx = Math.cos(ang) * v;
    ball.vy = Math.sin(ang) * v;
    playing = true;
  }
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,.015)';
  ctx.fillRect(0, 0, W, H);
  for (var i = 0; i < bricks.length; i++) {
    var b = bricks[i];
    if (!b.alive) continue;
    ctx.fillStyle = b.color;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    var r = 3;
    ctx.moveTo(b.x + r, b.y);
    ctx.arcTo(b.x + b.w, b.y, b.x + b.w, b.y + b.h, r);
    ctx.arcTo(b.x + b.w, b.y + b.h, b.x, b.y + b.h, r);
    ctx.arcTo(b.x, b.y + b.h, b.x, b.y, r);
    ctx.arcTo(b.x, b.y, b.x + b.w, b.y, r);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, 2);
  }
  ctx.save();
  ctx.shadowColor = accent; ctx.shadowBlur = 14;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  var pr = paddle.h / 2;
  ctx.moveTo(paddle.x + pr, paddle.y);
  ctx.arcTo(paddle.x + paddle.w, paddle.y, paddle.x + paddle.w, paddle.y + paddle.h, pr);
  ctx.arcTo(paddle.x + paddle.w, paddle.y + paddle.h, paddle.x, paddle.y + paddle.h, pr);
  ctx.arcTo(paddle.x, paddle.y + paddle.h, paddle.x, paddle.y, pr);
  ctx.arcTo(paddle.x, paddle.y, paddle.x + paddle.w, paddle.y, pr);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = soft;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (!playing) {
    ctx.fillStyle = 'rgba(10,11,16,.55)';
    ctx.fillRect(0, H / 2 - 34, W, 68);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = '600 17px -apple-system,"PingFang SC",sans-serif';
    ctx.fillText(dead ? '游戏结束 · 得分 ' + score : '点击或按空格发球', W / 2, H / 2 + 6);
  }
}
function over() {
  dead = true; playing = false;
  if (score > best) { best = score; __g.set('breakout.best', best); elBest.textContent = best; }
}
function tick() {
  if (keys.left) paddle.x -= paddle.speed;
  if (keys.right) paddle.x += paddle.speed;
  paddle.x = Math.max(0, Math.min(W - paddle.w, paddle.x));

  if (ball.stuck) {
    ball.x = paddle.x + paddle.w / 2;
    ball.y = paddle.y - ball.r - 2;
  } else {
    ball.x += ball.vx;
    ball.y += ball.vy;
    if (ball.x < ball.r) { ball.x = ball.r; ball.vx *= -1; }
    if (ball.x > W - ball.r) { ball.x = W - ball.r; ball.vx *= -1; }
    if (ball.y < ball.r) { ball.y = ball.r; ball.vy *= -1; }
    if (ball.y > paddle.y - ball.r && ball.y < paddle.y + paddle.h &&
        ball.x > paddle.x - ball.r && ball.x < paddle.x + paddle.w + ball.r && ball.vy > 0) {
      var hit = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
      var angle = -Math.PI / 2 + hit * 1.0;
      var sp = Math.min(9, Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy) + 0.05);
      ball.vx = Math.cos(angle) * sp;
      ball.vy = Math.sin(angle) * sp;
      ball.y = paddle.y - ball.r - 0.5;
    }
    for (var i = 0; i < bricks.length; i++) {
      var b = bricks[i];
      if (!b.alive) continue;
      if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + b.w &&
          ball.y + ball.r > b.y && ball.y - ball.r < b.y + b.h) {
        b.alive = false;
        score += 10;
        ball.vy *= -1;
        hud();
        break;
      }
    }
    if (ball.y - ball.r > H) {
      lives--;
      hud();
      if (lives <= 0) { over(); return; }
      ball.stuck = true; playing = false;
      ball.vx = 0; ball.vy = 0;
    }
    var remain = 0;
    for (var j = 0; j < bricks.length; j++) if (bricks[j].alive) remain++;
    if (!remain) {
      playing = false;
      if (score > best) { best = score; __g.set('breakout.best', best); elBest.textContent = best; }
      bricks.forEach(function (bb) { bb.alive = true; });
      ball.stuck = true; ball.vx = 0; ball.vy = 0;
      score += 50;
      hud();
    }
  }
  draw();
  requestAnimationFrame(tick);
}

document.addEventListener('keydown', function (e) {
  if (e.key === 'ArrowLeft' || e.key === 'a') { keys.left = true; e.preventDefault(); }
  if (e.key === 'ArrowRight' || e.key === 'd') { keys.right = true; e.preventDefault(); }
  if (e.key === ' ') { launch(); e.preventDefault(); }
});
document.addEventListener('keyup', function (e) {
  if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd') keys.right = false;
});
cv.addEventListener('mousemove', function (e) {
  var rect = cv.getBoundingClientRect();
  var x = (e.clientX - rect.left) * (W / rect.width);
  paddle.x = x - paddle.w / 2;
});
cv.addEventListener('mousedown', launch);
cv.addEventListener('touchstart', function (e) {
  var rect = cv.getBoundingClientRect();
  var x = (e.touches[0].clientX - rect.left) * (W / rect.width);
  paddle.x = x - paddle.w / 2;
  launch();
}, { passive: true });
cv.addEventListener('touchmove', function (e) {
  var rect = cv.getBoundingClientRect();
  var x = (e.touches[0].clientX - rect.left) * (W / rect.width);
  paddle.x = x - paddle.w / 2;
  e.preventDefault();
}, { passive: false });

window.__restart = reset;
reset();
requestAnimationFrame(tick);
})();`

  return renderShell({
    id: 'breakout',
    title: '打砖块',
    subtitle: '用挡板反弹小球，清空所有砖块',
    accent: '#f97316',
    soft: '#fdba74',
    hud,
    stage,
    script,
    hint: '鼠标 / 手指拖动挡板，<span class="kbd">← →</span> 也可移动，<span class="kbd">空格</span> 发球',
    tune: t,
  })
}

/* ------------------------------------------------------------------ */
/* Flappy 像素鸟                                                       */
/* ------------------------------------------------------------------ */

export function flappy(t: Tune): string {
  const hud = `<span class="chip">分数 <b id="score">0</b></span>
      <span class="chip">最高 <b id="best">0</b></span>`

  const stage = `    <div class="board" style="max-width:380px;margin:0 auto">
      <canvas id="cv" width="380" height="560"></canvas>
    </div>`

  const script = `(function () {
var T = __g.tune();
var SPD = T.speed || 1;
var cv = document.getElementById('cv');
var ctx = cv.getContext('2d');
var W = cv.width, H = cv.height;
var bird, pipes, score, state, best, frame, lastTime, spawnTimer;
var elScore = document.getElementById('score');
var elBest = document.getElementById('best');
best = __g.get('flappy.best', 0);
elBest.textContent = best;

function reset() {
  bird = { x: 100, y: H / 2, vy: 0, r: 13, rot: 0 };
  pipes = [];
  score = 0; state = 'ready'; frame = 0; spawnTimer = 0;
  hud(); draw();
}
function hud() { elScore.textContent = score; }
function jump() {
  if (state === 'over') { reset(); state = 'ready'; return; }
  if (state === 'ready') state = 'playing';
  if (state === 'playing') bird.vy = -7.1;
}
function spawnPipe() {
  var gap = Math.max(128, 168 / SPD);
  var top = 60 + Math.random() * (H - gap - 200);
  pipes.push({ x: W + 30, top: top, gap: gap, scored: false });
}
function update(dt) {
  frame += dt;
  if (state === 'ready') {
    bird.y = H / 2 + Math.sin(frame / 260) * 12;
    return;
  }
  if (state === 'playing') {
    bird.vy += 0.46 * (dt / 16.67);
    bird.y += bird.vy * (dt / 16.67);
    bird.rot = Math.max(-0.45, Math.min(1.1, bird.vy / 12));
    spawnTimer += dt;
    if (spawnTimer > 1500 / SPD) { spawnTimer = 0; spawnPipe(); }
    for (var i = 0; i < pipes.length; i++) {
      var p = pipes[i];
      p.x -= 2.5 * SPD * (dt / 16.67);
      if (!p.scored && p.x + 62 < bird.x) { p.scored = true; score++; hud(); }
      if (bird.x + bird.r > p.x && bird.x - bird.r < p.x + 62) {
        if (bird.y - bird.r < p.top || bird.y + bird.r > p.top + p.gap) return die();
      }
    }
    pipes = pipes.filter(function (p) { return p.x > -80; });
    if (bird.y + bird.r > H - 46 || bird.y - bird.r < 0) return die();
  }
}
function die() {
  state = 'over';
  if (score > best) { best = score; __g.set('flappy.best', best); elBest.textContent = best; }
}
function draw() {
  var sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0b1220');
  sky.addColorStop(1, '#0a0b10');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(255,255,255,.05)';
  for (var s = 0; s < 26; s++) {
    var sx = (s * 97 + frame * 0.2) % W;
    var sy = (s * 53) % (H - 80);
    ctx.fillRect(sx, sy, 1.6, 1.6);
  }

  for (var i = 0; i < pipes.length; i++) {
    var p = pipes[i];
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(p.x, 0, 62, p.top);
    ctx.fillRect(p.x, p.top + p.gap, 62, H - p.top - p.gap - 46);
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    ctx.fillRect(p.x + 4, 0, 6, p.top);
    ctx.fillRect(p.x + 4, p.top + p.gap, 6, H - p.top - p.gap - 46);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(p.x - 3, p.top - 16, 68, 16);
    ctx.fillRect(p.x - 3, p.top + p.gap, 68, 16);
  }

  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, H - 46, W, 46);
  ctx.fillStyle = 'rgba(255,255,255,.08)';
  ctx.fillRect(0, H - 46, W, 2);

  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate(bird.rot);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.moveTo(13, -1);
  ctx.lineTo(24, 4);
  ctx.lineTo(13, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(6, -4, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(7.4, -4, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.beginPath();
  ctx.ellipse(-6, 2, 8, 5, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (state !== 'playing') {
    ctx.fillStyle = 'rgba(10,11,16,.6)';
    ctx.fillRect(0, H / 2 - 74, W, 118);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = '600 20px -apple-system,"PingFang SC",sans-serif';
    ctx.fillText(state === 'ready' ? '点击开始' : '游戏结束', W / 2, H / 2 - 26);
    ctx.fillStyle = 'rgba(255,255,255,.66)';
    ctx.font = '13px -apple-system,"PingFang SC",sans-serif';
    ctx.fillText(state === 'ready' ? '点击 / 空格 / 上箭头 让小鸟起飞' : '得分 ' + score + ' · 最高 ' + best, W / 2, H / 2 + 2);
    if (state === 'over') ctx.fillText('点击重新开始', W / 2, H / 2 + 24);
  }
}
function loop(ts) {
  if (!lastTime) lastTime = ts;
  var dt = Math.min(50, ts - lastTime);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

document.addEventListener('keydown', function (e) {
  if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') { jump(); e.preventDefault(); }
});
cv.addEventListener('mousedown', jump);
cv.addEventListener('touchstart', function (e) { e.preventDefault(); jump(); }, { passive: false });

window.__restart = reset;
reset();
requestAnimationFrame(loop);
})();`

  return renderShell({
    id: 'flappy',
    title: '像素鸟',
    subtitle: '穿过管道缝隙，别撞上去',
    accent: '#0ea5e9',
    soft: '#7dd3fc',
    hud,
    stage,
    script,
    hint: '点击画面 / <span class="kbd">空格</span> 起飞，每穿过一根管道 +1 分',
    tune: t,
    maxWidth: 420,
  })
}

/* ------------------------------------------------------------------ */
/* 飞机大战                                                            */
/* ------------------------------------------------------------------ */

export function shooter(t: Tune): string {
  const hud = `<span class="chip">分数 <b id="score">0</b></span>
      <span class="chip">生命 <b id="lives">3</b></span>
      <span class="chip">最高 <b id="best">0</b></span>`

  const stage = `    <div class="board" style="max-width:420px;margin:0 auto">
      <canvas id="cv" width="420" height="560"></canvas>
    </div>`

  const script = `(function () {
var T = __g.tune();
var SPD = T.speed || 1;
var cv = document.getElementById('cv');
var ctx = cv.getContext('2d');
var W = cv.width, H = cv.height;
var accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#6d4df5';
var soft = getComputedStyle(document.documentElement).getPropertyValue('--accent-soft').trim() || '#9d85ff';
var hero, bullets, foes, stars, score, lives, over, frame, lastTime, fireTimer, spawnTimer, keys;
var best = __g.get('shooter.best', 0);
var elScore = document.getElementById('score');
var elLives = document.getElementById('lives');
var elBest = document.getElementById('best');
elBest.textContent = best;

function reset() {
  hero = { x: W / 2, y: H - 62, r: 15 };
  bullets = []; foes = []; stars = [];
  for (var i = 0; i < 46; i++) {
    stars.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 1.6 + 0.4 });
  }
  score = 0; lives = 3; over = false; frame = 0; fireTimer = 0; spawnTimer = 0; lastTime = 0;
  keys = {};
  hud(); draw();
}
function hud() { elScore.textContent = score; elLives.textContent = lives; }
function shoot() {
  bullets.push({ x: hero.x, y: hero.y - 18, vy: -7.4 });
  bullets.push({ x: hero.x - 10, y: hero.y - 8, vy: -7.4 });
  bullets.push({ x: hero.x + 10, y: hero.y - 8, vy: -7.4 });
}
function spawnFoe() {
  var r = 12 + Math.random() * 10;
  foes.push({
    x: 30 + Math.random() * (W - 60),
    y: -30,
    r: r,
    vy: (1.1 + Math.random() * 0.8) * SPD,
    hp: r > 19 ? 2 : 1,
    hue: Math.random() > 0.5 ? accent : '#f87171'
  });
}
function update(dt) {
  var f = dt / 16.67;
  frame += dt;
  if (!over) {
    if (keys.left) hero.x -= 5.4 * f;
    if (keys.right) hero.x += 5.4 * f;
    if (keys.up) hero.y -= 5.4 * f;
    if (keys.down) hero.y += 5.4 * f;
    hero.x = Math.max(18, Math.min(W - 18, hero.x));
    hero.y = Math.max(H * 0.45, Math.min(H - 26, hero.y));

    fireTimer += dt;
    if (fireTimer > 230) { fireTimer = 0; shoot(); }
    spawnTimer += dt;
    var rate = Math.max(360, 900 / SPD);
    if (spawnTimer > rate) { spawnTimer = 0; spawnFoe(); }

    bullets.forEach(function (b) { b.y += b.vy * f; });
    bullets = bullets.filter(function (b) { return b.y > -20; });

    foes.forEach(function (foe) { foe.y += foe.vy * f; });
    foes = foes.filter(function (foe) {
      if (foe.y > H + 40) return false;
      for (var i = 0; i < bullets.length; i++) {
        var b = bullets[i];
        var dx = b.x - foe.x, dy = b.y - foe.y;
        if (dx * dx + dy * dy < (foe.r + 5) * (foe.r + 5)) {
          bullets.splice(i, 1);
          foe.hp--;
          if (foe.hp <= 0) { score += 10; hud(); return false; }
          return true;
        }
      }
      var hx = hero.x - foe.x, hy = hero.y - foe.y;
      if (hx * hx + hy * hy < (foe.r + hero.r) * (foe.r + hero.r)) {
        lives--; hud();
        if (lives <= 0) die();
        return false;
      }
      return true;
    });

    stars.forEach(function (s) {
      s.y += s.s * 1.6 * f;
      if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
    });
  }
}
function die() {
  over = true;
  if (score > best) { best = score; __g.set('shooter.best', best); elBest.textContent = best; }
}
function drawShip(x, y, r, color, up) {
  ctx.save();
  ctx.translate(x, y);
  if (!up) ctx.rotate(Math.PI);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.2);
  ctx.lineTo(r, r * 0.7);
  ctx.lineTo(0, r * 0.35);
  ctx.lineTo(-r, r * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  ctx.beginPath();
  ctx.arc(0, -r * 0.15, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#07080d';
  ctx.fillRect(0, 0, W, H);
  stars.forEach(function (s) {
    ctx.fillStyle = 'rgba(255,255,255,' + (0.18 + s.s / 2.4) + ')';
    ctx.fillRect(s.x, s.y, 1.4, s.s * 2.2);
  });
  bullets.forEach(function (b) {
    ctx.fillStyle = soft;
    ctx.fillRect(b.x - 1.6, b.y - 8, 3.2, 12);
  });
  foes.forEach(function (foe) {
    ctx.save();
    ctx.shadowColor = foe.hue; ctx.shadowBlur = 12;
    ctx.fillStyle = foe.hue;
    ctx.beginPath();
    ctx.arc(foe.x, foe.y, foe.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,.34)';
    ctx.beginPath();
    ctx.arc(foe.x, foe.y - 2, foe.r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  });
  if (!over) drawShip(hero.x, hero.y, hero.r, '#e9ebf3', true);
  else {
    ctx.fillStyle = 'rgba(10,11,16,.7)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = '600 21px -apple-system,"PingFang SC",sans-serif';
    ctx.fillText('游戏结束', W / 2, H / 2 - 8);
    ctx.fillStyle = 'rgba(255,255,255,.66)';
    ctx.font = '13px -apple-system,"PingFang SC",sans-serif';
    ctx.fillText('击落得分 ' + score + ' · 点击重新开始', W / 2, H / 2 + 20);
  }
}
function loop(ts) {
  if (!lastTime) lastTime = ts;
  var dt = Math.min(60, ts - lastTime);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

document.addEventListener('keydown', function (e) {
  if (e.key === 'ArrowLeft' || e.key === 'a') { keys.left = true; e.preventDefault(); }
  if (e.key === 'ArrowRight' || e.key === 'd') { keys.right = true; e.preventDefault(); }
  if (e.key === 'ArrowUp' || e.key === 'w') { keys.up = true; e.preventDefault(); }
  if (e.key === 'ArrowDown' || e.key === 's') { keys.down = true; e.preventDefault(); }
});
document.addEventListener('keyup', function (e) {
  if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd') keys.right = false;
  if (e.key === 'ArrowUp' || e.key === 'w') keys.up = false;
  if (e.key === 'ArrowDown' || e.key === 's') keys.down = false;
});

function moveTo(clientX, clientY) {
  var rect = cv.getBoundingClientRect();
  hero.x = (clientX - rect.left) * (W / rect.width);
  hero.y = (clientY - rect.top) * (H / rect.height);
  hero.x = Math.max(18, Math.min(W - 18, hero.x));
  hero.y = Math.max(H * 0.4, Math.min(H - 26, hero.y));
}
cv.addEventListener('mousemove', function (e) { if (!over) moveTo(e.clientX, e.clientY); });
cv.addEventListener('mousedown', function () { if (over) reset(); });
cv.addEventListener('touchstart', function (e) {
  if (over) { reset(); return; }
  moveTo(e.touches[0].clientX, e.touches[0].clientY);
}, { passive: true });
cv.addEventListener('touchmove', function (e) {
  moveTo(e.touches[0].clientX, e.touches[0].clientY);
  e.preventDefault();
}, { passive: false });

window.__restart = reset;
reset();
requestAnimationFrame(loop);
})();`

  return renderShell({
    id: 'shooter',
    title: '飞机大战',
    subtitle: '自动开火，躲开敌机，尽量多击落几架',
    accent: '#3b82f6',
    soft: '#93c5fd',
    hud,
    stage,
    script,
    hint: '移动鼠标 / 手指拖动战机，<span class="kbd">WASD</span> 也可移动',
    tune: t,
    maxWidth: 460,
  })
}

/* ------------------------------------------------------------------ */
/* 乒乓球                                                              */
/* ------------------------------------------------------------------ */

export function pong(t: Tune): string {
  const hud = `<span class="chip">你 <b id="me">0</b></span>
      <span class="chip">电脑 <b id="cpu">0</b></span>`

  const stage = `    <div class="board" style="max-width:500px;margin:0 auto">
      <canvas id="cv" width="500" height="320"></canvas>
    </div>`

  const script = `(function () {
var T = __g.tune();
var SPD = T.speed || 1;
var cv = document.getElementById('cv');
var ctx = cv.getContext('2d');
var W = cv.width, H = cv.height;
var accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#6d4df5';
var soft = getComputedStyle(document.documentElement).getPropertyValue('--accent-soft').trim() || '#9d85ff';
var me, cpu, ball, myScore, cpuScore, keys, lastTime, target, paused;
var elMe = document.getElementById('me');
var elCpu = document.getElementById('cpu');

function reset() {
  me = { x: 18, y: H / 2 - 34, w: 10, h: 68, speed: 6.6 };
  cpu = { x: W - 28, y: H / 2 - 34, w: 10, h: 68, speed: 4.4 * Math.min(1.5, SPD) };
  ball = { x: W / 2, y: H / 2, r: 7, vx: 4.4, vy: 2.6 };
  myScore = 0; cpuScore = 0; keys = {}; lastTime = 0; target = null; paused = false;
  hud();
}
function hud() { elMe.textContent = myScore; elCpu.textContent = cpuScore; }
function serve(dir) {
  ball.x = W / 2; ball.y = H / 2;
  ball.vx = 4.4 * dir * SPD;
  ball.vy = (Math.random() * 2 - 1) * 3.2;
}
function update(dt) {
  var f = dt / 16.67;
  if (keys.up) me.y -= me.speed * f;
  if (keys.down) me.y += me.speed * f;
  me.y = Math.max(0, Math.min(H - me.h, me.y));
  if (target != null) me.y += (target - (me.y + me.h / 2)) * 0.18;

  var cpuTarget = ball.vx > 0 ? ball.y : H / 2;
  var cy = cpu.y + cpu.h / 2;
  if (cy < cpuTarget - 6) cpu.y += cpu.speed * f;
  else if (cy > cpuTarget + 6) cpu.y -= cpu.speed * f;
  cpu.y = Math.max(0, Math.min(H - cpu.h, cpu.y));

  ball.x += ball.vx * f;
  ball.y += ball.vy * f;
  if (ball.y < ball.r) { ball.y = ball.r; ball.vy *= -1; }
  if (ball.y > H - ball.r) { ball.y = H - ball.r; ball.vy *= -1; }

  if (ball.vx < 0 && ball.x - ball.r < me.x + me.w && ball.y > me.y && ball.y < me.y + me.h) {
    ball.x = me.x + me.w + ball.r;
    ball.vx = Math.abs(ball.vx) * 1.045;
    ball.vy += ((ball.y - (me.y + me.h / 2)) / me.h) * 3.4;
    clampSpeed();
  }
  if (ball.vx > 0 && ball.x + ball.r > cpu.x && ball.y > cpu.y && ball.y < cpu.y + cpu.h) {
    ball.x = cpu.x - ball.r;
    ball.vx = -Math.abs(ball.vx) * 1.045;
    ball.vy += ((ball.y - (cpu.y + cpu.h / 2)) / cpu.h) * 3.4;
    clampSpeed();
  }
  if (ball.x < -20) { cpuScore++; hud(); if (cpuScore >= 7) { cpuScore = 0; myScore = 0; hud(); } serve(1); }
  if (ball.x > W + 20) { myScore++; hud(); if (myScore >= 7) { myScore = 0; cpuScore = 0; hud(); } serve(-1); }
  draw();
}
function clampSpeed() {
  var max = 11;
  if (Math.abs(ball.vx) > max) ball.vx = max * Math.sign(ball.vx);
  if (Math.abs(ball.vy) > max) ball.vy = max * Math.sign(ball.vy);
  if (Math.abs(ball.vy) < 1.4) ball.vy = 1.4 * Math.sign(ball.vy || 1);
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,.02)';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,.1)';
  ctx.setLineDash([7, 9]);
  ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#e9ebf3';
  ctx.fillRect(me.x, me.y, me.w, me.h);
  ctx.fillStyle = '#6b7488';
  ctx.fillRect(cpu.x, cpu.y, cpu.w, cpu.h);
  ctx.save();
  ctx.shadowColor = soft; ctx.shadowBlur = 16;
  ctx.fillStyle = soft;
  ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.28)';
  ctx.font = '600 42px -apple-system,sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(myScore, W / 2 - 62, 54);
  ctx.fillText(cpuScore, W / 2 + 62, 54);
}
function loop(ts) {
  if (!lastTime) lastTime = ts;
  var dt = Math.min(48, ts - lastTime);
  lastTime = ts;
  update(dt);
  requestAnimationFrame(loop);
}
document.addEventListener('keydown', function (e) {
  if (e.key === 'ArrowUp' || e.key === 'w') { keys.up = true; target = null; e.preventDefault(); }
  if (e.key === 'ArrowDown' || e.key === 's') { keys.down = true; target = null; e.preventDefault(); }
});
document.addEventListener('keyup', function (e) {
  if (e.key === 'ArrowUp' || e.key === 'w') keys.up = false;
  if (e.key === 'ArrowDown' || e.key === 's') keys.down = false;
});
function moveTo(clientY) {
  var rect = cv.getBoundingClientRect();
  target = (clientY - rect.top) * (H / rect.height);
}
cv.addEventListener('mousemove', function (e) { moveTo(e.clientY); });
cv.addEventListener('touchstart', function (e) { moveTo(e.touches[0].clientY); e.preventDefault(); }, { passive: false });
cv.addEventListener('touchmove', function (e) { moveTo(e.touches[0].clientY); e.preventDefault(); }, { passive: false });

window.__restart = reset;
reset();
requestAnimationFrame(loop);
})();`

  return renderShell({
    id: 'pong',
    title: '乒乓球',
    subtitle: '先拿到 7 分获胜，球会越打越快',
    accent: '#a855f7',
    soft: '#d8b4fe',
    hud,
    stage,
    script,
    hint: '鼠标 / 手指控制左侧挡板，<span class="kbd">↑ ↓</span> 也可移动',
    tune: t,
    maxWidth: 540,
  })
}
