import { renderShell, type Tune } from './shell'

/* ------------------------------------------------------------------ */
/* 扫雷                                                                */
/* ------------------------------------------------------------------ */

export function minesweeper(t: Tune): string {
  const hud = `<span class="chip">地雷 <b id="mines">0</b></span>
      <span class="chip">用时 <b id="time">0s</b></span>
      <span class="chip">最快 <b id="best">—</b></span>`

  const stage = `    <div class="ms" id="board"></div>
    <p class="ms-tip" id="status">左键翻开，右键（手机长按）插旗</p>`

  const css = `
    .ms{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:5px;width:min(430px,92vw);margin:0 auto}
    .ms .cell{
      aspect-ratio:1;padding:0;border-radius:8px;border:1px solid rgba(255,255,255,.07);
      background:rgba(255,255,255,.055);color:#cfd6e6;font-size:clamp(10px,3.2vw,15px);font-weight:700;
      display:flex;align-items:center;justify-content:center;line-height:1;cursor:pointer;
    }
    .ms .cell:hover{background:rgba(255,255,255,.1)}
    .ms .cell.open{background:rgba(255,255,255,.02);border-color:rgba(255,255,255,.04);cursor:default;color:#8b93a7}
    .ms .cell.open:hover{background:rgba(255,255,255,.02)}
    .ms .cell.flag{background:rgba(251,191,36,.12);border-color:rgba(251,191,36,.3)}
    .ms .cell.boom{background:#b91c1c;border-color:#ef4444}
    .ms .cell.n1{color:#60a5fa}.ms .cell.n2{color:#34d399}.ms .cell.n3{color:#f87171}
    .ms .cell.n4{color:#a78bfa}.ms .cell.n5{color:#fb923c}.ms .cell.n6{color:#22d3ee}
    .ms .cell.n7{color:#f472b6}.ms .cell.n8{color:#e5e7eb}
    .ms-tip{text-align:center;font-size:12px;color:#737c93;margin:12px 0 0}
  `

  const script = `(function () {
var T = __g.tune();
var COLS = Math.max(5, Math.min(16, T.cols || 9));
var ROWS = Math.max(5, Math.min(16, T.rows || COLS));
var MINES = Math.max(3, Math.min(Math.round(COLS * ROWS * 0.22), T.mines || 10));
var boardEl = document.getElementById('board');
boardEl.style.setProperty('--n', COLS);
var total = COLS * ROWS;
var mine, openArr, flags, started, dead, won, secs, timer, suppress;
var best = __g.get('minesweeper.best', 0);
var elMines = document.getElementById('mines');
var elTime = document.getElementById('time');
var elBest = document.getElementById('best');
var elStatus = document.getElementById('status');
if (best) elBest.textContent = best + 's';

function reset() {
  mine = new Array(total).fill(false);
  openArr = new Array(total).fill(false);
  flags = new Array(total).fill(false);
  started = false; dead = false; won = false; secs = 0; suppress = false;
  if (timer) { clearInterval(timer); timer = null; }
  boardEl.innerHTML = '';
  for (var i = 0; i < total; i++) {
    var b = document.createElement('button');
    b.className = 'cell';
    b.setAttribute('data-i', i);
    b.setAttribute('type', 'button');
    boardEl.appendChild(b);
  }
  elMines.textContent = MINES;
  elTime.textContent = '0s';
  elStatus.textContent = '左键翻开，右键（手机长按）插旗';
  paint();
}
function runTimer() {
  if (timer) return;
  timer = setInterval(function () {
    if (dead || won) return;
    secs++;
    elTime.textContent = secs + 's';
  }, 1000);
}
function around(i) {
  var x = i % COLS, y = Math.floor(i / COLS), out = [];
  for (var dy = -1; dy <= 1; dy++) {
    for (var dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      var nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS) out.push(ny * COLS + nx);
    }
  }
  return out;
}
function plant(safe) {
  var blocked = {};
  blocked[safe] = true;
  around(safe).forEach(function (i) { blocked[i] = true; });
  var pool = [];
  for (var i = 0; i < total; i++) if (!blocked[i]) pool.push(i);
  for (var i = pool.length - 1; i > 0; i--) {
    var j = __g.rnd(i + 1);
    var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
  }
  var n = Math.min(MINES, pool.length);
  for (var k = 0; k < n; k++) mine[pool[k]] = true;
}
function count(i) {
  var n = 0;
  around(i).forEach(function (j) { if (mine[j]) n++; });
  return n;
}
function paintCell(i) {
  var el = boardEl.children[i];
  if (!el) return;
  el.className = 'cell';
  el.textContent = '';
  if (flags[i] && !openArr[i]) { el.className = 'cell flag'; el.textContent = '🚩'; return; }
  if (!openArr[i]) return;
  el.className = 'cell open';
  if (mine[i]) { el.className = 'cell open boom'; el.textContent = '💥'; return; }
  var n = count(i);
  if (n) { el.textContent = String(n); el.className = 'cell open n' + n; }
}
function paint() {
  for (var i = 0; i < total; i++) paintCell(i);
}
function reveal(i) {
  if (openArr[i] || flags[i]) return;
  openArr[i] = true;
  paintCell(i);
  if (count(i) === 0 && !mine[i]) {
    around(i).forEach(function (j) {
      if (!mine[j] && !openArr[j] && !flags[j]) reveal(j);
    });
  }
}
function open(i) {
  if (dead || won || openArr[i] || flags[i]) return;
  if (!started) { started = true; plant(i); runTimer(); }
  if (mine[i]) {
    dead = true;
    openArr[i] = true;
    paintCell(i);
    for (var k = 0; k < total; k++) if (mine[k]) { openArr[k] = true; paintCell(k); }
    if (timer) { clearInterval(timer); timer = null; }
    elStatus.textContent = '踩雷了，点击重新开始再来一局';
    return;
  }
  reveal(i);
  var left = 0;
  for (var j = 0; j < total; j++) if (!mine[j] && !openArr[j]) left++;
  if (!left) {
    won = true;
    if (timer) { clearInterval(timer); timer = null; }
    if (!best || secs < best) { best = secs; __g.set('minesweeper.best', best); elBest.textContent = best + 's'; }
    elStatus.textContent = '全部排雷完成，用时 ' + secs + ' 秒';
  }
}
function toggleFlag(i) {
  if (dead || won || openArr[i]) return;
  flags[i] = !flags[i];
  var used = 0;
  for (var k = 0; k < total; k++) if (flags[k]) used++;
  elMines.textContent = Math.max(0, MINES - used);
  paintCell(i);
}

boardEl.addEventListener('click', function (e) {
  var b = e.target.closest('.cell');
  if (!b) return;
  if (suppress) { suppress = false; return; }
  open(Number(b.getAttribute('data-i')));
});
boardEl.addEventListener('contextmenu', function (e) {
  var b = e.target.closest('.cell');
  if (!b) return;
  e.preventDefault();
  toggleFlag(Number(b.getAttribute('data-i')));
});

var pressTimer = null, pressIdx = -1;
boardEl.addEventListener('touchstart', function (e) {
  var b = e.target.closest('.cell');
  if (!b) return;
  pressIdx = Number(b.getAttribute('data-i'));
  pressTimer = setTimeout(function () {
    suppress = true;
    toggleFlag(pressIdx);
  }, 380);
}, { passive: true });
boardEl.addEventListener('touchend', function () {
  if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; }
}, { passive: true });
boardEl.addEventListener('touchmove', function () {
  if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; }
}, { passive: true });

window.__restart = reset;
reset();
})();`

  return renderShell({
    id: 'minesweeper',
    title: '扫雷',
    subtitle: '翻开所有安全格子，别踩到地雷',
    accent: '#ef4444',
    soft: '#fca5a5',
    hud,
    stage,
    css,
    script,
    hint: '左键翻开 · 右键插旗 · 手机长按插旗',
    tune: t,
  })
}

/* ------------------------------------------------------------------ */
/* 记忆翻牌                                                            */
/* ------------------------------------------------------------------ */

export function memory(t: Tune): string {
  const hud = `<span class="chip">配对 <b id="pairs">0</b></span>
      <span class="chip">步数 <b id="moves">0</b></span>
      <span class="chip">用时 <b id="time">0s</b></span>`

  const stage = `    <div class="mem" id="board"></div>
    <p class="mem-tip" id="status">翻开两张相同的图案即可消除</p>`

  const css = `
    .mem{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;width:min(380px,92vw);margin:0 auto}
    .mcard{position:relative;aspect-ratio:3/4;padding:0;border:none;background:transparent;perspective:600px;cursor:pointer}
    .mcard .inner{
      position:absolute;inset:0;transform-style:preserve-3d;transition:transform .32s ease;
      border-radius:12px;
    }
    .mcard.flipped .inner{transform:rotateY(180deg)}
    .mcard .face{
      position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
      border-radius:12px;backface-visibility:hidden;font-size:30px;
      border:1px solid rgba(255,255,255,.09);
    }
    .mcard .back{
      background:linear-gradient(145deg,rgba(255,255,255,.1),rgba(255,255,255,.03));
      color:rgba(255,255,255,.35);font-size:18px;
    }
    .mcard .front{
      background:rgba(255,255,255,.06);transform:rotateY(180deg);
    }
    .mcard.matched .front{background:rgba(52,211,153,.16);border-color:rgba(52,211,153,.4)}
    .mcard.matched{pointer-events:none}
    .mem-tip{text-align:center;font-size:12px;color:#737c93;margin:12px 0 0}
  `

  const script = `(function () {
var T = __g.tune();
var ALL = ['🍎','🍇','🍉','🍋','🍒','🥑','🍓','🥝','🍍','🥕','🌽','🍄'];
var PAIRS = Math.max(4, Math.min(12, T.cols || 8));
var boardEl = document.getElementById('board');
var elPairs = document.getElementById('pairs');
var elMoves = document.getElementById('moves');
var elTime = document.getElementById('time');
var elStatus = document.getElementById('status');
var first, second, lock, moves, matched, secs, timer, started, flipTimer;

function reset() {
  first = null; second = null; lock = false; moves = 0; matched = 0; secs = 0;
  if (timer) { clearInterval(timer); timer = null; }
  if (flipTimer) { clearTimeout(flipTimer); flipTimer = null; }
  started = false;
  elPairs.textContent = '0/' + PAIRS;
  elMoves.textContent = '0';
  elTime.textContent = '0s';
  elStatus.textContent = '翻开两张相同的图案即可消除';
  var deck = [];
  for (var i = 0; i < PAIRS; i++) { deck.push(ALL[i]); deck.push(ALL[i]); }
  for (var j = deck.length - 1; j > 0; j--) {
    var k = __g.rnd(j + 1);
    var t = deck[j]; deck[j] = deck[k]; deck[k] = t;
  }
  boardEl.innerHTML = '';
  deck.forEach(function (emoji, idx) {
    var b = document.createElement('button');
    b.className = 'mcard';
    b.setAttribute('type', 'button');
    b.setAttribute('data-i', idx);
    b.innerHTML = '<span class="inner"><span class="face back">?</span><span class="face front">' + emoji + '</span></span>';
    boardEl.appendChild(b);
  });
}
function tick() {
  if (!started) { started = true; timer = setInterval(function () { secs++; elTime.textContent = secs + 's'; }, 1000); }
}
function flip(card) {
  if (lock || card.classList.contains('flipped') || card.classList.contains('matched')) return;
  tick();
  card.classList.add('flipped');
  if (!first) { first = card; return; }
  second = card;
  moves++;
  elMoves.textContent = moves;
  lock = true;
  flipTimer = setTimeout(function () {
    flipTimer = null;
    if (!first || !second) { lock = false; return; }
    if (first.querySelector('.front').textContent === second.querySelector('.front').textContent) {
      first.classList.add('matched');
      second.classList.add('matched');
      matched++;
      elPairs.textContent = matched + '/' + PAIRS;
      if (matched === PAIRS) {
        if (timer) { clearInterval(timer); timer = null; }
        elStatus.textContent = '全部配对完成 🎉 共 ' + moves + ' 步 / ' + secs + ' 秒';
      }
    } else {
      first.classList.remove('flipped');
      second.classList.remove('flipped');
    }
    first = null; second = null; lock = false;
  }, 420);
}
boardEl.addEventListener('click', function (e) {
  var card = e.target.closest('.mcard');
  if (card) flip(card);
});

window.__restart = reset;
reset();
})();`

  return renderShell({
    id: 'memory',
    title: '记忆翻牌',
    subtitle: '记住图案位置，用最少的步数全部配对',
    accent: '#14b8a6',
    soft: '#5eead4',
    hud,
    stage,
    css,
    script,
    hint: '点击卡片翻开，两张相同即消除',
    tune: t,
    maxWidth: 460,
  })
}

/* ------------------------------------------------------------------ */
/* 推箱子                                                              */
/* ------------------------------------------------------------------ */

export function sokoban(t: Tune): string {
  const hud = `<span class="chip">关卡 <b id="level">1</b></span>
      <span class="chip">步数 <b id="moves">0</b></span>
      <span class="chip">完成 <b id="done">0/1</b></span>`

  const stage = `    <div class="board" style="max-width:400px;margin:0 auto">
      <canvas id="cv" width="400" height="300"></canvas>
    </div>
    <div class="pad" id="pad">
      <span class="gap"></span><button data-dir="up">↑</button><span class="gap"></span>
      <button data-dir="left">←</button><button data-dir="down">↓</button><button data-dir="right">→</button>
    </div>
    <div class="foot" style="justify-content:center">
      <button id="undo">撤销一步</button>
    </div>`

  const css = `
    .board canvas{background:#0c0e15}
  `

  const script = `(function () {
var LEVELS = [
  [
    '########',
    '#      #',
    '#  .   #',
    '#  $   #',
    '#  @   #',
    '########'
  ],
  [
    '########',
    '# .  . #',
    '#  $$  #',
    '#  @   #',
    '#      #',
    '########'
  ],
  [
    '########',
    '# .    #',
    '#  $   #',
    '#   .  #',
    '#  $@  #',
    '########'
  ]
];
var cv = document.getElementById('cv');
var ctx = cv.getContext('2d');
var elLevel = document.getElementById('level');
var elMoves = document.getElementById('moves');
var elDone = document.getElementById('done');
var accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#6d4df5';
var soft = getComputedStyle(document.documentElement).getPropertyValue('--accent-soft').trim() || '#9d85ff';
var map, px, py, levelIdx, moves, won, history, cell;
var cellsWide = 8, cellsHigh = 6;

function reset(idx) {
  levelIdx = typeof idx === 'number' ? idx : 0;
  var src = LEVELS[levelIdx % LEVELS.length];
  map = src.map(function (row) { return row.split(''); });
  cellsWide = map[0].length;
  cellsHigh = map.length;
  cell = Math.floor(Math.min(cv.width / cellsWide, cv.height / cellsHigh));
  for (var y = 0; y < map.length; y++) {
    for (var x = 0; x < map[y].length; x++) {
      if (map[y][x] === '@') { px = x; py = y; map[y][x] = ' '; }
    }
  }
  moves = 0; won = false; history = [];
  hud(); draw();
}
function hud() {
  elLevel.textContent = String(levelIdx + 1);
  elMoves.textContent = moves;
  var boxes = 0, onTarget = 0;
  for (var y = 0; y < map.length; y++) {
    for (var x = 0; x < map[y].length; x++) {
      if (map[y][x] === '$') boxes++;
      if (map[y][x] === '*') onTarget++;
    }
  }
  elDone.textContent = onTarget + '/' + boxes + (boxes === 0 ? ' ' : '');
}
function snapshot() {
  history.push({ map: map.map(function (r) { return r.join(''); }), px: px, py: py, moves: moves });
  if (history.length > 60) history.shift();
}
function move(dx, dy) {
  if (won) return;
  var nx = px + dx, ny = py + dy;
  var row = map[ny];
  if (!row || row[nx] === '#' || row[nx] === undefined) return;
  var target = map[ny][nx];
  if (target === '$' || target === '*') {
    var bx = nx + dx, by = ny + dy;
    var bRow = map[by];
    if (!bRow) return;
    var beyond = bRow[bx];
    if (beyond === '#' || beyond === undefined || beyond === '$' || beyond === '*') return;
    snapshot();
    bRow[bx] = beyond === '.' ? '*' : '$';
    row[nx] = target === '*' ? '.' : ' ';
  } else {
    snapshot();
  }
  px = nx; py = ny;
  moves++;
  hud(); draw();
  checkWin();
}
function checkWin() {
  for (var y = 0; y < map.length; y++) {
    for (var x = 0; x < map[y].length; x++) {
      if (map[y][x] === '$') return;
    }
  }
  won = true;
  ctx.fillStyle = 'rgba(10,11,16,.78)';
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = '600 20px -apple-system,"PingFang SC",sans-serif';
  ctx.fillText('过关！', cv.width / 2, cv.height / 2 - 8);
  ctx.fillStyle = 'rgba(255,255,255,.65)';
  ctx.font = '13px -apple-system,"PingFang SC",sans-serif';
  ctx.fillText('用时 ' + moves + ' 步 · 点击「重新开始」进入下一关', cv.width / 2, cv.height / 2 + 20);
}
function undo() {
  if (!history.length || won) return;
  var s = history.pop();
  map = s.map.map(function (r) { return r.split(''); });
  px = s.px; py = s.py; moves = s.moves;
  hud(); draw();
}
function draw() {
  ctx.clearRect(0, 0, cv.width, cv.height);
  var ox = (cv.width - cellsWide * cell) / 2;
  var oy = (cv.height - cellsHigh * cell) / 2;
  for (var y = 0; y < map.length; y++) {
    for (var x = 0; x < map[y].length; x++) {
      var ch = map[y][x];
      var cx = ox + x * cell, cy = oy + y * cell;
      if (ch === '#') {
        ctx.fillStyle = '#252b3a';
        ctx.fillRect(cx, cy, cell, cell);
        ctx.fillStyle = 'rgba(255,255,255,.05)';
        ctx.fillRect(cx + 1, cy + 1, cell - 2, 2);
        continue;
      }
      ctx.fillStyle = 'rgba(255,255,255,.022)';
      ctx.fillRect(cx, cy, cell, cell);
      ctx.strokeStyle = 'rgba(255,255,255,.035)';
      ctx.strokeRect(cx + 0.5, cy + 0.5, cell - 1, cell - 1);
      if (ch === '.' || ch === '*') {
        ctx.fillStyle = 'rgba(52,211,153,.85)';
        ctx.beginPath();
        ctx.arc(cx + cell / 2, cy + cell / 2, cell * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
      if (ch === '$' || ch === '*') {
        ctx.fillStyle = ch === '*' ? '#34d399' : accent;
        var p = cell * 0.16;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(cx + p, cy + p, cell - p * 2, cell - p * 2, 5);
        else ctx.rect(cx + p, cy + p, cell - p * 2, cell - p * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,.28)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(ox + px * cell + cell / 2, oy + py * cell + cell / 2, cell * 0.29, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a0b10';
  ctx.beginPath();
  ctx.arc(ox + px * cell + cell / 2 - cell * 0.1, oy + py * cell + cell / 2 - cell * 0.05, cell * 0.045, 0, Math.PI * 2);
  ctx.arc(ox + px * cell + cell / 2 + cell * 0.1, oy + py * cell + cell / 2 - cell * 0.05, cell * 0.045, 0, Math.PI * 2);
  ctx.fill();
}
document.addEventListener('keydown', function (e) {
  var k = e.key;
  if (k === 'ArrowUp' || k === 'w') { move(0, -1); e.preventDefault(); }
  else if (k === 'ArrowDown' || k === 's') { move(0, 1); e.preventDefault(); }
  else if (k === 'ArrowLeft' || k === 'a') { move(-1, 0); e.preventDefault(); }
  else if (k === 'ArrowRight' || k === 'd') { move(1, 0); e.preventDefault(); }
  else if (k === 'z' || k === 'Z') undo();
});
document.getElementById('pad').addEventListener('click', function (e) {
  var b = e.target.closest('button');
  if (!b) return;
  var d = b.getAttribute('data-dir');
  if (d === 'up') move(0, -1);
  else if (d === 'down') move(0, 1);
  else if (d === 'left') move(-1, 0);
  else if (d === 'right') move(1, 0);
});
document.getElementById('undo').onclick = undo;

window.__restart = function () {
  reset(won ? levelIdx + 1 : levelIdx);
};
reset(0);
})();`

  return renderShell({
    id: 'sokoban',
    title: '推箱子',
    subtitle: '把所有箱子推到绿色目标点上，共 3 关',
    accent: '#d97706',
    soft: '#fbbf24',
    hud,
    stage,
    css,
    script,
    hint: '<span class="kbd">↑↓←→</span> / <span class="kbd">WASD</span> 移动，<span class="kbd">Z</span> 撤销',
    tune: t,
    maxWidth: 440,
  })
}

/* ------------------------------------------------------------------ */
/* 打地鼠                                                              */
/* ------------------------------------------------------------------ */

export function whack(t: Tune): string {
  const hud = `<span class="chip">分数 <b id="score">0</b></span>
      <span class="chip">剩余 <b id="time">30s</b></span>
      <span class="chip">最高 <b id="best">0</b></span>`

  const stage = `    <div class="whack" id="board"></div>
    <p class="w-tip" id="status">30 秒内尽可能多地敲中地鼠</p>`

  const css = `
    .whack{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;width:min(360px,90vw);margin:0 auto}
    .hole{
      position:relative;aspect-ratio:1;border-radius:50%;overflow:hidden;cursor:pointer;
      background:radial-gradient(circle at 50% 120%,rgba(255,255,255,.09),rgba(0,0,0,.35));
      border:1px solid rgba(255,255,255,.08);
    }
    .mole{
      position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
      font-size:min(13vw,44px);transform:translateY(105%);transition:transform .12s ease;
    }
    .hole.up .mole{transform:translateY(6%)}
    .hole.hit .mole{transform:translateY(105%) scale(.85)}
    .w-tip{text-align:center;font-size:12px;color:#737c93;margin:14px 0 0}
  `

  const script = `(function () {
var T = __g.tune();
var SPD = T.speed || 1;
var boardEl = document.getElementById('board');
var elScore = document.getElementById('score');
var elTime = document.getElementById('time');
var elBest = document.getElementById('best');
var elStatus = document.getElementById('status');
var holes = [], score, best, left, playing, popTimer, clockTimer, active, activeIdx;
best = __g.get('whack.best', 0);
elBest.textContent = best;

function reset() {
  score = 0; left = 30; playing = true; active = null; activeIdx = -1;
  if (popTimer) clearTimeout(popTimer);
  if (clockTimer) clearInterval(clockTimer);
  elScore.textContent = '0';
  elTime.textContent = '30s';
  elStatus.textContent = '30 秒内尽可能多地敲中地鼠';
  boardEl.innerHTML = '';
  holes = [];
  for (var i = 0; i < 9; i++) {
    var h = document.createElement('div');
    h.className = 'hole';
    h.setAttribute('data-i', i);
    h.innerHTML = '<span class="mole">🐹</span>';
    boardEl.appendChild(h);
    holes.push(h);
  }
  clockTimer = setInterval(function () {
    left--;
    elTime.textContent = left + 's';
    if (left <= 0) finish();
  }, 1000);
  pop();
}
function pop() {
  if (!playing) return;
  if (activeIdx >= 0 && holes[activeIdx]) {
    holes[activeIdx].classList.remove('up');
    holes[activeIdx].classList.remove('hit');
  }
  activeIdx = __g.rnd(9);
  holes[activeIdx].classList.add('up');
  var stay = Math.max(420, 780 / SPD);
  popTimer = setTimeout(function () {
    if (!playing) return;
    if (holes[activeIdx]) holes[activeIdx].classList.remove('up');
    popTimer = setTimeout(pop, 260 / SPD);
  }, stay);
}
function hit(i) {
  if (!playing || i !== activeIdx) return;
  holes[i].classList.remove('up');
  holes[i].classList.add('hit');
  score += 10;
  elScore.textContent = score;
  if (activeIdx >= 0) {
    clearTimeout(popTimer);
    setTimeout(pop, 120);
  }
}
function finish() {
  playing = false;
  if (popTimer) clearTimeout(popTimer);
  if (clockTimer) clearInterval(clockTimer);
  holes.forEach(function (h) { h.classList.remove('up'); });
  if (score > best) { best = score; __g.set('whack.best', best); elBest.textContent = best; }
  elStatus.textContent = '时间到，得分 ' + score + ' · 点击重新开始再来一局';
}
boardEl.addEventListener('click', function (e) {
  var h = e.target.closest('.hole');
  if (!h) return;
  hit(Number(h.getAttribute('data-i')));
});
boardEl.addEventListener('touchstart', function (e) {
  var h = e.target.closest('.hole');
  if (!h) return;
  e.preventDefault();
  hit(Number(h.getAttribute('data-i')));
}, { passive: false });

window.__restart = reset;
reset();
})();`

  return renderShell({
    id: 'whack',
    title: '打地鼠',
    subtitle: '手速够快，30 秒内敲到更多地鼠',
    accent: '#eab308',
    soft: '#fde047',
    hud,
    stage,
    css,
    script,
    hint: '点击 / 轻触冒头的地鼠得分，每只 10 分',
    tune: t,
    maxWidth: 420,
  })
}
