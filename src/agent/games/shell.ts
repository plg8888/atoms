/**
 * 游戏引擎的公共外壳。
 *
 * 所有由引擎生成的游戏共享同一套视觉基线（暗色 + 强调色）、
 * 同一套 HUD / 重开按钮 / 移动端方向键，以及同一套本地存储约定：
 *   atoms.game.<id>.best  —— 历史最佳成绩
 *
 * 参数（速度、棋盘尺寸、AI 强度等）写在 <body data-tune='...'> 上，
 * 迭代时只需改这一个属性即可调难度，不需要重新生成整份代码。
 */

export type Tune = {
  speed?: number
  cols?: number
  rows?: number
  mines?: number
  ai?: string
  gap?: number
}

export function rgba(hex: string, alpha: number): string {
  const raw = hex.replace('#', '')
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw
  const n = parseInt(full, 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`
}

/** 公共运行时：读取参数、读写本地最佳成绩、随机数 */
export const PRELUDE = `var __g = (function () {
  function tune() {
    try { return JSON.parse(document.body.getAttribute('data-tune') || '{}') } catch (e) { return {} }
  }
  function get(k, d) {
    try {
      var v = localStorage.getItem('atoms.game.' + k)
      return v == null ? d : JSON.parse(v)
    } catch (e) { return d }
  }
  function set(k, v) {
    try { localStorage.setItem('atoms.game.' + k, JSON.stringify(v)) } catch (e) {}
  }
  function rnd(n) { return Math.floor(Math.random() * n) }
  return { tune: tune, get: get, set: set, rnd: rnd };
})();`

export type ShellInput = {
  id: string
  title: string
  subtitle: string
  accent: string
  soft: string
  hud: string
  stage: string
  css?: string
  script: string
  hint: string
  tune: Tune
  maxWidth?: number
}

export function renderShell(o: ShellInput): string {
  const base = `
    *,*::before,*::after{box-sizing:border-box}
    html,body{height:100%}
    body{
      margin:0;min-height:100%;padding:20px 14px 34px;display:flex;justify-content:center;
      font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
      background:radial-gradient(760px 460px at 50% -12%,${rgba(o.accent, 0.24)},transparent 64%),#0a0b10;
      color:#e9ebf3;-webkit-font-smoothing:antialiased;
    }
    .wrap{width:100%;max-width:${o.maxWidth ?? 520}px}
    .top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:14px;flex-wrap:wrap}
    h1{font-size:20px;margin:0 0 4px;letter-spacing:-.01em}
    .sub{margin:0;font-size:12.5px;color:#8b93a7}
    .hud{display:flex;gap:7px;flex-wrap:wrap}
    .chip{
      background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.08);border-radius:9px;
      padding:5px 9px;font-size:11.5px;color:#9aa3b8;display:inline-flex;gap:5px;align-items:center;
    }
    .chip b{color:#fff;font-size:13px;font-variant-numeric:tabular-nums}
    .board{
      position:relative;border-radius:16px;border:1px solid rgba(255,255,255,.08);
      background:rgba(255,255,255,.025);box-shadow:0 30px 70px -40px ${rgba(o.accent, 0.95)};overflow:hidden;
    }
    .board canvas{display:block;width:100%;height:auto;touch-action:none}
    .foot{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px;flex-wrap:wrap}
    .hint{font-size:12px;color:#737c93;line-height:1.7}
    button{
      font:inherit;cursor:pointer;border-radius:10px;border:1px solid rgba(255,255,255,.1);
      background:rgba(255,255,255,.05);color:#c8cfdd;padding:8px 13px;font-size:12.5px;
      transition:background .16s,transform .12s,filter .16s;
    }
    button:hover{background:rgba(255,255,255,.1);color:#fff}
    button:active{transform:scale(.97)}
    button.primary{
      background:linear-gradient(180deg,${o.soft},${o.accent});border-color:transparent;color:#fff;
      font-weight:600;box-shadow:0 10px 24px -14px ${rgba(o.accent, 1)};
    }
    button.primary:hover{filter:brightness(1.08)}
    .pad{display:grid;grid-template-columns:repeat(3,52px);grid-auto-rows:44px;gap:6px;justify-content:center;margin-top:14px}
    .pad button{width:100%;height:100%;padding:0;font-size:15px}
    .pad .gap{visibility:hidden}
    .kbd{
      font-size:10.5px;padding:1px 5px;border-radius:5px;background:rgba(255,255,255,.08);
      border:1px solid rgba(255,255,255,.1);color:#b9c1d3;
    }
    @media(max-width:520px){h1{font-size:18px}}
  `

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${o.title}</title>
<!-- atoms-engine: game:${o.id} -->
<style>
    :root{--accent:${o.accent};--accent-soft:${o.soft}}
${base}
${o.css ?? ''}
</style>
</head>
<body data-tune='${JSON.stringify(o.tune)}'>
  <div class="wrap">
    <div class="top">
      <div>
        <h1>${o.title}</h1>
        <p class="sub">${o.subtitle}</p>
      </div>
      <div class="hud">${o.hud}</div>
    </div>
${o.stage}
    <div class="foot">
      <span class="hint">${o.hint}</span>
      <button id="restart" class="primary">重新开始</button>
    </div>
  </div>
<script>${PRELUDE}</script>
<script>${o.script}</script>
<script>
document.getElementById('restart').onclick = function () {
  if (window.__restart) window.__restart();
};
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') return;
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
});
</script>
</body>
</html>`
}
