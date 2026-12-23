/**
 * 内置模板库。
 *
 * 作用：在没有配置 LLM API Key 的情况下，Agent 依然能完整跑通
 * “理解需求 → 规划 → 产出可运行应用”的全流程，保证 Demo 任何环境下
 * 都可演示。模板产出的 HTML 与 LLM 的产物在形态上完全一致：
 * 单文件、零依赖、localStorage 持久化。
 */

type Theme = { accent: string; accentSoft: string; title: string }

const baseCss = `
    *,*::before,*::after{box-sizing:border-box}
    html,body{height:100%}
    body{
      margin:0;
      font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
      background:radial-gradient(900px 500px at 15% -10%,rgba(124,92,255,.18),transparent 60%),#0a0b10;
      color:#e9ebf3;
      -webkit-font-smoothing:antialiased;
      min-height:100%;
      padding:40px 20px 72px;
    }
    .shell{max-width:720px;margin:0 auto}
    h1{font-size:26px;line-height:1.25;margin:0 0 6px;letter-spacing:-.02em}
    .muted{color:#8b93a7;font-size:13.5px;margin:0}
    .card{
      background:rgba(255,255,255,.035);
      border:1px solid rgba(255,255,255,.08);
      border-radius:18px;
      padding:20px;
      backdrop-filter:blur(12px);
    }
    input,select,button{font:inherit;color:inherit}
    input,select{
      width:100%;padding:11px 13px;border-radius:11px;
      border:1px solid rgba(255,255,255,.1);
      background:rgba(0,0,0,.32);color:#e9ebf3;
      outline:none;transition:border-color .18s,box-shadow .18s;
    }
    input::placeholder{color:#5c6478}
    input:focus,select:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(124,92,255,.16)}
    button{
      cursor:pointer;border:1px solid transparent;border-radius:11px;
      padding:11px 16px;font-weight:600;font-size:13.5px;
      background:linear-gradient(180deg,var(--accent-soft),var(--accent));
      color:#fff;transition:transform .16s,filter .16s,opacity .16s;
      box-shadow:0 8px 22px -10px rgba(124,92,255,.9);
    }
    button:hover{filter:brightness(1.08);transform:translateY(-1px)}
    button:active{transform:translateY(0)}
    button.ghost{
      background:rgba(255,255,255,.04);border-color:rgba(255,255,255,.09);
      color:#a9b1c4;box-shadow:none;font-weight:500;
    }
    button.ghost:hover{background:rgba(255,255,255,.08);color:#e9ebf3}
    .row{display:flex;gap:10px;align-items:center}
    .empty{text-align:center;padding:34px 0;font-size:13.5px;color:#68708a}
    @media(max-width:640px){body{padding:24px 14px 48px}h1{font-size:22px}}
`

export const themePurple: Theme = {
  accent: '#6d4df5',
  accentSoft: '#9d85ff',
  title: '任务管理',
}

function wrap(title: string, theme: Theme, body: string, script: string): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
    :root{--accent:${theme.accent};--accent-soft:${theme.accentSoft}}
${baseCss}
</style>
</head>
<body>
${body}
<script>
${script}
</script>
</body>
</html>`
}

/* ------------------------------------------------------------------ */
/* 模板 1：任务管理                                                     */
/* ------------------------------------------------------------------ */

export function todoApp(): string {
  const body = `  <div class="shell">
    <header style="margin-bottom:22px">
      <h1>今日任务</h1>
      <p class="muted" id="subtitle">把重要的事先做完</p>
    </header>

    <div class="card" style="margin-bottom:16px">
      <div class="row">
        <input id="input" placeholder="添加一个任务，回车确认…" maxlength="120" />
        <button id="add">添加</button>
      </div>
      <div class="row" style="margin-top:14px;justify-content:space-between">
        <div class="row" id="filters" style="gap:6px">
          <button class="ghost" data-f="all">全部</button>
          <button class="ghost" data-f="active">进行中</button>
          <button class="ghost" data-f="done">已完成</button>
        </div>
        <span class="muted" id="progress" style="font-size:12.5px"></span>
      </div>
    </div>

    <div class="card" style="padding:8px">
      <ul id="list" style="list-style:none;margin:0;padding:0"></ul>
      <div class="empty" id="empty">还没有任务，先加一个吧</div>
    </div>
  </div>`

  const script = `  var KEY = 'atoms.todo.v1';
  var state = { items: [], filter: 'all' };

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) state.items = JSON.parse(raw) || [];
    } catch (e) { state.items = []; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state.items)); } catch (e) {}
  }

  function render() {
    var list = document.getElementById('list');
    var empty = document.getElementById('empty');
    var filtered = state.items.filter(function (it) {
      if (state.filter === 'active') return !it.done;
      if (state.filter === 'done') return it.done;
      return true;
    });

    list.innerHTML = '';
    filtered.forEach(function (it) {
      var li = document.createElement('li');
      li.style.cssText = 'display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:12px;transition:background .16s';
      li.onmouseenter = function () { li.style.background = 'rgba(255,255,255,.04)'; };
      li.onmouseleave = function () { li.style.background = 'transparent'; };

      var box = document.createElement('button');
      box.className = 'ghost';
      box.style.cssText = 'width:22px;height:22px;padding:0;border-radius:7px;flex:0 0 auto;display:flex;align-items:center;justify-content:center;font-size:12px';
      box.textContent = it.done ? '✓' : '';
      box.title = it.done ? '标记为未完成' : '标记为已完成';
      if (it.done) { box.style.background = 'var(--accent)'; box.style.borderColor = 'var(--accent)'; box.style.color = '#fff'; }
      box.onclick = function () { it.done = !it.done; save(); render(); };

      var span = document.createElement('span');
      span.textContent = it.text;
      span.style.cssText = 'flex:1;font-size:14px;line-height:1.5;word-break:break-word;transition:color .16s';
      if (it.done) { span.style.color = '#5d6478'; span.style.textDecoration = 'line-through'; }
      span.ondblclick = function () {
        var next = prompt('修改任务内容', it.text);
        if (next && next.trim()) { it.text = next.trim(); save(); render(); }
      };

      var del = document.createElement('button');
      del.className = 'ghost';
      del.style.cssText = 'width:28px;height:28px;padding:0;border-radius:8px;flex:0 0 auto;font-size:14px;opacity:.55';
      del.textContent = '✕';
      del.title = '删除';
      del.onclick = function () {
        if (!confirm('删除这条任务？')) return;
        state.items = state.items.filter(function (x) { return x.id !== it.id; });
        save(); render();
      };

      li.appendChild(box); li.appendChild(span); li.appendChild(del);
      list.appendChild(li);
    });

    empty.style.display = filtered.length ? 'none' : 'block';
    empty.textContent = state.items.length ? '这个筛选下没有任务' : '还没有任务，先加一个吧';

    var done = state.items.filter(function (x) { return x.done; }).length;
    document.getElementById('progress').textContent =
      state.items.length ? '已完成 ' + done + ' / ' + state.items.length : '—';
    document.getElementById('subtitle').textContent =
      state.items.length === 0 ? '把重要的事先做完'
        : done === state.items.length ? '全部完成，收工 🎉'
        : '还有 ' + (state.items.length - done) + ' 项待办';
  }

  function add() {
    var input = document.getElementById('input');
    var text = input.value.trim();
    if (!text) { input.focus(); return; }
    state.items.unshift({ id: String(Date.now()) + Math.random().toString(36).slice(2, 6), text: text, done: false });
    input.value = '';
    save(); render();
  }

  document.getElementById('add').onclick = add;
  document.getElementById('input').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') add();
  });
  document.getElementById('filters').addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    state.filter = btn.dataset.f;
    Array.prototype.forEach.call(this.querySelectorAll('button'), function (b) {
      b.className = b === btn ? '' : 'ghost';
      b.style.padding = '8px 13px';
      b.style.fontSize = '12.5px';
    });
    render();
  });

  load(); render();`

  return wrap('任务管理', themePurple, body, script)
}

/* ------------------------------------------------------------------ */
/* 模板 2：记账看板                                                     */
/* ------------------------------------------------------------------ */

export function expenseApp(): string {
  const theme: Theme = { accent: '#0ea5a5', accentSoft: '#2dd4bf', title: '记账看板' }
  const body = `  <div class="shell">
    <header style="margin-bottom:22px">
      <h1>本月支出</h1>
      <p class="muted">记录每一笔，看清钱去哪了</p>
    </header>

    <div class="card" style="display:flex;gap:22px;align-items:center;flex-wrap:wrap;margin-bottom:16px">
      <div style="width:132px;height:132px;border-radius:50%;position:relative;flex:0 0 auto" id="donut">
        <div style="position:absolute;inset:22px;border-radius:50%;background:#0d0f16;display:flex;flex-direction:column;align-items:center;justify-content:center">
          <span style="font-size:11px;color:#7d859a">合计</span>
          <strong id="total" style="font-size:19px;letter-spacing:-.02em">￥0</strong>
        </div>
      </div>
      <div style="flex:1;min-width:180px" id="legend"></div>
    </div>

    <div class="card" style="margin-bottom:16px">
      <div class="row" style="flex-wrap:wrap">
        <input id="amount" type="number" min="0" step="0.01" placeholder="金额" style="flex:1 1 110px" />
        <select id="category" style="flex:1 1 110px">
          <option value="餐饮">餐饮</option>
          <option value="交通">交通</option>
          <option value="购物">购物</option>
          <option value="居住">居住</option>
          <option value="其他">其他</option>
        </select>
        <input id="note" placeholder="备注（可选）" style="flex:2 1 160px" />
        <button id="add">记一笔</button>
      </div>
    </div>

    <div class="card" style="padding:8px">
      <ul id="list" style="list-style:none;margin:0;padding:0"></ul>
      <div class="empty" id="empty">还没有记录</div>
    </div>
  </div>`

  const script = `  var KEY = 'atoms.expense.v1';
  var COLORS = { '餐饮': '#2dd4bf', '交通': '#60a5fa', '购物': '#a78bfa', '居住': '#f472b6', '其他': '#94a3b8' };
  var items = [];

  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) items = JSON.parse(raw) || []; } catch (e) { items = []; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {} }

  function render() {
    var total = items.reduce(function (s, it) { return s + Number(it.amount || 0); }, 0);
    document.getElementById('total').textContent = '￥' + total.toFixed(2);

    var byCat = {};
    items.forEach(function (it) {
      byCat[it.category] = (byCat[it.category] || 0) + Number(it.amount || 0);
    });

    var stops = [];
    var cursor = 0;
    Object.keys(byCat).forEach(function (k) {
      var pct = total ? (byCat[k] / total) * 100 : 0;
      stops.push(COLORS[k] + ' ' + cursor.toFixed(2) + '% ' + (cursor + pct).toFixed(2) + '%');
      cursor += pct;
    });
    var donut = document.getElementById('donut');
    donut.style.background = stops.length
      ? 'conic-gradient(' + stops.join(',') + ')'
      : 'rgba(255,255,255,.06)';

    var legend = document.getElementById('legend');
    legend.innerHTML = '';
    var keys = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; });
    if (!keys.length) {
      legend.innerHTML = '<p class="muted" style="font-size:12.5px">暂无分类数据</p>';
    }
    keys.forEach(function (k) {
      var row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:9px;padding:5px 0;font-size:13px';
      var dot = document.createElement('span');
      dot.style.cssText = 'width:9px;height:9px;border-radius:3px;flex:0 0 auto;background:' + COLORS[k];
      var name = document.createElement('span');
      name.textContent = k;
      name.style.flex = '1';
      var val = document.createElement('span');
      val.textContent = '￥' + byCat[k].toFixed(2) + '  ' + (total ? Math.round(byCat[k] / total * 100) : 0) + '%';
      val.style.color = '#8b93a7';
      row.appendChild(dot); row.appendChild(name); row.appendChild(val);
      legend.appendChild(row);
    });

    var list = document.getElementById('list');
    list.innerHTML = '';
    items.forEach(function (it) {
      var li = document.createElement('li');
      li.style.cssText = 'display:flex;align-items:center;gap:11px;padding:12px 14px;border-radius:12px';
      li.onmouseenter = function () { li.style.background = 'rgba(255,255,255,.04)'; };
      li.onmouseleave = function () { li.style.background = 'transparent'; };

      var tag = document.createElement('span');
      tag.textContent = it.category;
      tag.style.cssText = 'font-size:11px;padding:3px 8px;border-radius:999px;flex:0 0 auto;border:1px solid ' + COLORS[it.category] + '55;color:' + COLORS[it.category];
      var note = document.createElement('span');
      note.textContent = it.note || '未备注';
      note.style.cssText = 'flex:1;font-size:13.5px;color:#c7cddd;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
      var amt = document.createElement('strong');
      amt.textContent = '-￥' + Number(it.amount).toFixed(2);
      amt.style.cssText = 'font-size:13.5px;font-variant-numeric:tabular-nums';
      var del = document.createElement('button');
      del.className = 'ghost';
      del.textContent = '✕';
      del.style.cssText = 'width:26px;height:26px;padding:0;border-radius:8px;font-size:13px;opacity:.5';
      del.onclick = function () {
        if (!confirm('删除这笔记录？')) return;
        items = items.filter(function (x) { return x.id !== it.id; });
        save(); render();
      };

      li.appendChild(tag); li.appendChild(note); li.appendChild(amt); li.appendChild(del);
      list.appendChild(li);
    });
    document.getElementById('empty').style.display = items.length ? 'none' : 'block';
  }

  function add() {
    var amountEl = document.getElementById('amount');
    var amount = parseFloat(amountEl.value);
    if (!amount || amount <= 0) { amountEl.focus(); amountEl.style.borderColor = '#f43f5e'; return; }
    amountEl.style.borderColor = '';
    items.unshift({
      id: String(Date.now()) + Math.random().toString(36).slice(2, 6),
      amount: amount,
      category: document.getElementById('category').value,
      note: document.getElementById('note').value.trim()
    });
    amountEl.value = '';
    document.getElementById('note').value = '';
    save(); render();
  }

  document.getElementById('add').onclick = add;
  ['amount', 'note'].forEach(function (id) {
    document.getElementById(id).addEventListener('keydown', function (e) {
      if (e.key === 'Enter') add();
    });
  });

  load(); render();`

  return wrap('记账看板', theme, body, script)
}

/* ------------------------------------------------------------------ */
/* 模板 3：习惯打卡                                                     */
/* ------------------------------------------------------------------ */

export function habitApp(): string {
  const theme: Theme = { accent: '#d97706', accentSoft: '#fbbf24', title: '习惯打卡' }
  const body = `  <div class="shell">
    <header style="margin-bottom:22px">
      <h1>习惯打卡</h1>
      <p class="muted" id="subtitle">连续坚持，才会有复利</p>
    </header>

    <div class="card" style="margin-bottom:16px">
      <div class="row">
        <input id="input" placeholder="想养成什么习惯？例如：阅读 30 分钟" maxlength="60" />
        <button id="add">添加</button>
      </div>
    </div>

    <div id="habits" style="display:flex;flex-direction:column;gap:12px"></div>
    <div class="empty" id="empty">还没有习惯，先添加一个</div>
  </div>`

  const script = `  var KEY = 'atoms.habit.v1';
  var habits = [];
  var DAYS = ['一', '二', '三', '四', '五', '六', '日'];

  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) habits = JSON.parse(raw) || []; } catch (e) { habits = []; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(habits)); } catch (e) {} }

  function weekDates() {
    var now = new Date();
    var day = now.getDay() === 0 ? 6 : now.getDay() - 1;
    var monday = new Date(now);
    monday.setDate(now.getDate() - day);
    var out = [];
    for (var i = 0; i < 7; i++) {
      var d = new Date(monday);
      d.setDate(monday.getDate() + i);
      out.push(d.toISOString().slice(0, 10));
    }
    return out;
  }

  function render() {
    var box = document.getElementById('habits');
    var dates = weekDates();
    var today = new Date().toISOString().slice(0, 10);
    box.innerHTML = '';

    habits.forEach(function (h) {
      var card = document.createElement('div');
      card.className = 'card';
      card.style.padding = '16px 18px';

      var top = document.createElement('div');
      top.style.cssText = 'display:flex;align-items:center;gap:10px;margin-bottom:13px';

      var name = document.createElement('strong');
      name.textContent = h.name;
      name.style.cssText = 'flex:1;font-size:14.5px;font-weight:600;word-break:break-word';

      var streak = document.createElement('span');
      streak.style.cssText = 'font-size:11.5px;color:#fbbf24;flex:0 0 auto';
      var count = 0;
      for (var i = dates.length - 1; i >= 0; i--) {
        if (h.days && h.days[dates[i]]) count++;
        else if (dates[i] <= today) break;
      }
      streak.textContent = count ? '🔥 ' + count + ' 天' : '—';

      var del = document.createElement('button');
      del.className = 'ghost';
      del.textContent = '✕';
      del.style.cssText = 'width:26px;height:26px;padding:0;border-radius:8px;font-size:13px;opacity:.5;flex:0 0 auto';
      del.onclick = function () {
        if (!confirm('删除习惯「' + h.name + '」？')) return;
        habits = habits.filter(function (x) { return x.id !== h.id; });
        save(); render();
      };

      top.appendChild(name); top.appendChild(streak); top.appendChild(del);
      card.appendChild(top);

      var grid = document.createElement('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(7,1fr);gap:7px';

      dates.forEach(function (d, idx) {
        var done = !!(h.days && h.days[d]);
        var isFuture = d > today;
        var btn = document.createElement('button');
        btn.className = done ? '' : 'ghost';
        btn.style.cssText = 'padding:9px 0;border-radius:10px;font-size:11.5px;line-height:1.5;' +
          (done ? '' : '') + (isFuture ? 'opacity:.3;cursor:not-allowed;' : '');
        btn.innerHTML = '<div>' + DAYS[idx] + '</div><div style="font-size:14px;margin-top:2px">' + (done ? '✓' : '·') + '</div>';
        btn.disabled = isFuture;
        btn.onclick = function () {
          if (!h.days) h.days = {};
          if (h.days[d]) delete h.days[d]; else h.days[d] = true;
          save(); render();
        };
        grid.appendChild(btn);
      });

      card.appendChild(grid);
      box.appendChild(card);
    });

    document.getElementById('empty').style.display = habits.length ? 'none' : 'block';
    var total = habits.reduce(function (s, h) {
      return s + Object.keys(h.days || {}).length;
    }, 0);
    document.getElementById('subtitle').textContent =
      habits.length ? habits.length + ' 个习惯 · 累计打卡 ' + total + ' 次' : '连续坚持，才会有复利';
  }

  function add() {
    var el = document.getElementById('input');
    var name = el.value.trim();
    if (!name) { el.focus(); return; }
    habits.push({ id: String(Date.now()) + Math.random().toString(36).slice(2, 6), name: name, days: {} });
    el.value = '';
    save(); render();
  }

  document.getElementById('add').onclick = add;
  document.getElementById('input').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') add();
  });

  load(); render();`

  return wrap('习惯打卡', theme, body, script)
}

/* ------------------------------------------------------------------ */
/* 模板 4：落地页                                                       */
/* ------------------------------------------------------------------ */

export function landingApp(): string {
  const theme: Theme = { accent: '#4f46e5', accentSoft: '#818cf8', title: '产品落地页' }
  const body = `  <div class="shell" style="max-width:860px">
    <nav class="row" style="justify-content:space-between;margin-bottom:56px">
      <strong style="letter-spacing:-.02em;font-size:15px">◆ Nebula</strong>
      <div class="row" style="gap:18px">
        <a href="#features" class="muted" style="text-decoration:none;font-size:13px">功能</a>
        <a href="#pricing" class="muted" style="text-decoration:none;font-size:13px">定价</a>
        <button id="cta-top" style="padding:8px 14px;font-size:12.5px">免费试用</button>
      </div>
    </nav>

    <section style="text-align:center;padding:34px 0 60px">
      <span style="display:inline-block;font-size:11.5px;padding:5px 12px;border-radius:999px;border:1px solid rgba(129,140,248,.4);color:#a5b4fc;margin-bottom:20px">v2.0 现已发布</span>
      <h1 style="font-size:44px;line-height:1.15;letter-spacing:-.03em;margin-bottom:16px">
        让你的团队<br/>用 AI 交付真实产品
      </h1>
      <p class="muted" style="max-width:460px;margin:0 auto 30px;font-size:15px;line-height:1.7">
        从想法到上线，Nebula 把需求拆解、代码生成、预览验证串成一条流水线，你只需要描述目标。
      </p>
      <div class="row" style="justify-content:center">
        <button id="cta-main">开始构建 →</button>
        <button class="ghost" id="cta-demo">看演示</button>
      </div>
      <p class="muted" id="feedback" style="margin-top:18px;font-size:12.5px;min-height:18px"></p>
    </section>

    <section id="features" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin-bottom:56px">
      <div class="card"><h3 style="margin:0 0 8px;font-size:14.5px">⚡ 即时生成</h3><p class="muted" style="font-size:13px;line-height:1.65;margin:0">自然语言描述需求，几秒内产出可运行界面。</p></div>
      <div class="card"><h3 style="margin:0 0 8px;font-size:14.5px">🧩 模块化</h3><p class="muted" style="font-size:13px;line-height:1.65;margin:0">每个页面独立演进，互不干扰，随时回滚。</p></div>
      <div class="card"><h3 style="margin:0 0 8px;font-size:14.5px">🔒 数据自持</h3><p class="muted" style="font-size:13px;line-height:1.65;margin:0">所有产物单文件可导出，不被平台锁定。</p></div>
    </section>

    <section id="pricing" class="card" style="text-align:center;padding:34px 22px">
      <h2 style="margin:0 0 8px;font-size:20px">简单透明的定价</h2>
      <p class="muted" style="margin:0 0 20px;font-size:13px">个人免费，团队按席位付费</p>
      <div style="font-size:34px;letter-spacing:-.03em;margin-bottom:4px">￥0<span class="muted" style="font-size:14px"> / 月起</span></div>
      <p class="muted" style="font-size:12.5px;margin-bottom:22px">无需信用卡</p>
      <button id="cta-price">立即注册</button>
    </section>
  </div>`

  const script = `  var KEY = 'atoms.landing.clicks';
  var clicks = 0;
  try { clicks = Number(localStorage.getItem(KEY) || 0) || 0; } catch (e) {}

  function bump(label) {
    clicks++;
    try { localStorage.setItem(KEY, String(clicks)); } catch (e) {}
    var el = document.getElementById('feedback');
    el.textContent = '「' + label + '」已点击 ' + clicks + ' 次（已写入 localStorage，刷新后仍在）';
  }

  document.getElementById('cta-top').onclick = function () { bump('免费试用'); };
  document.getElementById('cta-main').onclick = function () { bump('开始构建'); };
  document.getElementById('cta-price').onclick = function () { bump('立即注册'); };
  document.getElementById('cta-demo').onclick = function () {
    var f = document.getElementById('features');
    f.scrollIntoView({ behavior: 'smooth', block: 'center' });
    bump('看演示');
  };

  if (clicks > 0) {
    document.getElementById('feedback').textContent = '历史点击次数：' + clicks + '（从 localStorage 恢复）';
  }`

  return wrap('Nebula — AI 产品交付平台', theme, body, script)
}

/* ------------------------------------------------------------------ */
/* 模板 5：汽车金融（车贷方案）                                          */
/* ------------------------------------------------------------------ */

export function autofinanceApp(): string {
  const theme: Theme = { accent: '#1f5eff', accentSoft: '#5b8cff', title: '汽车金融' }

  const body = `  <style>
    .af-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
    .af-grid label{display:block;font-size:11.5px;color:#8b93a7}
    .af-grid input,.af-grid select{margin-top:6px}
    .af-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:14px}
    .af-stat{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);border-radius:14px;padding:12px 13px}
    .af-stat span{display:block;font-size:10.5px;color:#8b93a7;margin-bottom:4px}
    .af-stat b{font-size:19px;letter-spacing:-.02em}
    .af-table{width:100%;border-collapse:collapse;font-size:12px;margin-top:10px}
    .af-table th,.af-table td{padding:8px 6px;text-align:right;border-bottom:1px solid rgba(255,255,255,.06);white-space:nowrap}
    .af-table th:first-child,.af-table td:first-child{text-align:left}
    .af-table th{color:#8b93a7;font-weight:500}
    .af-verdict{margin-top:12px;padding:12px 14px;border-radius:12px;font-size:12.5px;line-height:1.6;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.03)}
    .af-verdict b{color:#fff}
    #apps{list-style:none;margin:8px 0 0;padding:0}
    #apps li{display:flex;align-items:center;gap:10px;padding:11px 2px;border-bottom:1px solid rgba(255,255,255,.06);font-size:12.5px}
    #apps li:last-child{border-bottom:0}
    .af-tag{font-size:10.5px;padding:3px 8px;border-radius:999px;white-space:nowrap}
    @media(max-width:640px){
      .af-grid{grid-template-columns:1fr 1fr}
      .af-stats{grid-template-columns:1fr 1fr}
    }
  </style>

  <div class="shell" style="max-width:860px">
    <header style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:20px">
      <div>
        <p class="muted" style="letter-spacing:.2em;font-size:10.5px">AUTO FINANCE</p>
        <h1 style="font-size:29px">汽车金融 · 车贷方案</h1>
        <p class="muted" id="subtitle">输入车价与首付，实时算出月供、总利息，并给出预审建议</p>
      </div>
      <span style="font-size:12px;color:#9fb0d8;background:rgba(31,94,255,.14);border:1px solid rgba(91,140,255,.3);padding:6px 11px;border-radius:999px">
        参考年利率 <strong id="rateTag" style="color:#fff">4.35%</strong>
      </span>
    </header>

    <div class="card" style="margin-bottom:14px">
      <div class="af-grid">
        <label>车型<input id="model" maxlength="40" placeholder="例如：理想 L6" /></label>
        <label>车价（万元）<input id="price" type="number" min="1" step="0.01" /></label>
        <label>首付比例
          <select id="down">
            <option value="20">20%</option>
            <option value="30">30%</option>
            <option value="40">40%</option>
            <option value="50">50%</option>
          </select>
        </label>
        <label>贷款期限
          <select id="term">
            <option value="12">12 期</option>
            <option value="24">24 期</option>
            <option value="36">36 期</option>
            <option value="48">48 期</option>
            <option value="60">60 期</option>
          </select>
        </label>
        <label>年利率（%）<input id="rate" type="number" min="0" step="0.01" /></label>
        <label>月供预览<b id="monthlyMini" style="display:block;margin-top:11px;font-size:15px">—</b></label>
      </div>
      <div class="af-stats">
        <div class="af-stat"><span>首付金额</span><b id="s-down">—</b></div>
        <div class="af-stat"><span>贷款金额</span><b id="s-loan">—</b></div>
        <div class="af-stat"><span>月供（等额本息）</span><b id="s-monthly">—</b></div>
        <div class="af-stat"><span>总利息</span><b id="s-interest">—</b></div>
      </div>
    </div>

    <div class="card" style="margin-bottom:14px">
      <div class="row" style="justify-content:space-between">
        <h3 style="margin:0;font-size:14px">还款计划</h3>
        <span class="muted" id="planNote" style="font-size:11.5px"></span>
      </div>
      <div style="overflow:auto;max-height:300px">
        <table class="af-table">
          <thead>
            <tr><th>期数</th><th>月供</th><th>本金</th><th>利息</th><th>剩余本金</th></tr>
          </thead>
          <tbody id="planBody"></tbody>
        </table>
      </div>
    </div>

    <div class="card" style="margin-bottom:14px">
      <h3 style="margin:0 0 4px;font-size:14px">资质评估</h3>
      <p class="muted" style="font-size:11.5px">按负债收入比（DBR）给出初审建议，不构成最终授信结论。</p>
      <div class="af-grid" style="margin-top:12px">
        <label>月收入（元）<input id="income" type="number" min="0" step="500" /></label>
        <label>其他月供（元）<input id="debt" type="number" min="0" step="100" /></label>
        <label>申请人<input id="name" maxlength="20" placeholder="姓名" /></label>
        <label>手机号<input id="phone" maxlength="11" placeholder="11 位手机号" /></label>
        <label>首付来源
          <select id="source">
            <option>自有资金</option>
            <option>置换旧车</option>
            <option>家庭支持</option>
          </select>
        </label>
        <label>是否已有车贷
          <select id="hasLoan">
            <option value="0">没有</option>
            <option value="1">有一笔在还</option>
          </select>
        </label>
      </div>
      <div class="af-verdict" id="verdict">填写月收入后给出预审建议</div>
      <div class="row" style="margin-top:12px">
        <button id="submit">提交预审申请</button>
        <span class="muted" id="submitHint" style="font-size:11.5px"></span>
      </div>
    </div>

    <div class="card">
      <div class="row" style="justify-content:space-between">
        <h3 style="margin:0;font-size:14px">申请记录</h3>
        <button class="ghost" id="clear" style="padding:7px 12px;font-size:11.5px">清空</button>
      </div>
      <ul id="apps"></ul>
      <div class="empty" id="empty">还没有提交申请，填好上方信息后点「提交预审申请」</div>
    </div>
  </div>`

  const script = `  var KEY = 'atoms.autofinance.v1';
  var DEFAULTS = { params: { model: '理想 L6', price: 24.98, down: 30, term: 36, rate: 4.35, income: 18000, debt: 1500, source: '自有资金', hasLoan: 0 }, apps: [] };
  var state = JSON.parse(JSON.stringify(DEFAULTS));

  function $(id) { return document.getElementById(id); }
  function money(n) {
    if (!isFinite(n)) return '—';
    return '¥' + Math.round(n).toLocaleString('zh-CN');
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw) || {};
        state.params = Object.assign(state.params, parsed.params || {});
        state.apps = parsed.apps || [];
      }
    } catch (e) {}
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function readForm() {
    state.params.model = $('model').value.trim() || '未命名车型';
    state.params.price = Math.max(1, Number($('price').value) || 1);
    state.params.down = Number($('down').value) || 30;
    state.params.term = Number($('term').value) || 36;
    state.params.rate = Math.max(0, Number($('rate').value) || 0);
    state.params.income = Math.max(0, Number($('income').value) || 0);
    state.params.debt = Math.max(0, Number($('debt').value) || 0);
    state.params.source = $('source').value;
    state.params.hasLoan = Number($('hasLoan').value) || 0;
  }
  function fillForm() {
    $('model').value = state.params.model;
    $('price').value = state.params.price;
    $('down').value = String(state.params.down);
    $('term').value = String(state.params.term);
    $('rate').value = state.params.rate;
    $('income').value = state.params.income;
    $('debt').value = state.params.debt;
    $('source').value = state.params.source;
    $('hasLoan').value = String(state.params.hasLoan);
  }

  function calc() {
    var price = state.params.price * 10000;
    var down = state.params.down / 100;
    var term = state.params.term;
    var r = state.params.rate / 100 / 12;
    var principal = price * (1 - down);
    var monthly = r === 0 ? principal / term : principal * r * Math.pow(1 + r, term) / (Math.pow(1 + r, term) - 1);
    var total = monthly * term;
    return { price: price, downPay: price * down, principal: principal, monthly: monthly, total: total, interest: total - principal, term: term, r: r };
  }

  function renderPlan(c) {
    var rows = [];
    var balance = c.principal;
    for (var i = 1; i <= c.term; i++) {
      var interest = balance * c.r;
      var principalPart = c.monthly - interest;
      if (i === c.term) principalPart = balance;
      balance = Math.max(0, balance - principalPart);
      rows.push('<tr><td>' + i + '</td><td>' + money(c.monthly) + '</td><td>' + money(principalPart) + '</td><td>' + money(interest) + '</td><td>' + money(balance) + '</td></tr>');
    }
    $('planBody').innerHTML = rows.join('');
    $('planNote').textContent = '共 ' + c.term + ' 期，等额本息，合计 ' + money(c.total);
  }

  function dbr() {
    var c = calc();
    if (!state.params.income) return null;
    return (c.monthly + state.params.debt) / state.params.income;
  }

  function verdict() {
    var c = calc();
    var ratio = dbr();
    var el = $('verdict');
    if (ratio === null) {
      el.innerHTML = '填写月收入后给出预审建议';
      el.style.color = '#8b93a7';
      return '待评估';
    }
    var pct = (ratio * 100).toFixed(1) + '%';
    var head = '月供 ' + money(c.monthly) + ' + 其他月供 ' + money(state.params.debt) + '，负债收入比 <b>' + pct + '</b>。';
    if (ratio <= 0.5) {
      el.innerHTML = head + '<br/>资金结构健康，可进入初审。建议准备身份证、收入证明与首付款流水。';
      el.style.color = '#8ff0c4';
      el.style.borderColor = 'rgba(60,200,140,.35)';
      el.style.background = 'rgba(25,120,85,.16)';
      return '初审通过概率较高';
    }
    if (ratio <= 0.65) {
      el.innerHTML = head + '<br/>偏高。可把首付提高到 ' + (state.params.down + 10) + '%，或延长到 ' + Math.min(60, state.params.term + 12) + ' 期来压低月供。';
      el.style.color = '#ffd79a';
      el.style.borderColor = 'rgba(240,180,80,.32)';
      el.style.background = 'rgba(140,95,20,.16)';
      return '需补充材料';
    }
    el.innerHTML = head + '<br/>超出常见风控阈值。建议提高首付、增加共同申请人，或先结清一笔现有月供。';
    el.style.color = '#ffb0b0';
    el.style.borderColor = 'rgba(240,90,90,.32)';
    el.style.background = 'rgba(140,30,30,.16)';
    return '建议调整方案';
  }

  function render() {
    var c = calc();
    $('rateTag').textContent = state.params.rate.toFixed(2) + '%';
    $('s-down').textContent = money(c.downPay);
    $('s-loan').textContent = money(c.principal);
    $('s-monthly').textContent = money(c.monthly);
    $('s-interest').textContent = money(c.interest);
    $('monthlyMini').textContent = money(c.monthly) + ' / 月';
    $('subtitle').textContent = state.params.model + ' · 首付 ' + state.params.down + '% · ' + state.params.term + ' 期';
    renderPlan(c);
    verdict();
    renderApps();
  }

  function renderApps() {
    var list = $('apps');
    list.innerHTML = state.apps.map(function (a) {
      var color = a.status === '初审通过概率较高' ? '#8ff0c4' : (a.status === '需补充材料' ? '#ffd79a' : '#ffb0b0');
      return '<li>' +
        '<span style="flex:1;min-width:0">' +
          '<b style="font-weight:600">' + a.name + '</b>' +
          '<span class="muted" style="display:block;font-size:11px;margin-top:2px">' + a.model + ' · 月供 ' + money(a.monthly) + ' · ' + a.phone + '</span>' +
        '</span>' +
        '<span class="af-tag" style="color:' + color + ';background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08)">' + a.status + '</span>' +
        '<button class="ghost" data-del="' + a.id + '" style="padding:5px 10px;font-size:11px">删除</button>' +
      '</li>';
    }).join('');
    $('empty').style.display = state.apps.length ? 'none' : 'block';
  }

  function bind() {
    var ids = ['model', 'price', 'down', 'term', 'rate', 'income', 'debt', 'source', 'hasLoan'];
    ids.forEach(function (id) {
      $(id).addEventListener('input', function () {
        readForm();
        save();
        render();
      });
      $(id).addEventListener('change', function () {
        readForm();
        save();
        render();
      });
    });

    $('submit').addEventListener('click', function () {
      readForm();
      var name = $('name').value.trim();
      var phone = $('phone').value.trim();
      var hint = $('submitHint');
      if (!name) { hint.textContent = '请填写申请人姓名'; hint.style.color = '#ffb0b0'; return; }
      if (!/^1[3-9]\\d{9}$/.test(phone)) { hint.textContent = '手机号格式不对，需要 11 位'; hint.style.color = '#ffb0b0'; return; }
      var c = calc();
      var status = verdict();
      state.apps.unshift({ id: String(Date.now()), name: name, phone: phone, model: state.params.model, price: state.params.price, monthly: c.monthly, status: status, createdAt: Date.now() });
      state.apps = state.apps.slice(0, 12);
      save();
      renderApps();
      $('name').value = '';
      $('phone').value = '';
      hint.textContent = '已提交，预审结论：' + status;
      hint.style.color = '#8ff0c4';
    });

    $('clear').addEventListener('click', function () {
      if (!state.apps.length) return;
      state.apps = [];
      save();
      renderApps();
      $('submitHint').textContent = '申请记录已清空';
      $('submitHint').style.color = '#8b93a7';
    });

    $('apps').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-del]');
      if (!btn) return;
      var id = btn.getAttribute('data-del');
      state.apps = state.apps.filter(function (a) { return a.id !== id; });
      save();
      renderApps();
    });
  }

  load();
  fillForm();
  readForm();
  bind();
  render();`

  return wrap('汽车金融 · 车贷方案', theme, body, script)
}

/* ------------------------------------------------------------------ */

export type TemplateKind = 'autofinance' | 'todo' | 'expense' | 'habit' | 'landing'

const KEYWORDS: Array<{ kind: TemplateKind; words: string[] }> = [
  {
    kind: 'autofinance',
    words: ['汽车金融', '车贷', '购车', '买车', '贷款买车', '分期购车', '汽车贷款', '月供', '首付', '车价', '利率', '还款', '贷款'],
  },
  { kind: 'expense', words: ['记账', '账单', '支出', '消费', '财务', '预算', '花销', '收支'] },
  { kind: 'habit', words: ['习惯', '打卡', '坚持', '健身', '读书', '自律', '追踪'] },
  { kind: 'todo', words: ['任务', '待办', 'todo', '清单', '计划', '提醒'] },
  { kind: 'landing', words: ['落地页', '官网', '主页', 'landing', '宣传', '产品页', '介绍页'] },
]

export function matchTemplate(prompt: string): TemplateKind | null {
  const lower = prompt.toLowerCase()
  for (const rule of KEYWORDS) {
    if (rule.words.some((w) => lower.includes(w))) return rule.kind
  }
  return null
}

export function pickTemplate(prompt: string): TemplateKind {
  return matchTemplate(prompt) ?? 'todo'
}

/** 从已有 HTML 产物反推它属于哪一套模板，用于迭代时保留应用形态 */
export function detectKindFromHtml(html: string): TemplateKind | null {
  if (html.includes('atoms.autofinance')) return 'autofinance'
  if (html.includes('atoms.expense')) return 'expense'
  if (html.includes('atoms.habit')) return 'habit'
  if (html.includes('atoms.todo')) return 'todo'
  if (html.includes('atoms.landing')) return 'landing'
  return null
}

export function renderTemplate(kind: TemplateKind): string {
  switch (kind) {
    case 'autofinance':
      return autofinanceApp()
    case 'expense':
      return expenseApp()
    case 'habit':
      return habitApp()
    case 'landing':
      return landingApp()
    default:
      return todoApp()
  }
}
