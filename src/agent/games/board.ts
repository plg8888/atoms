import { renderShell, type Tune } from './shell'

/* ------------------------------------------------------------------ */
/* 井字棋                                                              */
/* ------------------------------------------------------------------ */

export function tictactoe(t: Tune): string {
  const hud = `<span class="chip">你 <b id="me">0</b></span>
      <span class="chip">电脑 <b id="cpu">0</b></span>
      <span class="chip">平局 <b id="draw">0</b></span>`

  const stage = `    <div class="ttt" id="board"></div>
    <p class="ttt-tip" id="status">你先手，点击格子落子（X）</p>`

  const css = `
    .ttt{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;width:min(320px,84vw);margin:0 auto}
    .ttt .sq{
      aspect-ratio:1;padding:0;border-radius:14px;border:1px solid rgba(255,255,255,.08);
      background:rgba(255,255,255,.04);font-size:44px;font-weight:700;line-height:1;
      display:flex;align-items:center;justify-content:center;cursor:pointer;color:#e9ebf3;
    }
    .ttt .sq.x{color:#60a5fa}
    .ttt .sq.o{color:#f472b6}
    .ttt .sq.win{background:rgba(52,211,153,.14);border-color:rgba(52,211,153,.45)}
    .ttt .sq:disabled{cursor:default}
    .ttt-tip{text-align:center;font-size:12.5px;color:#8b93a7;margin:14px 0 0}
  `

  const script = `(function () {
var T = __g.tune();
var AI_LEVEL = T.ai || 'hard';
var boardEl = document.getElementById('board');
var elMe = document.getElementById('me');
var elCpu = document.getElementById('cpu');
var elDraw = document.getElementById('draw');
var elStatus = document.getElementById('status');
var state, over, busy, startWithPlayer;
var scoreMe = __g.get('tictactoe.me', 0);
var scoreCpu = __g.get('tictactoe.cpu', 0);
var scoreDraw = __g.get('tictactoe.draw', 0);
elMe.textContent = scoreMe;
elCpu.textContent = scoreCpu;
elDraw.textContent = scoreDraw;

function reset(first) {
  startWithPlayer = first == null ? true : first;
  state = new Array(9).fill('');
  over = false; busy = false;
  paint();
  if (startWithPlayer) {
    elStatus.textContent = '你先手，点击格子落子（X）';
  } else {
    elStatus.textContent = '这局电脑先手…';
    busy = true;
    setTimeout(function () { computerMove(); }, 320);
  }
}
function paint(winLine) {
  boardEl.innerHTML = '';
  for (var i = 0; i < 9; i++) {
    var b = document.createElement('button');
    b.className = 'sq' + (state[i] === 'X' ? ' x' : state[i] === 'O' ? ' o' : '');
    if (winLine && winLine.indexOf(i) >= 0) b.className += ' win';
    b.textContent = state[i];
    b.disabled = Boolean(state[i]) || over || busy;
    b.setAttribute('data-i', i);
    boardEl.appendChild(b);
  }
}
function lines() {
  return [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
}
function winner(b) {
  var ls = lines();
  for (var i = 0; i < ls.length; i++) {
    var l = ls[i];
    if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return { who: b[l[0]], line: l };
  }
  return null;
}
function place(i, who) {
  state[i] = who;
  paint();
  var w = winner(state);
  if (w) return finish(w.who, w.line);
  if (state.every(function (v) { return v; })) return finish('draw');
  return null;
}
function finish(result, line) {
  over = true;
  if (line) paint(line); else paint();
  if (result === 'X') {
    scoreMe++; elMe.textContent = scoreMe; __g.set('tictactoe.me', scoreMe);
    elStatus.textContent = '你赢了！点击重新开始再来一局';
  } else if (result === 'O') {
    scoreCpu++; elCpu.textContent = scoreCpu; __g.set('tictactoe.cpu', scoreCpu);
    elStatus.textContent = '电脑赢了，点击重新开始再试一次';
  } else {
    scoreDraw++; elDraw.textContent = scoreDraw; __g.set('tictactoe.draw', scoreDraw);
    elStatus.textContent = '平局，棋逢对手';
  }
}
function minimax(b, player) {
  var w = winner(b);
  if (w) return { score: w.who === 'O' ? 10 : -10 };
  var empty = [];
  for (var i = 0; i < 9; i++) if (!b[i]) empty.push(i);
  if (!empty.length) return { score: 0 };
  var moves = [];
  for (var k = 0; k < empty.length; k++) {
    var idx = empty[k];
    b[idx] = player;
    var r = minimax(b, player === 'O' ? 'X' : 'O');
    b[idx] = '';
    moves.push({ i: idx, score: r.score });
  }
  var best = moves[0];
  for (var m = 1; m < moves.length; m++) {
    if (player === 'O' ? moves[m].score > best.score : moves[m].score < best.score) best = moves[m];
  }
  return best;
}
function computerMove() {
  if (over) return;
  var empty = [];
  for (var i = 0; i < 9; i++) if (!state[i]) empty.push(i);
  if (!empty.length) return;
  var choice;
  if (AI_LEVEL === 'easy' && Math.random() < 0.55) {
    choice = empty[__g.rnd(empty.length)];
  } else {
    var copy = state.slice();
    choice = minimax(copy, 'O').i;
  }
  place(choice, 'O');
  busy = false;
  if (!over) {
    elStatus.textContent = '轮到你了（X）';
    paint();
  }
}
boardEl.addEventListener('click', function (e) {
  var b = e.target.closest('.sq');
  if (!b || over || busy) return;
  var i = Number(b.getAttribute('data-i'));
  if (state[i]) return;
  var done = place(i, 'X');
  if (done || over) return;
  busy = true;
  paint();
  elStatus.textContent = '电脑思考中…';
  setTimeout(function () { computerMove(); }, 260);
});

window.__restart = reset;
reset(true);
})();`

  return renderShell({
    id: 'tictactoe',
    title: '井字棋',
    subtitle: '人机对战，先连成一线者获胜',
    accent: '#0ea5e9',
    soft: '#7dd3fc',
    hud,
    stage,
    css,
    script,
    hint: '点击空格落子，X 是你，O 是电脑',
    tune: t,
    maxWidth: 420,
  })
}

/* ------------------------------------------------------------------ */
/* 五子棋                                                              */
/* ------------------------------------------------------------------ */

export function gomoku(t: Tune): string {
  const hud = `<span class="chip">你 <b id="me">0</b></span>
      <span class="chip">电脑 <b id="cpu">0</b></span>
      <span class="chip">步数 <b id="step">0</b></span>`

  const stage = `    <div class="board" style="max-width:520px;margin:0 auto">
      <canvas id="cv" width="520" height="520"></canvas>
    </div>
    <p class="ttt-tip" id="status">你执黑先行，连成五子获胜</p>`

  const css = `
    .ttt-tip{text-align:center;font-size:12.5px;color:#8b93a7;margin:12px 0 0}
  `

  const script = `(function () {
var T = __g.tune();
var N = 15;
var cv = document.getElementById('cv');
var ctx = cv.getContext('2d');
var PAD = 24;
var CELL = (cv.width - PAD * 2) / (N - 1);
var board, over, busy, moves, lastMove;
var elMe = document.getElementById('me');
var elCpu = document.getElementById('cpu');
var elStep = document.getElementById('step');
var elStatus = document.getElementById('status');
var scoreMe = __g.get('gomoku.me', 0);
var scoreCpu = __g.get('gomoku.cpu', 0);
elMe.textContent = scoreMe;
elCpu.textContent = scoreCpu;
var DIRS = [[1,0],[0,1],[1,1],[1,-1]];

function reset() {
  board = [];
  for (var y = 0; y < N; y++) board.push(new Array(N).fill(0));
  over = false; busy = false; moves = 0; lastMove = null;
  elStep.textContent = '0';
  elStatus.textContent = '你执黑先行，连成五子获胜';
  draw();
}
function inb(x, y) { return x >= 0 && y >= 0 && x < N && y < N; }
function draw() {
  ctx.fillStyle = '#151923';
  ctx.fillRect(0, 0, cv.width, cv.height);
  var g = ctx.createLinearGradient(0, 0, cv.width, cv.height);
  g.addColorStop(0, 'rgba(255,255,255,.035)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.strokeStyle = 'rgba(255,255,255,.12)';
  ctx.lineWidth = 1;
  for (var i = 0; i < N; i++) {
    ctx.beginPath();
    ctx.moveTo(PAD + i * CELL, PAD);
    ctx.lineTo(PAD + i * CELL, PAD + (N - 1) * CELL);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(PAD, PAD + i * CELL);
    ctx.lineTo(PAD + (N - 1) * CELL, PAD + i * CELL);
    ctx.stroke();
  }
  [3, 7, 11].forEach(function (x) {
    [3, 7, 11].forEach(function (y) {
      ctx.fillStyle = 'rgba(255,255,255,.3)';
      ctx.beginPath();
      ctx.arc(PAD + x * CELL, PAD + y * CELL, 2.4, 0, Math.PI * 2);
      ctx.fill();
    });
  });
  for (var y = 0; y < N; y++) {
    for (var x = 0; x < N; x++) {
      if (!board[y][x]) continue;
      var cx = PAD + x * CELL, cy = PAD + y * CELL;
      ctx.beginPath();
      ctx.arc(cx, cy, CELL * 0.42, 0, Math.PI * 2);
      if (board[y][x] === 1) {
        ctx.fillStyle = '#0f1117';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        ctx.fillStyle = '#f4f6fb';
        ctx.fill();
      }
    }
  }
  if (lastMove) {
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(PAD + lastMove.x * CELL, PAD + lastMove.y * CELL, CELL * 0.52, 0, Math.PI * 2);
    ctx.stroke();
  }
}
function stepScore(len, open) {
  if (len >= 5) return 10000000;
  if (len === 4) return open === 2 ? 1000000 : open === 1 ? 12000 : 0;
  if (len === 3) return open === 2 ? 50000 : open === 1 ? 600 : 0;
  if (len === 2) return open === 2 ? 600 : open === 1 ? 60 : 0;
  return open === 2 ? 12 : 2;
}
function evalAt(x, y, who) {
  var total = 0;
  for (var d = 0; d < 4; d++) {
    var dx = DIRS[d][0], dy = DIRS[d][1];
    var count = 1, open = 0;
    var i = 1;
    while (inb(x + dx * i, y + dy * i) && board[y + dy * i][x + dx * i] === who) { count++; i++; }
    if (inb(x + dx * i, y + dy * i) && board[y + dy * i][x + dx * i] === 0) open++;
    i = 1;
    while (inb(x - dx * i, y - dy * i) && board[y - dy * i][x - dx * i] === who) { count++; i++; }
    if (inb(x - dx * i, y - dy * i) && board[y - dy * i][x - dx * i] === 0) open++;
    total += stepScore(count, open);
  }
  return total;
}
function isWin(x, y, who) {
  for (var d = 0; d < 4; d++) {
    var dx = DIRS[d][0], dy = DIRS[d][1];
    var count = 1;
    for (var s = -1; s <= 1; s += 2) {
      var i = 1;
      while (inb(x + dx * i * s, y + dy * i * s) && board[y + dy * i * s][x + dx * i * s] === who) { count++; i++; }
    }
    if (count >= 5) return true;
  }
  return false;
}
function finish(who) {
  over = true;
  if (who === 1) {
    scoreMe++; elMe.textContent = scoreMe; __g.set('gomoku.me', scoreMe);
    elStatus.textContent = '五子连珠，你赢了！点击重新开始再来一局';
  } else {
    scoreCpu++; elCpu.textContent = scoreCpu; __g.set('gomoku.cpu', scoreCpu);
    elStatus.textContent = '电脑连成五子，点击重新开始再战';
  }
  draw();
}
function candidates() {
  var set = {};
  for (var y = 0; y < N; y++) {
    for (var x = 0; x < N; x++) {
      if (!board[y][x]) continue;
      for (var dy = -2; dy <= 2; dy++) {
        for (var dx = -2; dx <= 2; dx++) {
          var nx = x + dx, ny = y + dy;
          if (inb(nx, ny) && !board[ny][nx]) set[ny * N + nx] = true;
        }
      }
    }
  }
  var out = [];
  Object.keys(set).forEach(function (k) {
    var n = Number(k);
    out.push({ x: n % N, y: Math.floor(n / N) });
  });
  if (!out.length) out.push({ x: 7, y: 7 });
  return out;
}
function aiMove() {
  if (over) return;
  var list = candidates();
  var best = list[0], bestScore = -1;
  for (var i = 0; i < list.length; i++) {
    var p = list[i];
    var mine = evalAt(p.x, p.y, 2);
    var theirs = evalAt(p.x, p.y, 1);
    var center = 14 - Math.abs(p.x - 7) - Math.abs(p.y - 7);
    var s = mine * 1.08 + theirs + center * 0.6 + Math.random() * 5;
    if (s > bestScore) { bestScore = s; best = p; }
  }
  board[best.y][best.x] = 2;
  moves++;
  lastMove = best;
  elStep.textContent = moves;
  draw();
  if (isWin(best.x, best.y, 2)) return finish(2);
  busy = false;
  elStatus.textContent = '轮到你落子';
}
function play(x, y) {
  if (over || busy || board[y][x]) return;
  board[y][x] = 1;
  moves++;
  lastMove = { x: x, y: y };
  elStep.textContent = moves;
  draw();
  if (isWin(x, y, 1)) return finish(1);
  busy = true;
  elStatus.textContent = '电脑思考中…';
  setTimeout(aiMove, 220);
}
cv.addEventListener('click', function (e) {
  var rect = cv.getBoundingClientRect();
  var x = (e.clientX - rect.left) * (cv.width / rect.width);
  var y = (e.clientY - rect.top) * (cv.height / rect.height);
  var gx = Math.round((x - PAD) / CELL);
  var gy = Math.round((y - PAD) / CELL);
  if (inb(gx, gy)) play(gx, gy);
});
cv.addEventListener('touchend', function (e) {
  var t = e.changedTouches[0];
  var rect = cv.getBoundingClientRect();
  var x = (t.clientX - rect.left) * (cv.width / rect.width);
  var y = (t.clientY - rect.top) * (cv.height / rect.height);
  var gx = Math.round((x - PAD) / CELL);
  var gy = Math.round((y - PAD) / CELL);
  if (inb(gx, gy)) play(gx, gy);
}, { passive: true });

window.__restart = reset;
reset();
})();`

  return renderShell({
    id: 'gomoku',
    title: '五子棋',
    subtitle: '15×15 棋盘，人机对战先连五子者胜',
    accent: '#f59e0b',
    soft: '#fcd34d',
    hud,
    stage,
    css,
    script,
    hint: '点击棋盘交叉点落子，你执黑，电脑执白',
    tune: t,
    maxWidth: 560,
  })
}

/* ------------------------------------------------------------------ */
/* 四子棋                                                              */
/* ------------------------------------------------------------------ */

export function connect4(t: Tune): string {
  const hud = `<span class="chip">你 <b id="me">0</b></span>
      <span class="chip">电脑 <b id="cpu">0</b></span>`

  const stage = `    <div class="c4" id="board"></div>
    <p class="c4-tip" id="status">点击任意一列投放棋子，先连成四子者胜</p>`

  const css = `
    .c4{
      display:grid;grid-template-columns:repeat(7,1fr);gap:7px;width:min(420px,92vw);margin:0 auto;
      padding:10px;border-radius:16px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);
    }
    .c4 .slot{
      position:relative;aspect-ratio:1;border-radius:50%;padding:0;cursor:pointer;
      background:rgba(0,0,0,.42);border:1px solid rgba(255,255,255,.06);
      transition:background .16s;
    }
    .c4 .slot:hover{background:rgba(255,255,255,.1)}
    .c4 .slot.me{background:radial-gradient(circle at 35% 30%,#fca5a5,#ef4444);border-color:#fca5a5}
    .c4 .slot.ai{background:radial-gradient(circle at 35% 30%,#fde68a,#f59e0b);border-color:#fde68a}
    .c4 .slot.win{box-shadow:0 0 0 3px #34d399 inset}
    .c4 .slot:disabled{cursor:default}
    .c4-tip{text-align:center;font-size:12.5px;color:#8b93a7;margin:14px 0 0}
  `

  const script = `(function () {
var T = __g.tune();
var COLS = 7, ROWS = 6;
var boardEl = document.getElementById('board');
var elMe = document.getElementById('me');
var elCpu = document.getElementById('cpu');
var elStatus = document.getElementById('status');
var grid, over, busy, winCells;
var scoreMe = __g.get('connect4.me', 0);
var scoreCpu = __g.get('connect4.cpu', 0);
elMe.textContent = scoreMe;
elCpu.textContent = scoreCpu;

function reset() {
  grid = [];
  for (var y = 0; y < ROWS; y++) grid.push(new Array(COLS).fill(0));
  over = false; busy = false; winCells = [];
  elStatus.textContent = '点击任意一列投放棋子，先连成四子者胜';
  paint();
}
function paint() {
  boardEl.innerHTML = '';
  for (var y = 0; y < ROWS; y++) {
    for (var x = 0; x < COLS; x++) {
      var b = document.createElement('button');
      var v = grid[y][x];
      b.className = 'slot' + (v === 1 ? ' me' : v === 2 ? ' ai' : '');
      if (winCells.length && winCells.some(function (p) { return p.x === x && p.y === y; })) b.className += ' win';
      b.disabled = over || busy;
      b.setAttribute('data-x', x);
      b.setAttribute('type', 'button');
      boardEl.appendChild(b);
    }
  }
}
function dropRow(x) {
  for (var y = ROWS - 1; y >= 0; y--) if (!grid[y][x]) return y;
  return -1;
}
function place(x, who) {
  var y = dropRow(x);
  if (y < 0) return -1;
  grid[y][x] = who;
  return y;
}
function check(x, y, who) {
  var dirs = [[1,0],[0,1],[1,1],[1,-1]];
  for (var d = 0; d < 4; d++) {
    var dx = dirs[d][0], dy = dirs[d][1];
    var cells = [{ x: x, y: y }];
    for (var s = -1; s <= 1; s += 2) {
      var i = 1;
      while (true) {
        var nx = x + dx * i * s, ny = y + dy * i * s;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || grid[ny][nx] !== who) break;
        cells.push({ x: nx, y: ny });
        i++;
      }
    }
    if (cells.length >= 4) return cells;
  }
  return null;
}
function full() {
  for (var x = 0; x < COLS; x++) if (dropRow(x) >= 0) return false;
  return true;
}
function scoreWindow(cells) {
  var me = 0, ai = 0;
  cells.forEach(function (v) { if (v === 1) me++; else if (v === 2) ai++; });
  if (me && ai) return 0;
  if (me) return -Math.pow(me, 2);
  if (ai) return Math.pow(ai, 2);
  return 0;
}
function evaluate() {
  var total = 0;
  for (var y = 0; y < ROWS; y++) {
    for (var x = 0; x < COLS; x++) {
      if (x + 3 < COLS) total += scoreWindow([grid[y][x], grid[y][x+1], grid[y][x+2], grid[y][x+3]]);
      if (y + 3 < ROWS) total += scoreWindow([grid[y][x], grid[y+1][x], grid[y+2][x], grid[y+3][x]]);
      if (x + 3 < COLS && y + 3 < ROWS) total += scoreWindow([grid[y][x], grid[y+1][x+1], grid[y+2][x+2], grid[y+3][x+3]]);
      if (x + 3 < COLS && y - 3 >= 0) total += scoreWindow([grid[y][x], grid[y-1][x+1], grid[y-2][x+2], grid[y-3][x+3]]);
    }
  }
  return total;
}
function hasWin(who) {
  for (var y = 0; y < ROWS; y++) {
    for (var x = 0; x < COLS; x++) {
      if (grid[y][x] === who && check(x, y, who)) return true;
    }
  }
  return false;
}
function minimax(depth, alpha, beta, maximizing) {
  if (hasWin(2)) return 100000 + depth;
  if (hasWin(1)) return -100000 - depth;
  if (!depth || full()) return evaluate();
  var valid = [];
  for (var x = 0; x < COLS; x++) if (dropRow(x) >= 0) valid.push(x);
  valid.sort(function (a, b) { return Math.abs(3 - a) - Math.abs(3 - b); });
  if (maximizing) {
    var best = -Infinity;
    for (var i = 0; i < valid.length; i++) {
      var y = place(valid[i], 2);
      var s = minimax(depth - 1, alpha, beta, false);
      grid[y][valid[i]] = 0;
      if (s > best) best = s;
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best;
  }
  var worst = Infinity;
  for (var j = 0; j < valid.length; j++) {
    var yy = place(valid[j], 1);
    var s2 = minimax(depth - 1, alpha, beta, true);
    grid[yy][valid[j]] = 0;
    if (s2 < worst) worst = s2;
    beta = Math.min(beta, worst);
    if (alpha >= beta) break;
  }
  return worst;
}
function aiTurn() {
  if (over) return;
  var valid = [];
  for (var x = 0; x < COLS; x++) if (dropRow(x) >= 0) valid.push(x);
  if (!valid.length) return;
  var bestX = valid[0], bestScore = -Infinity;
  for (var i = 0; i < valid.length; i++) {
    var cx = valid[i];
    var y = place(cx, 2);
    var s = minimax(3, -Infinity, Infinity, false);
    grid[y][cx] = 0;
    if (s > bestScore) { bestScore = s; bestX = cx; }
  }
  var y2 = place(bestX, 2);
  var win = check(bestX, y2, 2);
  busy = false;
  winCells = win || [];
  paint();
  if (win) return finish(2, win);
  if (full()) return finish(0);
  elStatus.textContent = '轮到你了';
}
function finish(who, cells) {
  over = true;
  winCells = cells || [];
  paint();
  if (who === 1) {
    scoreMe++; elMe.textContent = scoreMe; __g.set('connect4.me', scoreMe);
    elStatus.textContent = '四子连线，你赢了！';
  } else if (who === 2) {
    scoreCpu++; elCpu.textContent = scoreCpu; __g.set('connect4.cpu', scoreCpu);
    elStatus.textContent = '电脑连成四子，再来一局？';
  } else {
    elStatus.textContent = '棋盘下满，平局';
  }
}
boardEl.addEventListener('click', function (e) {
  var b = e.target.closest('.slot');
  if (!b || over || busy) return;
  var x = Number(b.getAttribute('data-x'));
  var y = place(x, 1);
  if (y < 0) return;
  var win = check(x, y, 1);
  paint();
  if (win) return finish(1, win);
  if (full()) return finish(0);
  busy = true;
  paint();
  elStatus.textContent = '电脑思考中…';
  setTimeout(aiTurn, 220);
});

window.__restart = reset;
reset();
})();`

  return renderShell({
    id: 'connect4',
    title: '四子棋',
    subtitle: '轮流落子，横竖斜先连成四子者获胜',
    accent: '#ef4444',
    soft: '#fca5a5',
    hud,
    stage,
    css,
    script,
    hint: '点击列投放棋子，斜线也算连成四子',
    tune: t,
    maxWidth: 460,
  })
}
