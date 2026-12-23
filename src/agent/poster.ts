/**
 * 视觉海报生成引擎。
 *
 * 用于「XX 品牌 圣诞 / 新年 / 中秋 海报」「活动主视觉模板页」这类需求：
 * 无模型时也能产出可用的设计稿，而不是回落到通用记录应用。
 *
 * 能力：品牌 / 节日 / 日期 / 地点 / 标题解析、3 套配色皮肤、
 * 飘雪与光晕动效、倒计时、文字可编辑、导出 1080×1440 PNG。
 */

export type PosterSkin = 'gold' | 'snow' | 'neon'

export type PosterSpec = {
  brand: string
  brandEn: string
  festival: string
  eyebrow: string
  title: string
  sub: string
  date: string
  place: string
  items: Array<{ t: string; d: string }>
  skin: PosterSkin
  countdown: string | null
}

type Festival = {
  id: string
  words: string[]
  festival: string
  eyebrow: string
  title: string
  sub: string
  date: string
  month: number
  day: number
  items: Array<{ t: string; d: string }>
  skin: PosterSkin
}

const FESTIVALS: Festival[] = [
  {
    id: 'christmas',
    words: ['圣诞', 'christmas', 'xmas'],
    festival: '圣诞',
    eyebrow: 'MERRY CHRISTMAS',
    title: '圣诞\n奇遇夜',
    sub: '灯光、雪花与限定好礼，一起点亮冬夜',
    date: '12.24 — 12.25',
    month: 12,
    day: 25,
    items: [
      { t: '圣诞市集', d: '12.24 起 · 1F 中庭' },
      { t: '巡游快闪', d: '每日 15:00 / 19:00' },
      { t: '限定好礼', d: '会员消费满额赠' },
    ],
    skin: 'gold',
  },
  {
    id: 'newyear',
    words: ['新年', '元旦', '跨年', 'new year'],
    festival: '新年',
    eyebrow: 'HAPPY NEW YEAR',
    title: '新年\n第一束光',
    sub: '在倒计时里，和喜欢的人一起迎来新一年',
    date: '12.31 — 01.01',
    month: 1,
    day: 1,
    items: [
      { t: '跨年倒计时', d: '12.31 23:00 · 中心广场' },
      { t: '新年音乐会', d: '01.01 19:30 · 剧场' },
      { t: '开年好礼', d: '满额赠新年限定礼盒' },
    ],
    skin: 'neon',
  },
  {
    id: 'spring',
    words: ['春节', '新春', '过年', '除夕'],
    festival: '新春',
    eyebrow: 'HAPPY SPRING FESTIVAL',
    title: '新春\n游园会',
    sub: '灯火、市集与年味，把热闹一次逛够',
    date: '初一 — 初七',
    month: 2,
    day: 17,
    items: [
      { t: '新春市集', d: '全假期 · 1F 中庭' },
      { t: '舞狮巡游', d: '每日 11:00 / 16:00' },
      { t: '开年红包', d: '会员到店即领' },
    ],
    skin: 'gold',
  },
  {
    id: 'midautumn',
    words: ['中秋', '月亮', '月饼'],
    festival: '中秋',
    eyebrow: 'MID-AUTUMN FESTIVAL',
    title: '月满\n此时',
    sub: '赏一轮月，赴一场关于团圆的约会',
    date: '中秋当日',
    month: 9,
    day: 25,
    items: [
      { t: '月光音乐会', d: '19:30 · 屋顶花园' },
      { t: '手作月饼', d: '每日两场 · 需预约' },
      { t: '团圆礼盒', d: '会员专享 8 折' },
    ],
    skin: 'gold',
  },
  {
    id: 'national',
    words: ['国庆', '十一'],
    festival: '国庆',
    eyebrow: 'NATIONAL DAY',
    title: '城市\n热爱季',
    sub: '七天假期，把城市过成一场长假',
    date: '10.01 — 10.07',
    month: 10,
    day: 1,
    items: [
      { t: '城市市集', d: '10.01 起 · 户外广场' },
      { t: '街头演出', d: '每日 3 场' },
      { t: '假期限定', d: '满 999 减 100' },
    ],
    skin: 'neon',
  },
  {
    id: 'valentine',
    words: ['情人节', '520', '恋爱'],
    festival: '情人节',
    eyebrow: 'HAPPY VALENTINE',
    title: '心动\n限定夜',
    sub: '把这一天，留给值得的人',
    date: '02.14',
    month: 2,
    day: 14,
    items: [
      { t: '双人晚餐', d: '18:00 · 空中餐厅' },
      { t: '情歌现场', d: '20:00 · 中庭舞台' },
      { t: '限定花束', d: '消费满额赠' },
    ],
    skin: 'neon',
  },
  {
    id: 'halloween',
    words: ['万圣', 'halloween'],
    festival: '万圣',
    eyebrow: 'HALLOWEEN NIGHT',
    title: '暗夜\n奇想',
    sub: '化好妆再来，今晚不设边界',
    date: '10.31',
    month: 10,
    day: 31,
    items: [
      { t: '变装巡游', d: '19:00 · 全场' },
      { t: '暗夜市集', d: '17:00 起' },
      { t: '最佳造型奖', d: '现场投票' },
    ],
    skin: 'neon',
  },
  {
    id: 'anniversary',
    words: ['周年', '店庆', '开业', '焕新'],
    festival: '周年庆',
    eyebrow: 'ANNIVERSARY',
    title: '一起\n走过四季',
    sub: '感谢每一次到来，限定礼遇只为你',
    date: '本周末',
    month: 0,
    day: 0,
    items: [
      { t: '会员日', d: '全场 3 倍积分' },
      { t: '限定周边', d: '满额即赠' },
      { t: '品牌联展', d: '1F 快闪空间' },
    ],
    skin: 'gold',
  },
  {
    id: 'brand',
    words: [],
    festival: '品牌',
    eyebrow: 'VISUAL CAMPAIGN',
    title: '城市\n新一章',
    sub: '把想说的话，做成一张会被记住的海报',
    date: '本周',
    month: 0,
    day: 0,
    items: [
      { t: '主题活动', d: '本周末 · 1F 中庭' },
      { t: '限时体验', d: '每日 10:00 — 22:00' },
      { t: '会员礼遇', d: '到店即享' },
    ],
    skin: 'gold',
  },
]

const KNOWN_BRANDS = [
  '大悦城', '万象城', '万象汇', '太古里', '太古汇', '龙湖天街', '万达广场', '银泰',
  '恒隆广场', '印象城', '来福士', 'k11', '荟聚', '山姆', '宜家', '星巴克', '喜茶',
  '瑞幸', '耐克', '阿迪达斯', '华为', '小米', '苹果', '泡泡玛特', '名创优品',
]

const BRAND_EN: Record<string, string> = {
  大悦城: 'JOY CITY',
  万象城: 'MIXC',
  太古里: 'TAIKOO LI',
  万达广场: 'WANDA PLAZA',
  龙湖天街: 'PARADISE WALK',
  银泰: 'INTIME',
  恒隆广场: 'PLAZA 66',
  印象城: 'IN CITY',
  来福士: 'RAFFLES CITY',
}

const POSTER_HINT = /海报|主视觉|kv|banner|贺卡|邀请函|宣传图|poster|视觉模板/i
const FESTIVAL_HINT = /圣诞|新年|元旦|跨年|春节|新春|中秋|国庆|万圣|情人节|周年庆|店庆|开业/i

function pickFestival(prompt: string): Festival {
  const lower = prompt.toLowerCase()
  const hit = FESTIVALS.find((f) => f.words.some((w) => lower.includes(w)))
  return hit ?? FESTIVALS[FESTIVALS.length - 1]
}

function pickBrand(prompt: string, festival: Festival): string {
  const lower = prompt.toLowerCase()
  const known = KNOWN_BRANDS.find((b) => lower.includes(b.toLowerCase()))
  if (known) return known
  const m = prompt.match(
    /(?:为|给|帮|替|品牌\s*[:：]?)\s*([\u4e00-\u9fa5A-Za-z0-9·]{2,12}?)(?:做|设计|生成|的|出|圣诞|新年|春节|中秋|国庆|万圣|情人节|周年|海报)/,
  )
  if (m?.[1]) return m[1]
  return festival.id === 'christmas' ? '城市中心' : '品牌主理'
}

function pickSkin(prompt: string, fallback: PosterSkin): PosterSkin {
  if (/蓝|冰|雪|冷色|银色/.test(prompt)) return 'snow'
  if (/紫|粉|霓虹|赛博|潮流|玫红/.test(prompt)) return 'neon'
  if (/金|暖|红|绿|墨绿|复古/.test(prompt)) return 'gold'
  return fallback
}

function pickTitle(prompt: string, festival: Festival): string {
  const m = prompt.match(
    /(?:主标题|标题|主题|slogan|文案)\s*(?:改成|改为|是|为|[:：])?\s*[「“"'《]?([^，。,.！!？?」”"'》\n]{2,18})/i,
  )
  if (m?.[1]) {
    const t = m[1].trim()
    if (t.length >= 2) return t.length > 10 ? `${t.slice(0, 5)}\n${t.slice(5, 10)}` : t
  }
  return festival.title
}

function pickDate(prompt: string, festival: Festival): string {
  const range = prompt.match(/(\d{1,2})\s*[.月]\s*(\d{1,2})\s*日?\s*[-—~到至]\s*(\d{1,2})\s*[.月]\s*(\d{1,2})/)
  if (range) {
    return `${Number(range[1])}.${range[2]} — ${Number(range[3])}.${range[4]}`
  }
  const single = prompt.match(/(\d{1,2})\s*[.月]\s*(\d{1,2})\s*日?/)
  if (single) {
    const m = Number(single[1])
    const d = Number(single[2])
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) return `${m}.${d}`
  }
  return festival.date
}

function pickPlace(prompt: string): string {
  const m = prompt.match(/(?:地点|地址|场地|位置)\s*[:：]?\s*([^\s，。,.;；]{2,20})/)
  return m?.[1] ?? '1F 中庭'
}

function countdownIso(festival: Festival): string | null {
  if (!festival.month || !festival.day) return null
  const now = new Date()
  let year = now.getFullYear()
  let d = new Date(year, festival.month - 1, festival.day, 20, 0, 0)
  if (d.getTime() < now.getTime()) {
    d = new Date(year + 1, festival.month - 1, festival.day, 20, 0, 0)
  }
  return d.toISOString()
}

export function matchPoster(prompt: string): PosterSpec | null {
  const isPoster = POSTER_HINT.test(prompt)
  const isFestivalPage = FESTIVAL_HINT.test(prompt) && /模板|页面|设计|做主视觉|做一张|生成/.test(prompt)
  if (!isPoster && !isFestivalPage) return null

  const festival = pickFestival(prompt)
  return {
    brand: pickBrand(prompt, festival),
    brandEn: BRAND_EN[pickBrand(prompt, festival)] ?? 'VISUAL CAMPAIGN',
    festival: festival.festival,
    eyebrow: festival.eyebrow,
    title: pickTitle(prompt, festival),
    sub: festival.sub,
    date: pickDate(prompt, festival),
    place: pickPlace(prompt),
    items: festival.items,
    skin: pickSkin(prompt, festival.skin),
    countdown: countdownIso(festival),
  }
}

export function detectPosterFromHtml(html: string): boolean {
  return /atoms-engine:\s*poster/.test(html)
}

/** 迭代时改标题 / 换配色，不动整体结构 */
export function tunePoster(html: string, prompt: string): string {
  if (!detectPosterFromHtml(html)) return html
  let out = html

  const skin = pickSkin(prompt, 'gold')
  if (/蓝|冰|雪|冷色|银色|紫|粉|霓虹|金|暖|红|绿/.test(prompt)) {
    out = out.replace(/data-skin="(gold|snow|neon)"/, `data-skin="${skin}"`)
  }

  const title = prompt.match(
    /(?:主标题|标题|主题)\s*(?:改成|改为|是|为|[:：])?\s*[「“"'《]?([^，。,.！!？?」”"'》\n]{2,18})/i,
  )
  if (title?.[1]) {
    const t = escapeHtml(title[1].trim())
    out = out.replace(/(<h1 class="title"[^>]*>)[\s\S]*?(<\/h1>)/, `$1${t}$2`)
    out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${t.replace(/\n/g, ' · ')}</title>`)
  }
  return out
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function titleHtml(t: string): string {
  return escapeHtml(t).replace(/\n/g, '<br>')
}

export function renderPoster(spec: PosterSpec): string {
  const title = titleHtml(spec.title)
  const titlePlain = spec.title.replace(/\n/g, ' ')

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(spec.brand)} · ${escapeHtml(spec.festival)}海报</title>
<!-- atoms-engine: poster -->
<style>
    :root{--ease:cubic-bezier(.22,.61,.36,1)}
    *,*::before,*::after{box-sizing:border-box}
    html,body{min-height:100%}
    body{
      margin:0;padding:26px 16px 48px;
      font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
      background:
        radial-gradient(900px 520px at 78% -12%,rgba(231,200,115,.14),transparent 62%),
        radial-gradient(700px 460px at 6% 100%,rgba(168,85,247,.12),transparent 60%),
        #08090d;
      color:#f3efe4;-webkit-font-smoothing:antialiased;
    }
    .stage{
      display:flex;gap:22px;align-items:flex-start;justify-content:center;flex-wrap:wrap;
      max-width:1040px;margin:0 auto;
    }
    .poster{
      --accent:#e7c873;--accent-2:#b08a3e;--ink:#f7f2e5;--muted:rgba(247,242,229,.62);
      --line:rgba(231,200,115,.32);--bg1:#0d1a14;--bg2:#050a08;
      position:relative;width:min(560px,92vw);aspect-ratio:3/4;border-radius:20px;overflow:hidden;
      background:linear-gradient(150deg,var(--bg1),var(--bg2) 72%);
      box-shadow:0 40px 90px -46px rgba(0,0,0,.9),0 0 0 1px rgba(255,255,255,.04);
      isolation:isolate;
    }
    .poster[data-skin="gold"]{
      --accent:#e7c873;--accent-2:#b08a3e;--ink:#f7f2e5;--muted:rgba(247,242,229,.62);
      --line:rgba(231,200,115,.34);--bg1:#0e1b15;--bg2:#050a08;
    }
    .poster[data-skin="snow"]{
      --accent:#bfe3ff;--accent-2:#5ea9d6;--ink:#f2f8ff;--muted:rgba(226,240,255,.64);
      --line:rgba(191,227,255,.32);--bg1:#0a1a2e;--bg2:#03070f;
    }
    .poster[data-skin="neon"]{
      --accent:#ff9ad5;--accent-2:#a855f7;--ink:#fdf2fb;--muted:rgba(253,242,251,.62);
      --line:rgba(255,154,213,.32);--bg1:#1b0b26;--bg2:#07040d;
    }
    .glow{position:absolute;border-radius:50%;filter:blur(46px);opacity:.55;z-index:0;pointer-events:none}
    .g1{width:62%;height:52%;left:-14%;top:-16%;background:radial-gradient(circle,var(--accent),transparent 68%);opacity:.34}
    .g2{width:56%;height:46%;right:-16%;bottom:-14%;background:radial-gradient(circle,var(--accent-2),transparent 70%);opacity:.4}
    .grain{
      position:absolute;inset:0;z-index:1;pointer-events:none;opacity:.5;
      background-image:radial-gradient(rgba(255,255,255,.05) 1px,transparent 1px);
      background-size:3px 3px;
    }
    .snow{position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden}
    .snow i{
      position:absolute;top:-6%;border-radius:50%;background:rgba(255,255,255,.85);
      animation:fall linear infinite;
    }
    @keyframes fall{
      0%{transform:translate3d(0,-10%,0);opacity:0}
      12%{opacity:.9}
      100%{transform:translate3d(22px,118%,0);opacity:0}
    }
    .frame{
      position:absolute;inset:13px;z-index:3;border:1px solid var(--line);border-radius:13px;
      padding:24px 26px 20px;display:flex;flex-direction:column;justify-content:space-between;
    }
    .frame::before,.frame::after{
      content:"";position:absolute;width:16px;height:16px;border:1px solid var(--accent);opacity:.8;
    }
    .frame::before{left:-1px;top:-1px;border-right:0;border-bottom:0;border-top-left-radius:13px}
    .frame::after{right:-1px;bottom:-1px;border-left:0;border-top:0;border-bottom-right-radius:13px}
    .head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
    .brand{
      font-family:"Songti SC","Noto Serif SC",Georgia,serif;font-size:17px;letter-spacing:.2em;
      color:var(--ink);outline:none;padding:2px 4px;border-radius:6px;
    }
    .brand-en{font-size:9.5px;letter-spacing:.32em;color:var(--muted);padding-top:6px}
    .body{padding:8px 0 0}
    .eyebrow{
      margin:0 0 14px;font-size:10px;letter-spacing:.38em;color:var(--accent);
      display:flex;align-items:center;gap:10px;
    }
    .eyebrow::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,var(--line),transparent)}
    .title{
      margin:0 0 14px;font-family:"Songti SC","Noto Serif SC",Georgia,serif;
      font-size:clamp(42px,7.4vw,64px);line-height:1.04;letter-spacing:.04em;font-weight:600;
      background:linear-gradient(120deg,var(--ink) 12%,var(--accent) 88%);
      -webkit-background-clip:text;background-clip:text;color:transparent;
      outline:none;padding:2px 0;text-wrap:balance;
    }
    .sub{margin:0 0 18px;font-size:12.5px;line-height:1.85;color:var(--muted);max-width:88%;outline:none}
    .meta{display:flex;align-items:center;gap:12px;font-size:11.5px;letter-spacing:.1em;color:var(--ink);flex-wrap:wrap}
    .meta i{display:block;width:1px;height:12px;background:var(--line)}
    .meta span{outline:none}
    .lineup{
      list-style:none;margin:22px 0 0;padding:14px 0 0;border-top:1px solid var(--line);
      display:flex;flex-direction:column;gap:11px;
    }
    .lineup li{display:flex;align-items:baseline;justify-content:space-between;gap:12px;font-size:12px}
    .lineup b{font-weight:600;color:var(--ink);letter-spacing:.06em}
    .lineup em{font-style:normal;font-size:10.5px;color:var(--muted);letter-spacing:.04em}
    .foot{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;padding-top:16px}
    .cd{display:flex;gap:7px;align-items:flex-end}
    .cd .unit{display:flex;flex-direction:column;align-items:center;gap:3px}
    .cd b{
      font-size:17px;font-variant-numeric:tabular-nums;color:var(--ink);letter-spacing:.02em;
      min-width:30px;text-align:center;
    }
    .cd span{font-size:8.5px;letter-spacing:.16em;color:var(--muted)}
    .cd .sep{font-size:12px;color:var(--muted);padding-bottom:12px}
    .qr{display:flex;flex-direction:column;align-items:center;gap:6px}
    .qr-grid{
      width:46px;height:46px;display:grid;grid-template-columns:repeat(7,1fr);grid-template-rows:repeat(7,1fr);
      gap:1.5px;padding:4px;border-radius:6px;background:var(--accent);
    }
    .qr-grid i{background:rgba(0,0,0,.78);border-radius:.5px}
    .qr-grid i.off{background:transparent}
    .qr small{font-size:8px;letter-spacing:.12em;color:var(--muted)}

    .panel{width:min(340px,92vw);padding-top:8px}
    .panel h1{font-size:19px;margin:0 0 5px;letter-spacing:-.01em;font-weight:600}
    .panel p{margin:0 0 16px;font-size:12.5px;line-height:1.8;color:#8b93a7}
    .skins{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:18px}
    .skin{
      padding:0;border:1px solid rgba(255,255,255,.1);border-radius:11px;background:transparent;
      cursor:pointer;overflow:hidden;font:inherit;color:#c8cfdd;transition:border-color .16s,transform .12s;
    }
    .skin:hover{transform:translateY(-1px)}
    .skin.on{border-color:var(--accent,#e7c873);box-shadow:0 0 0 2px rgba(231,200,115,.18)}
    .skin .sw{height:54px;display:block}
    .skin span{display:block;padding:7px 6px;font-size:10.5px;letter-spacing:.04em}
    .skin.s-gold .sw{background:linear-gradient(150deg,#0e1b15,#b08a3e 140%)}
    .skin.s-snow .sw{background:linear-gradient(150deg,#0a1a2e,#5ea9d6 140%)}
    .skin.s-neon .sw{background:linear-gradient(150deg,#1b0b26,#a855f7 140%)}
    .actions{display:flex;flex-direction:column;gap:8px;margin-bottom:16px}
    .actions button{
      font:inherit;font-size:12.5px;padding:10px 14px;border-radius:10px;cursor:pointer;
      border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);color:#d5dbe8;
      transition:background .16s,transform .12s;
    }
    .actions button:hover{background:rgba(255,255,255,.1);color:#fff}
    .actions button.primary{
      background:linear-gradient(135deg,#e7c873,#b08a3e);color:#1b1405;border-color:transparent;
      font-weight:600;box-shadow:0 16px 34px -20px rgba(231,200,115,.9);
    }
    .hint{
      font-size:11px;line-height:1.9;color:#6f7890;border-left:2px solid rgba(255,255,255,.12);
      padding-left:10px;
    }
    .hint b{color:#a8b0c2;font-weight:500}
    @media(max-width:760px){
      .poster{width:100%;max-width:520px}
      .panel{width:100%;max-width:520px}
      .skins{grid-template-columns:repeat(3,1fr)}
    }
    @media print{
      body{background:#fff;padding:0}
      .panel,.snow .grain{display:none}
      .poster{box-shadow:none;border-radius:0;width:100%;max-width:none;height:100vh;aspect-ratio:auto}
    }
</style>
</head>
<body>
<div class="stage">
  <div class="poster" id="poster" data-skin="${spec.skin}">
    <div class="glow g1"></div>
    <div class="glow g2"></div>
    <div class="grain"></div>
    <div class="snow" id="snow"></div>
    <div class="frame">
      <div class="head">
        <span class="brand" contenteditable="true" spellcheck="false">${escapeHtml(spec.brand)}</span>
        <span class="brand-en">${escapeHtml(spec.brandEn)}</span>
      </div>
      <div class="body">
        <p class="eyebrow" contenteditable="true" spellcheck="false">${escapeHtml(spec.eyebrow)}</p>
        <h1 class="title" contenteditable="true" spellcheck="false">${title}</h1>
        <p class="sub" contenteditable="true" spellcheck="false">${escapeHtml(spec.sub)}</p>
        <div class="meta">
          <span contenteditable="true" spellcheck="false">${escapeHtml(spec.date)}</span>
          <i></i>
          <span contenteditable="true" spellcheck="false">${escapeHtml(spec.place)}</span>
        </div>
        <ul class="lineup">
          ${spec.items
            .map(
              (it) => `<li><b>${escapeHtml(it.t)}</b><em>${escapeHtml(it.d)}</em></li>`,
            )
            .join('\n          ')}
        </ul>
      </div>
      <div class="foot">
        <div class="cd" id="cd">
          <div class="unit"><b>--</b><span>天</span></div>
          <div class="unit"><b>--</b><span>时</span></div>
          <div class="unit"><b>--</b><span>分</span></div>
          <div class="unit"><b>--</b><span>秒</span></div>
        </div>
        <div class="qr">
          <div class="qr-grid" id="qr"></div>
          <small>扫码报名</small>
        </div>
      </div>
    </div>
  </div>

  <aside class="panel">
    <h1>${escapeHtml(spec.brand)} · ${escapeHtml(spec.festival)}主视觉</h1>
    <p>三套配色可直接切换，海报上的品牌、标题、副标题、时间地点都可以点开改字；改完导出图片就能用。</p>
    <div class="skins" id="skins">
      <button class="skin s-gold${spec.skin === 'gold' ? ' on' : ''}" data-skin="gold"><span class="sw"></span><span>暖金夜色</span></button>
      <button class="skin s-snow${spec.skin === 'snow' ? ' on' : ''}" data-skin="snow"><span class="sw"></span><span>雪境冰蓝</span></button>
      <button class="skin s-neon${spec.skin === 'neon' ? ' on' : ''}" data-skin="neon"><span class="sw"></span><span>霓虹派对</span></button>
    </div>
    <div class="actions">
      <button class="primary" id="png">下载海报 PNG（1080 × 1440）</button>
      <button id="copy">复制海报文案</button>
      <button id="print">打印 / 存为 PDF</button>
    </div>
    <div class="hint">
      <b>提示</b>：海报为纯前端渲染，无外部图片依赖，离线也能打开；<br>
      需要更贴合品牌的排版，可以在对话里继续说「标题改成 XX」「换成雪境蓝」「加一句 slogan」。
    </div>
  </aside>
</div>

<script>
(function () {
  var poster = document.getElementById('poster');
  var snow = document.getElementById('snow');
  var countdownTarget = ${spec.countdown ? `new Date(${JSON.stringify(spec.countdown)})` : 'null'};

  // 雪花
  var frag = document.createDocumentFragment();
  for (var i = 0; i < 42; i++) {
    var s = document.createElement('i');
    var size = 1 + Math.random() * 2.4;
    s.style.width = size + 'px';
    s.style.height = size + 'px';
    s.style.left = (Math.random() * 100) + '%';
    s.style.opacity = String(0.25 + Math.random() * 0.55);
    s.style.animationDuration = (7 + Math.random() * 9).toFixed(1) + 's';
    s.style.animationDelay = '-' + (Math.random() * 12).toFixed(1) + 's';
    frag.appendChild(s);
  }
  snow.appendChild(frag);

  // 伪二维码（装饰用）
  var qr = document.getElementById('qr');
  var cells = '';
  for (var q = 0; q < 49; q++) {
    cells += '<i class="' + (Math.random() > 0.45 ? '' : 'off') + '"></i>';
  }
  qr.innerHTML = cells;

  // 配色切换
  var skins = document.querySelectorAll('.skin');
  Array.prototype.forEach.call(skins, function (btn) {
    btn.onclick = function () {
      var skin = btn.getAttribute('data-skin');
      poster.setAttribute('data-skin', skin);
      Array.prototype.forEach.call(skins, function (b) { b.classList.remove('on'); });
      btn.classList.add('on');
    };
  });

  // 倒计时
  function tick() {
    if (!countdownTarget) return;
    var diff = countdownTarget.getTime() - Date.now();
    var units = document.querySelectorAll('#cd b');
    if (diff <= 0) {
      if (units[0]) units[0].textContent = '进行中';
      for (var i = 1; i < units.length; i++) units[i].textContent = '--';
      return;
    }
    var d = Math.floor(diff / 86400000);
    var h = Math.floor(diff % 86400000 / 3600000);
    var m = Math.floor(diff % 3600000 / 60000);
    var sec = Math.floor(diff % 60000 / 1000);
    if (units[0]) units[0].textContent = String(d);
    if (units[1]) units[1].textContent = String(h).padStart(2, '0');
    if (units[2]) units[2].textContent = String(m).padStart(2, '0');
    if (units[3]) units[3].textContent = String(sec).padStart(2, '0');
  }
  tick();
  setInterval(tick, 1000);

  function readText(sel) {
    var el = poster.querySelector(sel);
    return el ? el.innerText.trim() : '';
  }
  function lines(sel) {
    var el = poster.querySelector(sel);
    return el ? el.innerText.split('\\n').map(function (x) { return x.trim(); }).filter(Boolean) : [];
  }
  function items() {
    return Array.prototype.map.call(poster.querySelectorAll('.lineup li'), function (li) {
      return {
        t: (li.querySelector('b') || {}).innerText || '',
        d: (li.querySelector('em') || {}).innerText || ''
      };
    });
  }

  function exportPng() {
    var W = 1080, H = 1440;
    var cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    var ctx = cv.getContext('2d');
    var skin = poster.getAttribute('data-skin');
    var palette = {
      gold: ['#0e1b15', '#050a08', '#e7c873', '#b08a3e', '#f7f2e5'],
      snow: ['#0a1a2e', '#03070f', '#bfe3ff', '#5ea9d6', '#f2f8ff'],
      neon: ['#1b0b26', '#07040d', '#ff9ad5', '#a855f7', '#fdf2fb']
    };
    var p = palette[skin] || palette.gold;

    var bg = ctx.createLinearGradient(0, 0, W * 0.6, H);
    bg.addColorStop(0, p[0]);
    bg.addColorStop(0.75, p[1]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var glow = ctx.createRadialGradient(W * 0.12, 0, 0, W * 0.12, 0, W * 0.75);
    glow.addColorStop(0, p[2] + '55');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    var glow2 = ctx.createRadialGradient(W, H, 0, W, H, W * 0.7);
    glow2.addColorStop(0, p[3] + '44');
    glow2.addColorStop(1, 'transparent');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, W, H);

    for (var i = 0; i < 150; i++) {
      var r = 0.8 + Math.random() * 2.2;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.08 + Math.random() * 0.4).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(Math.random() * W, Math.random() * H, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = p[2] + '55';
    ctx.lineWidth = 2;
    ctx.strokeRect(38, 38, W - 76, H - 76);

    // 顶部品牌
    ctx.fillStyle = p[4];
    ctx.font = '500 30px "Songti SC", Georgia, serif';
    ctx.fillText(readText('.brand'), 80, 120);
    ctx.fillStyle = p[2] + 'cc';
    ctx.font = '400 18px -apple-system, "PingFang SC", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(readText('.brand-en'), W - 80, 120);
    ctx.textAlign = 'left';

    // 眉标
    ctx.fillStyle = p[2];
    ctx.font = '400 20px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(readText('.eyebrow'), 80, 250);

    // 主标题（支持两行）
    var tl = lines('.title');
    if (!tl.length) tl = [${JSON.stringify(titlePlain)}];
    var titleSize = tl.length > 1 ? 118 : 112;
    ctx.font = '600 ' + titleSize + 'px "Songti SC", Georgia, serif';
    var grad = ctx.createLinearGradient(80, 250, W - 80, 700);
    grad.addColorStop(0, p[4]);
    grad.addColorStop(1, p[2]);
    ctx.fillStyle = grad;
    var ty = 380;
    for (var l = 0; l < tl.length; l++) {
      ctx.fillText(tl[l], 80, ty + l * (titleSize + 14));
    }
    var titleBottom = ty + (tl.length - 1) * (titleSize + 14);

    // 副标题
    ctx.fillStyle = p[4] + 'aa';
    ctx.font = '400 26px -apple-system, "PingFang SC", sans-serif';
    var sub = readText('.sub');
    wrap(ctx, sub, 80, titleBottom + 76, W - 160, 42);

    // 时间 / 地点
    var meta = lines('.meta');
    ctx.fillStyle = p[4];
    ctx.font = '400 24px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(meta.join('    ·    '), 80, titleBottom + 178);

    // 活动列表
    var list = items();
    var ly = titleBottom + 250;
    ctx.strokeStyle = p[2] + '44';
    ctx.beginPath();
    ctx.moveTo(80, ly - 34);
    ctx.lineTo(W - 80, ly - 34);
    ctx.stroke();
    for (var k = 0; k < list.length; k++) {
      ctx.fillStyle = p[4];
      ctx.font = '600 26px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(list[k].t, 80, ly + k * 62);
      ctx.fillStyle = p[4] + '99';
      ctx.font = '400 20px -apple-system, "PingFang SC", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(list[k].d, W - 80, ly + k * 62);
      ctx.textAlign = 'left';
    }

    // 底部
    ctx.fillStyle = p[2];
    ctx.font = '600 30px -apple-system, "PingFang SC", sans-serif';
    var units = document.querySelectorAll('#cd b');
    var cdText = units[0] ? ((units[0].innerText === '进行中') ? '活动进行中' : '距开始 ' + units[0].innerText + ' 天 ' + units[1].innerText + ' 时 ' + units[2].innerText + ' 分') : '';
    ctx.fillText(cdText, 80, H - 96);

    ctx.fillStyle = p[2];
    ctx.fillRect(W - 260, H - 190, 120, 120);
    ctx.fillStyle = p[1];
    for (var gx = 0; gx < 7; gx++) {
      for (var gy = 0; gy < 7; gy++) {
        if ((gx * 7 + gy) % 3 !== 0) ctx.fillRect(W - 250 + gx * 14, H - 180 + gy * 14, 10, 10);
      }
    }
    ctx.fillStyle = p[4] + '99';
    ctx.font = '400 16px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('扫码报名', W - 262, H - 46);

    cv.toBlob(function (blob) {
      if (!blob) return;
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = (readText('.brand') || 'poster') + '-${spec.festival}.png';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    }, 'image/png');
  }

  function wrap(ctx, text, x, y, maxWidth, lineHeight) {
    var line = '';
    for (var i = 0; i < text.length; i++) {
      var test = line + text[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, y);
        line = text[i];
        y += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, y);
  }

  document.getElementById('png').onclick = exportPng;
  document.getElementById('print').onclick = function () { window.print(); };
  document.getElementById('copy').onclick = function () {
    var metaSpans = poster.querySelectorAll('.meta span');
    var dateText = metaSpans[0] ? metaSpans[0].innerText.trim() : '';
    var placeText = metaSpans[1] ? metaSpans[1].innerText.trim() : '';
    var text = [
      readText('.brand') + ' · ' + readText('.eyebrow'),
      readText('.title').replace(/\\n/g, ' '),
      readText('.sub'),
      '时间：' + dateText,
      '地点：' + placeText,
      items().map(function (it) { return '· ' + it.t + '（' + it.d + '）'; }).join('\\n')
    ].join('\\n');
    navigator.clipboard.writeText(text).then(function () {
      var b = document.getElementById('copy');
      var old = b.textContent;
      b.textContent = '已复制';
      setTimeout(function () { b.textContent = old; }, 1400);
    }).catch(function () {});
  };

  document.querySelectorAll('[contenteditable]').forEach(function (el) {
    el.addEventListener('focus', function () { el.style.boxShadow = '0 0 0 1px rgba(231,200,115,.5)'; });
    el.addEventListener('blur', function () { el.style.boxShadow = 'none'; });
  });
})();
</script>
</body>
</html>`
}
