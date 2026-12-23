import {
  detectAppFromHtml,
  domainById,
  DOMAINS,
  extractFields,
  matchDomain,
  type AppDomain,
  type AppField,
} from './domains'

export { detectAppFromHtml, domainById, matchDomain }
export { DOMAINS } from './domains'
export type { AppDomain, AppField }

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function buildConfig(domain: AppDomain, prompt: string) {
  const custom = extractFields(prompt)
  let fields = domain.fields
  let statusOptions = domain.statusOptions
  let stats = domain.stats

  if (custom.length) {
    const statusField: AppField = {
      key: 'status',
      label: '状态',
      type: 'select',
      options: ['待处理', '进行中', '已完成'],
      required: true,
    }
    fields = [...custom, statusField]
    statusOptions = ['待处理', '进行中', '已完成']
    stats = [
      { label: '记录总数', kind: 'count' },
      { label: '进行中', kind: 'status', value: '进行中' },
      { label: '已完成', kind: 'status', value: '已完成' },
    ]
  }

  return {
    id: domain.id,
    label: domain.label,
    entity: domain.entity,
    accent: domain.accent,
    soft: domain.soft,
    fields,
    statusKey: domain.statusKey,
    statusOptions,
    stats,
    view: domain.view,
    seed: domain.seed,
    scope: domain.statusKey,
  }
}

/**
 * 按领域配置生成一个完整的单文件业务应用：
 * 统计卡 + 搜索 / 状态筛选 + 列表 / 看板双视图 + 新建编辑表单 +
 * 删除确认 + CSV 导出 + localStorage 持久化。
 */
export function renderApp(domain: AppDomain, prompt: string): string {
  const cfg = buildConfig(domain, prompt)
  const configJson = JSON.stringify(cfg).replace(/</g, '\\u003c')
  const title = cfg.label
  const accent = cfg.accent
  const soft = cfg.soft

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title>
<!-- atoms-engine: app:${cfg.id} -->
<style>
    :root{--accent:${accent};--accent-soft:${soft}}
    *,*::before,*::after{box-sizing:border-box}
    html,body{min-height:100%}
    body{
      margin:0;padding:26px 16px 56px;
      font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
      background:radial-gradient(900px 460px at 12% -8%,rgba(255,255,255,.05),transparent 60%),#0a0b10;
      color:#e9ebf3;-webkit-font-smoothing:antialiased;
    }
    .shell{max-width:860px;margin:0 auto}
    .hd{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:18px}
    h1{font-size:23px;margin:0 0 5px;letter-spacing:-.02em}
    .sub{margin:0;font-size:12.5px;color:#8b93a7}
    .hd-actions{display:flex;gap:8px;flex-wrap:wrap}
    button{
      font:inherit;cursor:pointer;border-radius:10px;border:1px solid rgba(255,255,255,.1);
      background:rgba(255,255,255,.05);color:#c8cfdd;padding:9px 14px;font-size:12.5px;
      transition:background .16s,transform .12s,filter .16s;
    }
    button:hover{background:rgba(255,255,255,.1);color:#fff}
    button:active{transform:scale(.98)}
    button.primary{
      background:linear-gradient(180deg,var(--accent-soft),var(--accent));
      border-color:transparent;color:#fff;font-weight:600;
      box-shadow:0 10px 26px -16px var(--accent);
    }
    button.del{color:#f87171;border-color:rgba(248,113,113,.24);background:rgba(248,113,113,.07)}
    button.del:hover{background:rgba(248,113,113,.14)}
    .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:10px;margin-bottom:14px}
    .stat{
      padding:14px 16px;border-radius:14px;background:rgba(255,255,255,.035);
      border:1px solid rgba(255,255,255,.07);
    }
    .stat span{display:block;font-size:11.5px;color:#8b93a7;margin-bottom:7px}
    .stat strong{font-size:21px;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
    .stat em{font-style:normal;font-size:11.5px;color:#8b93a7;margin-left:3px}
    .toolbar{display:flex;gap:9px;flex-wrap:wrap;align-items:center;margin-bottom:14px}
    .toolbar input,.toolbar select{
      font:inherit;font-size:13px;color:#e9ebf3;background:rgba(0,0,0,.34);
      border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:9px 12px;outline:none;
      transition:border-color .16s,box-shadow .16s;
    }
    .toolbar input{flex:1 1 200px;min-width:150px}
    .toolbar input::placeholder{color:#5c6478}
    .toolbar input:focus,.toolbar select:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(109,77,245,.15)}
    .seg{display:flex;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:3px;gap:3px}
    .seg button{border:none;background:transparent;padding:6px 12px;border-radius:7px;color:#8b93a7}
    .seg button.on{background:rgba(255,255,255,.1);color:#fff}
    .list{display:flex;flex-direction:column;gap:8px}
    .row{
      display:flex;align-items:center;gap:12px;padding:13px 15px;border-radius:13px;
      background:rgba(255,255,255,.032);border:1px solid rgba(255,255,255,.07);
      transition:background .16s,border-color .16s;flex-wrap:wrap;
    }
    .row:hover{background:rgba(255,255,255,.055);border-color:rgba(255,255,255,.12)}
    .r-main{flex:1 1 220px;min-width:0}
    .r-title{font-size:14px;font-weight:600;margin-bottom:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .r-meta{display:flex;gap:12px;flex-wrap:wrap;font-size:11.5px;color:#8b93a7}
    .r-meta span{white-space:nowrap}
    .r-ops{display:flex;gap:6px;margin-left:auto}
    .r-ops button{padding:6px 10px;font-size:11.5px;border-radius:8px}
    .pill{
      display:inline-flex;align-items:center;padding:4px 10px;border-radius:999px;font-size:11px;
      background:rgba(255,255,255,.07);color:#cbd5e1;border:1px solid rgba(255,255,255,.08);white-space:nowrap;
    }
    .pill.s0{background:rgba(148,163,184,.14);color:#cbd5e1;border-color:rgba(148,163,184,.26)}
    .pill.s1{background:rgba(96,165,250,.14);color:#93c5fd;border-color:rgba(96,165,250,.3)}
    .pill.s2{background:rgba(251,191,36,.13);color:#fcd34d;border-color:rgba(251,191,36,.3)}
    .pill.s3{background:rgba(52,211,153,.13);color:#6ee7b7;border-color:rgba(52,211,153,.3)}
    .pill.s4{background:rgba(248,113,113,.13);color:#fca5a5;border-color:rgba(248,113,113,.3)}
    .board{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;align-items:start}
    .col{background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);border-radius:14px;padding:10px;min-height:90px}
    .col-hd{display:flex;align-items:center;justify-content:space-between;font-size:12px;color:#a5adc0;padding:2px 4px 9px}
    .col-hd b{font-size:11px;color:#6f7890;font-weight:600}
    .kcard{
      background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.07);border-radius:11px;
      padding:10px;margin-bottom:8px;
    }
    .kcard .kt{font-size:12.8px;font-weight:600;margin-bottom:5px;line-height:1.45;word-break:break-word}
    .kcard .km{font-size:11px;color:#8b93a7;line-height:1.6}
    .kcard .ko{display:flex;gap:5px;margin-top:8px}
    .kcard .ko button{padding:4px 8px;font-size:10.5px;border-radius:7px;flex:1}
    .empty{text-align:center;padding:46px 16px;border-radius:16px;border:1px dashed rgba(255,255,255,.12);color:#737c93;font-size:13px;line-height:1.8}
    .empty button{margin-top:12px}
    .hidden{display:none !important}
    .modal{position:fixed;inset:0;background:rgba(5,6,10,.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:18px;z-index:20}
    .dialog{
      width:min(520px,100%);max-height:86vh;overflow:auto;margin:0;padding:20px;
      background:#12141c;border:1px solid rgba(255,255,255,.1);border-radius:18px;
      box-shadow:0 40px 90px -40px rgba(0,0,0,.9);
    }
    .dialog h2{margin:0 0 16px;font-size:17px}
    .fields{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    .fld{display:flex;flex-direction:column;gap:6px;font-size:12px;color:#9aa3b8}
    .fld.wide{grid-column:1 / -1}
    .fld input,.fld select,.fld textarea{
      font:inherit;font-size:13px;color:#e9ebf3;background:rgba(0,0,0,.36);
      border:1px solid rgba(255,255,255,.1);border-radius:9px;padding:9px 11px;outline:none;width:100%;
      resize:vertical;
    }
    .fld input:focus,.fld select:focus,.fld textarea:focus{border-color:var(--accent)}
    .fld input[type=date]{color-scheme:dark}
    .dialog-foot{display:flex;justify-content:flex-end;gap:9px;margin-top:18px}
    @media(max-width:560px){
      body{padding:18px 12px 44px}
      h1{font-size:20px}
      .fields{grid-template-columns:1fr}
      .r-ops{width:100%;margin-left:0;justify-content:flex-end}
    }
</style>
</head>
<body data-domain="${cfg.id}">
<div class="shell">
  <header class="hd">
    <div>
      <h1>${escapeHtml(title)}</h1>
      <p class="sub" id="sub">数据自动保存在本机浏览器</p>
    </div>
    <div class="hd-actions">
      <button id="export">导出 CSV</button>
      <button id="create" class="primary">+ 新建${escapeHtml(cfg.entity)}</button>
    </div>
  </header>

  <section class="stats" id="stats"></section>

  <section class="toolbar">
    <input id="q" placeholder="搜索${escapeHtml(cfg.entity)}…" autocomplete="off" />
    <select id="filter"></select>
    <div class="seg" id="seg">
      <button data-view="list">列表</button>
      <button data-view="kanban">看板</button>
    </div>
  </section>

  <section class="list" id="list"></section>
  <section class="board hidden" id="board"></section>
  <div class="empty hidden" id="empty"></div>
</div>

<div class="modal hidden" id="modal">
  <form class="dialog" id="form">
    <h2 id="mtitle">新建</h2>
    <div class="fields" id="fields"></div>
    <div class="dialog-foot">
      <button type="button" id="cancel">取消</button>
      <button type="submit" class="primary" id="save">保存</button>
    </div>
  </form>
</div>

<script>var CFG = ${configJson};</script>
<script>
(function () {
  var KEY = 'atoms.app.' + CFG.id + '.v1';
  var items = [];
  var view = CFG.view || 'list';
  var filter = 'all';
  var query = '';
  var editing = null;

  var listEl = document.getElementById('list');
  var boardEl = document.getElementById('board');
  var emptyEl = document.getElementById('empty');
  var statsEl = document.getElementById('stats');
  var filterEl = document.getElementById('filter');
  var subEl = document.getElementById('sub');

  function makeId() {
    return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
  function today() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function fmt(n) {
    if (n == null || n === '') return '0';
    var v = Number(n);
    return isNaN(v) ? String(n) : v.toLocaleString('zh-CN');
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {}
  }
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) { items = parsed; return; }
      } catch (e) {}
    }
    items = (CFG.seed || []).map(function (row) {
      var copy = {};
      Object.keys(row).forEach(function (k) { copy[k] = row[k]; });
      copy.id = makeId();
      copy.createdAt = new Date().toISOString();
      return copy;
    });
    if (items.length) save();
  }
  function statusIndex(v) {
    var i = CFG.statusOptions.indexOf(v);
    return i < 0 ? 0 : Math.min(i, 4);
  }
  function doneValue() {
    return CFG.statusOptions[CFG.statusOptions.length - 1];
  }
  function statsValue(s) {
    if (s.kind === 'count') return items.length;
    if (s.kind === 'status') {
      return items.filter(function (it) { return it[CFG.statusKey] === s.value; }).length;
    }
    if (s.kind === 'sum') {
      return items.reduce(function (a, it) { return a + (Number(it[s.key]) || 0); }, 0);
    }
    if (s.kind === 'avg') {
      var arr = items.map(function (it) { return Number(it[s.key]) || 0; }).filter(function (n) { return n > 0; });
      if (!arr.length) return 0;
      return Math.round(arr.reduce(function (a, b) { return a + b; }, 0) / arr.length);
    }
    if (s.kind === 'overdue') {
      var d = today();
      return items.filter(function (it) {
        return it[s.key] && String(it[s.key]) < d && it[CFG.statusKey] !== doneValue();
      }).length;
    }
    return 0;
  }
  function renderStats() {
    statsEl.innerHTML = CFG.stats.map(function (s) {
      var v = statsValue(s);
      return '<div class="stat"><span>' + esc(s.label) + '</span><strong>' + fmt(v) +
        (s.suffix ? '<em>' + esc(s.suffix) + '</em>' : '') + '</strong></div>';
    }).join('');
  }
  function filtered() {
    var q = query.trim().toLowerCase();
    return items.filter(function (it) {
      if (filter !== 'all' && it[CFG.statusKey] !== filter) return false;
      if (!q) return true;
      return CFG.fields.some(function (f) {
        return String(it[f.key] == null ? '' : it[f.key]).toLowerCase().indexOf(q) >= 0;
      });
    });
  }
  function metaHtml(item) {
    return CFG.fields.slice(1, 4).map(function (f) {
      var v = item[f.key];
      if (v == null || v === '') return '';
      return '<span>' + esc(f.label) + ' · ' + esc(v) + '</span>';
    }).join('');
  }
  function rowHtml(item) {
    var f0 = CFG.fields[0];
    return '<article class="row">' +
      '<div class="r-main"><div class="r-title">' + esc(item[f0.key]) + '</div>' +
      '<div class="r-meta">' + metaHtml(item) + '</div></div>' +
      '<span class="pill s' + statusIndex(item[CFG.statusKey]) + '">' + esc(item[CFG.statusKey]) + '</span>' +
      '<div class="r-ops">' +
        '<button data-act="edit" data-id="' + item.id + '">编辑</button>' +
        '<button class="del" data-act="del" data-id="' + item.id + '">删除</button>' +
      '</div></article>';
  }
  function cardHtml(item) {
    var f0 = CFG.fields[0];
    var idx = CFG.statusOptions.indexOf(item[CFG.statusKey]);
    var next = idx >= 0 && idx < CFG.statusOptions.length - 1 ? CFG.statusOptions[idx + 1] : '';
    return '<div class="kcard">' +
      '<div class="kt">' + esc(item[f0.key]) + '</div>' +
      '<div class="km">' + metaHtml(item) + '</div>' +
      '<div class="ko">' +
        (next ? '<button data-act="next" data-id="' + item.id + '">推进到「' + esc(next) + '」</button>' : '') +
        '<button data-act="edit" data-id="' + item.id + '">编辑</button>' +
        '<button class="del" data-act="del" data-id="' + item.id + '">删除</button>' +
      '</div></div>';
  }
  function render() {
    var rows = filtered();
    renderStats();
    subEl.textContent = '共 ' + items.length + ' 条' + CFG.entity + ' · 数据自动保存在本机浏览器';
    var isBoard = view === 'kanban';
    listEl.classList.toggle('hidden', isBoard);
    boardEl.classList.toggle('hidden', !isBoard);

    if (isBoard) {
      boardEl.innerHTML = CFG.statusOptions.map(function (s) {
        var col = rows.filter(function (it) { return it[CFG.statusKey] === s; });
        return '<div class="col"><div class="col-hd"><span>' + esc(s) + '</span><b>' + col.length + '</b></div>' +
          (col.map(cardHtml).join('') || '<div style="font-size:11px;color:#5c6478;padding:6px 4px">暂无</div>') +
          '</div>';
      }).join('');
    } else {
      listEl.innerHTML = rows.map(rowHtml).join('');
    }

    var showEmpty = rows.length === 0;
    emptyEl.classList.toggle('hidden', !showEmpty);
    if (showEmpty) {
      emptyEl.innerHTML = items.length === 0
        ? '还没有' + esc(CFG.entity) + '，点击右上角「新建' + esc(CFG.entity) + '」开始录入'
        : '没有符合筛选条件的' + esc(CFG.entity) + '，试试换个关键词';
      if (items.length === 0 && (CFG.seed || []).length) {
        emptyEl.innerHTML += '<br><button id="seed">载入示例数据</button>';
        var seedBtn = document.getElementById('seed');
        if (seedBtn) seedBtn.onclick = function () {
          items = CFG.seed.map(function (row) {
            var copy = {};
            Object.keys(row).forEach(function (k) { copy[k] = row[k]; });
            copy.id = makeId();
            copy.createdAt = new Date().toISOString();
            return copy;
          });
          save(); render();
        };
      }
    }

    document.querySelectorAll('#seg button').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-view') === view);
    });
  }
  function findBy(id) {
    for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i];
    return null;
  }
  function openForm(id) {
    editing = id ? findBy(id) : null;
    document.getElementById('mtitle').textContent = editing ? '编辑' + CFG.entity : '新建' + CFG.entity;
    var wrapEl = document.getElementById('fields');
    wrapEl.innerHTML = '';
    CFG.fields.forEach(function (f) {
      var label = document.createElement('label');
      label.className = 'fld' + (f.type === 'textarea' || f.type === 'date' ? ' wide' : '');
      var span = document.createElement('span');
      span.textContent = f.label + (f.required ? ' *' : '');
      var input;
      if (f.type === 'select') {
        input = document.createElement('select');
        input.innerHTML = '<option value="">请选择</option>' + (f.options || []).map(function (o) {
          return '<option value="' + esc(o) + '">' + esc(o) + '</option>';
        }).join('');
      } else if (f.type === 'textarea') {
        input = document.createElement('textarea');
        input.rows = 3;
      } else {
        input = document.createElement('input');
        input.type = f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text';
        if (f.type === 'number') input.step = 'any';
      }
      input.name = f.key;
      var v = editing ? editing[f.key] : (f.key === CFG.statusKey ? CFG.statusOptions[0] : '');
      input.value = v == null ? '' : v;
      input.required = Boolean(f.required);
      label.appendChild(span);
      label.appendChild(input);
      wrapEl.appendChild(label);
    });
    document.getElementById('modal').classList.remove('hidden');
    var first = wrapEl.querySelector('input,select,textarea');
    if (first) setTimeout(function () { first.focus(); }, 60);
  }
  function closeForm() {
    document.getElementById('modal').classList.add('hidden');
    editing = null;
  }
  function remove(id) {
    var item = findBy(id);
    if (!item) return;
    var name = item[CFG.fields[0].key] || CFG.entity;
    if (!confirm('删除「' + name + '」？此操作不可撤销。')) return;
    items = items.filter(function (it) { return it.id !== id; });
    save(); render();
  }
  function advance(id) {
    var item = findBy(id);
    if (!item) return;
    var idx = CFG.statusOptions.indexOf(item[CFG.statusKey]);
    if (idx < 0 || idx >= CFG.statusOptions.length - 1) return;
    item[CFG.statusKey] = CFG.statusOptions[idx + 1];
    save(); render();
  }
  function exportCsv() {
    var head = CFG.fields.map(function (f) { return f.label; });
    var lines = [head.join(',')];
    items.forEach(function (it) {
      lines.push(CFG.fields.map(function (f) {
        var v = it[f.key] == null ? '' : String(it[f.key]);
        return '"' + v.replace(/"/g, '""') + '"';
      }).join(','));
    });
    var csv = String.fromCharCode(65279) + lines.join(String.fromCharCode(13) + String.fromCharCode(10));
    try {
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = CFG.label + '.csv';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 1200);
    } catch (e) {
      alert('当前环境不支持直接下载，已复制到剪贴板');
      try { navigator.clipboard.writeText(csv); } catch (err) {}
    }
  }

  document.getElementById('create').onclick = function () { openForm(null); };
  document.getElementById('cancel').onclick = closeForm;
  document.getElementById('export').onclick = exportCsv;
  document.getElementById('modal').addEventListener('click', function (e) {
    if (e.target.id === 'modal') closeForm();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeForm();
  });
  document.getElementById('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var data = {};
    CFG.fields.forEach(function (f) {
      var el = document.getElementById('form').elements[f.key];
      if (!el) return;
      if (f.type === 'number') data[f.key] = el.value === '' ? '' : Number(el.value);
      else data[f.key] = el.value;
    });
    if (editing) {
      Object.keys(data).forEach(function (k) { editing[k] = data[k]; });
    } else {
      data.id = makeId();
      data.createdAt = new Date().toISOString();
      items.unshift(data);
    }
    save(); closeForm(); render();
  });
  document.getElementById('q').addEventListener('input', function (e) {
    query = e.target.value;
    render();
  });
  filterEl.onchange = function (e) {
    filter = e.target.value;
    render();
  };
  document.getElementById('seg').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    view = b.getAttribute('data-view');
    render();
  });
  [listEl, boardEl].forEach(function (host) {
    host.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var act = b.getAttribute('data-act');
      var id = b.getAttribute('data-id');
      if (act === 'edit') openForm(id);
      else if (act === 'del') remove(id);
      else if (act === 'next') advance(id);
    });
  });

  filterEl.innerHTML = '<option value="all">全部状态</option>' + CFG.statusOptions.map(function (s) {
    return '<option value="' + esc(s) + '">' + esc(s) + '</option>';
  }).join('');

  load();
  render();
})();
</script>
</body>
</html>`
}

export const APP_DOMAIN_COUNT = DOMAINS.length
