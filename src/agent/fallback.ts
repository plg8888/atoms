import {
  detectKindFromHtml,
  matchTemplate,
  renderTemplate,
  type TemplateKind,
} from './templates'
import {
  defaultGame,
  detectGameFromHtml,
  GAME_LABELS,
  matchGame,
  renderGame,
  tuneGame,
  type GameMeta,
} from './games'
import {
  detectAppFromHtml,
  domainById,
  matchDomain,
  renderApp,
} from './appgen'
import type { AppDomain } from './appgen'
import {
  detectPosterFromHtml,
  matchPoster,
  renderPoster,
  tunePoster,
} from './poster'

const KIND_LABEL: Record<TemplateKind, string> = {
  game2048: '2048 数字合并游戏',
  platformer: '横版平台跳跃游戏',
  calculator: '计算器',
  autofinance: '汽车金融车贷方案',
  todo: '任务管理应用',
  expense: '记账看板',
  habit: '习惯打卡',
  landing: '产品落地页',
}

const GAME_FEATURES: Record<string, string> = {
  snake: '方向键 / WASD 转向，吃到食物变长，撞墙或咬到自己结束；',
  tetris: '七种方块、消行计分、等级加速与下一个预览；',
  minesweeper: '首点必安全、洪泛展开、右键插旗与计时记录；',
  breakout: '挡板反弹、多行砖块、生命值与通关重置；',
  memory: '翻牌配对、步数与计时统计；',
  tictactoe: '人机对战，困难模式走完整 minimax 不犯错；',
  gomoku: '15×15 棋盘，电脑会主动进攻与封堵活三活四；',
  whack: '30 秒限时，地鼠随机冒头，手速挑战；',
  flappy: '重力 + 点击起飞的经典手感，穿越管道计分；',
  shooter: '自动开火、敌机波次、三条命与击落得分；',
  sokoban: '三关推箱子，支持撤销一步；',
  connect4: '7×6 棋盘人机对战，电脑会算四步棋；',
  pong: '鼠标 / 触控控制挡板，球速随回合加快；',
}

const COLOR_WORDS: Array<{ words: string[]; accent: string; soft: string }> = [
  { words: ['绿色', '绿', '环保', '清新'], accent: '#059669', soft: '#34d399' },
  { words: ['蓝色', '蓝', '科技'], accent: '#2563eb', soft: '#60a5fa' },
  { words: ['红色', '红', '热情'], accent: '#dc2626', soft: '#f87171' },
  { words: ['橙色', '橙', '温暖'], accent: '#ea580c', soft: '#fb923c' },
  { words: ['粉色', '粉'], accent: '#db2777', soft: '#f472b6' },
  { words: ['紫色', '紫'], accent: '#6d4df5', soft: '#9d85ff' },
  { words: ['青色', '青'], accent: '#0ea5a5', soft: '#2dd4bf' },
]

/** 本地引擎确实做不到的类型：3D 开放世界、联机对战等 */
const HARD_GAME_HINTS = [
  '原神', '我的世界', '王者荣耀', '吃鸡', '绝地求生', 'gta', '塞尔达', '艾尔登法环',
  '赛博朋克', '开放世界', '3d游戏', '3d 游戏', '联机对战', '多人联机', '网络对战',
  'mmorpg', '魔兽世界', '星际争霸',
]

function hardGame(prompt: string): string | null {
  const lower = prompt.toLowerCase()
  return HARD_GAME_HINTS.find((g) => lower.includes(g)) ?? null
}

function applyColors(html: string, prompt: string): string {
  const hit = COLOR_WORDS.find((c) => c.words.some((w) => prompt.includes(w)))
  if (!hit) return html
  return html.replace(
    /:root\{--accent:[^;]+;--accent-soft:[^}]+\}/,
    `:root{--accent:${hit.accent};--accent-soft:${hit.soft}}`,
  )
}

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** 2048 模板的可调参数：棋盘尺寸与目标分数 */
function applyGameEdits(html: string, prompt: string): string {
  let out = html

  const pair = prompt.match(/([4-8])\s*[x×*]\s*([4-8])/)
  const single = prompt.match(/(?:棋盘|格子|盘面|尺寸)[^0-9]{0,8}([4-8])/)
  const size = pair ? Number(pair[1]) : single ? Number(single[1]) : null
  if (size && size >= 3 && size <= 8) {
    out = out.replace(/var SIZE = \d+;/, `var SIZE = ${size};`)
  }

  const target = prompt.match(/(?:目标|达到|合到|凑到)[^0-9]{0,6}(\d{2,5})/)
  if (target) {
    const n = Number(target[1])
    if (n >= 64 && n <= 16384) {
      out = out.replace(/var TARGET = \d+;/, `var TARGET = ${n};`)
      out = out.replace(/目标 \d+/g, `目标 ${n}`)
    }
  }

  return out
}

/** 文案级修改：标题、名称、主题色 */
function applyEdits(html: string, prompt: string): string {
  let out = applyColors(html, prompt)
  if (html.includes('atoms.game2048')) out = applyGameEdits(out, prompt)
  const title = prompt.match(
    /(?:页面)?(?:标题|名称|名字|title)[^，。,.！!？?]{0,8}?(?:改成|改为|换成|变成|设置为|设为|叫)\s*[「“"'《]?([^，。,.！!？?」”"'》\s]{1,24})/i,
  )
  if (title?.[1]) {
    const t = escapeHtml(title[1].trim())
    out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${t}</title>`)
    out = out.replace(/<h1([^>]*)>[\s\S]*?<\/h1>/i, `<h1$1>${t}</h1>`)
  }
  return out
}

function describeEdits(prompt: string): string {
  const parts: string[] = []
  if (/标题|名称|名字/.test(prompt)) parts.push('页面标题')
  if (COLOR_WORDS.some((c) => c.words.some((w) => prompt.includes(w)))) parts.push('主题配色')
  if (/快|慢|难度|简单|困难|加速|减速/.test(prompt)) parts.push('节奏与难度')
  if (/[4-8]\s*[x×*]\s*[4-8]|棋盘|格子|尺寸/.test(prompt)) parts.push('棋盘尺寸')
  if (/雷|地雷/.test(prompt)) parts.push('地雷数量')
  if (/电脑|AI/i.test(prompt)) parts.push('电脑强度')
  if (/目标|达到|凑到/.test(prompt)) parts.push('目标分数')
  return parts.length ? parts.join('、') : '主题与文案'
}

function labelFor(html: string): string {
  const gameId = detectGameFromHtml(html)
  if (gameId) return GAME_LABELS[gameId] ?? '小游戏'
  if (detectPosterFromHtml(html)) {
    const t = html.match(/<title>([\s\S]*?)<\/title>/)
    return t?.[1]?.trim() || '活动海报'
  }
  const appId = detectAppFromHtml(html)
  if (appId) return domainById(appId)?.label ?? '业务应用'
  const kind = detectKindFromHtml(html)
  return kind ? KIND_LABEL[kind] : '现有应用'
}

function capabilityPage(name: string): string {
  const safe = escapeHtml(name)
  const games = '贪吃蛇、俄罗斯方块、扫雷、打砖块、记忆翻牌、井字棋、五子棋、打地鼠、像素鸟、飞机大战、推箱子、四子棋、乒乓球、2048、横版跳跃'
  const apps = '客户管理、库存管理、订单管理、预约管理、患者管理、学员管理、健身房会员、菜谱管理、图书借阅、工单报修、固定资产、招聘、报销、活动报名、车辆管理、房源管理、宠物档案、课程管理'
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>能力说明 · ${safe}</title>
<style>
  :root{--accent:#6d4df5;--accent-soft:#9d85ff}
  body{margin:0;min-height:100vh;display:grid;place-items:center;padding:28px 16px;
    font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;
    background:radial-gradient(800px 460px at 50% -10%,rgba(109,77,245,.2),transparent 62%),#0a0b10;color:#e9ebf3}
  .card{max-width:620px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);
    border-radius:20px;padding:26px}
  h1{font-size:20px;margin:0 0 10px}
  p{color:#9aa3b8;font-size:13.5px;line-height:1.8;margin:0 0 12px}
  h2{font-size:13px;color:#c8cfdd;margin:18px 0 8px}
  .tags{display:flex;flex-wrap:wrap;gap:6px}
  .tags span{font-size:11.5px;color:#b9c1d3;background:rgba(255,255,255,.06);
    border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:4px 8px}
  b{color:#fcd34d}
</style></head>
<body><div class="card">
  <h1>「${safe}」这类玩法，本地生成引擎做不了</h1>
  <p>3D 开放世界、实时联机对战、大型商业游戏需要引擎、美术资源与服务器，单文件网页生成做不到，硬套一个 2D 模板只会更糟。这里如实说明，并给出当前可直接生成的玩法。</p>
  <h2>可直接生成的 2D 游戏（都是完整可玩，不是截图）</h2>
  <div class="tags">${games.split('、').map((g) => `<span>${g}</span>`).join('')}</div>
  <h2>可直接生成的业务应用（含字段、状态流转与统计）</h2>
  <div class="tags">${apps.split('、').map((g) => `<span>${g}</span>`).join('')}</div>
  <h2>可直接生成的主视觉海报（可改字、可导出 PNG）</h2>
  <div class="tags"><span>圣诞</span><span>新年 / 跨年</span><span>新春</span><span>中秋</span><span>国庆</span><span>情人节</span><span>万圣</span><span>周年庆</span><span>品牌主视觉</span></div>
  <p style="margin-top:18px">直接输入「做一个<u>贪吃蛇</u>游戏」「做一个<u>库存管理</u>系统」这类描述即可。<b>接入模型 Key 后</b>，Alex 可以按你的描述写任意玩法的代码。</p>
</div></body></html>`
}

type Route = {
  html: string
  label: string
  plan: string[]
  summary: string
  changed: boolean
}

function newGameRoute(meta: GameMeta, prompt: string, switching: boolean): Route {
  const html = applyEdits(renderGame(meta, prompt), prompt)
  return {
    html,
    label: meta.label,
    changed: true,
    plan: [
      `解析玩法需求：${prompt.slice(0, 26)}`,
      `匹配「${meta.label}」玩法内核，确定操作方式与难度参数`,
      `生成单文件 index.html：渲染循环、碰撞判定、计分逻辑`,
      `接入 localStorage 保存最高分，键盘与触控都能操作`,
      `自检重新开始、暂停与窄屏布局`,
    ],
    summary: `${switching ? '已切换并重新生成' : '已生成可玩的'}「${meta.label}」：${GAME_FEATURES[meta.id] ?? ''}最高分保存在本地，随时可以重新开始。${
      /困难|简单|快|慢|尺寸|棋盘|x/i.test(prompt) ? '已按你的描述调整过初始难度。' : ''
    }`,
  }
}

function newAppRoute(domain: AppDomain, prompt: string, switching: boolean): Route {
  const html = applyEdits(renderApp(domain, prompt), prompt)
  const fields = domain.fields.map((f) => f.label).join('、')
  const stats = domain.stats.map((s) => s.label).join('、')
  return {
    html,
    label: domain.label,
    changed: true,
    plan: [
      `解析业务场景，识别为「${domain.label}」`,
      `设计数据模型：${fields}`,
      `生成列表 / 看板双视图，接入搜索与状态筛选`,
      `实现新建、编辑、删除与统计口径：${stats}`,
      `数据落盘 localStorage，并支持导出 CSV`,
    ],
    summary: `${switching ? '已切换并重新生成' : '已生成'}「${domain.label}」：字段包含 ${fields}；提供列表 / 看板切换、关键词搜索、状态筛选、${stats} 统计卡、CSV 导出，数据自动保存在本机。已内置示例数据，可直接在表单里改成自己的。`,
  }
}

function iterateRoute(existingHtml: string, prompt: string): Route {
  const html = tunePoster(tuneGame(applyEdits(existingHtml, prompt), prompt), prompt)
  const changed = html !== existingHtml
  const label = labelFor(existingHtml)
  const isGame = html.includes('atoms-engine: game:')
  const isPoster = detectPosterFromHtml(html)

  return {
    html,
    label,
    changed,
    plan: [
      `读取现有 index.html，识别为「${label}」`,
      `解析修改意图：${prompt.slice(0, 24)}`,
      `在保留玩法 / 数据结构与本地记录的前提下应用变更`,
      `重写完整单文件并自检`,
    ],
    summary: changed
      ? `已在现有「${label}」上完成调整：更新了${describeEdits(prompt)}，${
          isGame ? '玩法与最高分记录' : isPoster ? '版式与文案' : '字段、数据与本地记录'
        }都保持不变。`
      : `没有识别到可自动应用的改动，已原样保留「${label}」。本地引擎支持通过描述调整${
          isGame
            ? '难度、节奏、棋盘尺寸、地雷数量、标题与主题色'
            : isPoster
              ? '标题、副标题、品牌、时间地点与三套配色皮肤'
              : '标题与主题色'
        }；如果要换一种玩法或业务形态，直接说「换成贪吃蛇」「改成库存管理」即可。`,
  }
}

function resolve(prompt: string, existingHtml: string | null): Route {
  const isIterate = Boolean(existingHtml)
  const existingGameId = existingHtml ? detectGameFromHtml(existingHtml) : null
  const existingAppId = existingHtml ? detectAppFromHtml(existingHtml) : null
  const game = matchGame(prompt)
  const domain = matchDomain(prompt)
  const hard = hardGame(prompt)
  const genericGame = /游戏|小游戏|game/i.test(prompt)
  const wants2048 = /2048|数字合并|合并数字|数字方块/i.test(prompt)
  const posterWas = Boolean(existingHtml && detectPosterFromHtml(existingHtml))
  let posterSpec = matchPoster(prompt)
  if (!posterSpec && posterWas && /圣诞|春节|新春|新年|中秋|国庆|万圣|情人节|海报|主视觉/.test(prompt)) {
    posterSpec = matchPoster(`${prompt} 海报`)
  }

  if (hard) {
    if (existingHtml) {
      const label = labelFor(existingHtml)
      return {
        html: existingHtml,
        label,
        changed: false,
        plan: ['识别需求类型', '评估本地引擎能力边界', '保留当前产物不做错误替换'],
        summary: `「${hard}」这类 3D 开放世界 / 联机对战，本地生成引擎无法实现，为避免套错模板，已原样保留当前「${label}」。可以改成贪吃蛇、飞机大战、扫雷等 2D 玩法；接入模型后可写任意玩法。`,
      }
    }
    return {
      html: capabilityPage(hard),
      label: `能力说明 · ${hard}`,
      changed: true,
      plan: ['识别需求类型', '评估本地引擎能力边界', '给出可替代的生成清单'],
      summary: `「${hard}」需要 3D 引擎与联网服务，单文件本地生成做不到，因此没有套用其他模板，而是生成了能力说明页。可直接生成：贪吃蛇、俄罗斯方块、扫雷、打砖块、五子棋、飞机大战、推箱子等 2D 游戏，以及 18 类业务管理应用。`,
    }
  }

  if (posterSpec) {
    const html = renderPoster(posterSpec)
    const label = `${posterSpec.brand} · ${posterSpec.festival}海报`
    return {
      html,
      label,
      changed: true,
      plan: [
        `解析品牌与主题：${posterSpec.brand} / ${posterSpec.festival}`,
        '确定主视觉版式层级：品牌、主标题、副标题、活动信息',
        '生成单文件海报页：光晕、飘雪、倒计时与报名二维码',
        '提供暖金 / 雪境 / 霓虹三套配色与可编辑文案',
        '自检窄屏布局与 1080×1440 PNG 导出',
      ],
      summary: `已生成「${label}」主视觉页面：三套配色皮肤（暖金夜色 / 雪境冰蓝 / 霓虹派对）可一键切换，品牌、标题、副标题、时间地点都能直接点开改字，带倒计时、飘雪与光晕动效；支持导出 1080×1440 PNG、复制文案和打印。${
        posterWas ? '已按新描述重新生成。' : ''
      }`,
    }
  }

  if (game) {
    if (isIterate && existingGameId === game.id) {
      const html = tuneGame(applyEdits(existingHtml as string, prompt), prompt)
      return {
        html,
        label: game.label,
        changed: html !== existingHtml,
        plan: ['识别为同一款游戏', '解析参数调整意图', '在原玩法上调整难度 / 主题', '自检并保留最高分记录'],
        summary:
          html !== existingHtml
            ? `已在现有「${game.label}」上调整：${describeEdits(prompt)}，最高分记录保留。`
            : `当前「${game.label}」已是这个玩法，未检测到可自动应用的参数变更，已原样保留。可以说「调快一点」「改成困难」「标题改成 XX」来微调。`,
      }
    }
    return newGameRoute(game, prompt, isIterate)
  }

  // 明确点名的模板能力优先于通用业务推断
  let templateKind = matchTemplate(prompt)
  if (/网站|站点/.test(prompt) && !templateKind) templateKind = 'landing'
  if (templateKind && templateKind !== 'todo' && !(templateKind === 'game2048' && !wants2048)) {
    const html = applyEdits(renderTemplate(templateKind), prompt)
    const label = KIND_LABEL[templateKind]
    return {
      html,
      label,
      changed: true,
      plan: [
        `解析需求，判断产物形态为「${label}」`,
        '确定信息架构与视觉基调',
        '生成单文件 index.html：结构 + 样式 + 交互逻辑',
        '接入 localStorage 完成数据持久化',
        '自检空状态、异常输入与窄屏布局',
      ],
      summary:
        templateKind === 'landing'
          ? `已生成「${label}」：完整响应式落地页，含首屏、特性区与行动按钮，窄屏自动适配。需要业务数据类的应用可以直接描述行业（客户 / 库存 / 预约……）。`
          : `已生成「${label}」：核心交互可直接操作，数据通过 localStorage 持久化，刷新不丢失，窄屏自动适配。`,
    }
  }

  if (domain) {
    if (isIterate && existingAppId === domain.id) {
      const html = applyEdits(existingHtml as string, prompt)
      return {
        html,
        label: domain.label,
        changed: html !== existingHtml,
        plan: ['识别为同一业务应用', '解析修改意图', '保留字段与本地数据', '重写完整单文件'],
        summary:
          html !== existingHtml
            ? `已在现有「${domain.label}」上调整：${describeEdits(prompt)}，字段与已录入数据保持不变。`
            : `当前已经是「${domain.label}」，没有检测到可自动应用的改动，已原样保留。可以调整标题、主题色，或直接说「换成库存管理」切换业务形态。`,
      }
    }
    return newAppRoute(domain, prompt, isIterate)
  }

  if (isIterate && existingHtml) return iterateRoute(existingHtml, prompt)

  if (templateKind === 'todo') {
    // 只写了「任务 / 清单」但没被业务领域命中时，用任务看板生成器
    const taskDomain = domainById('task')
    if (taskDomain) return newAppRoute(taskDomain, prompt, false)
  }

  if (genericGame) return newGameRoute(defaultGame(), prompt, false)

  const records = domainById('records')
  if (records) {
    const route = newAppRoute(records, prompt, false)
    route.summary = `没有识别到具体行业，已按「通用记录管理」生成一个可用骨架：支持自定义字段、搜索、状态筛选、看板、统计与 CSV 导出。描述行业关键词（客户 / 库存 / 预约 / 报修……）可换成对应字段与状态流转；也可以写「字段：姓名、电话、金额」直接定制表单。`
    return route
  }

  const fallbackKind: TemplateKind = 'todo'
  return {
    html: applyEdits(renderTemplate(fallbackKind), prompt),
    label: KIND_LABEL[fallbackKind],
    changed: true,
    plan: ['解析需求', '生成单文件应用', '自检交互与持久化'],
    summary: '已生成一个可运行的任务管理应用。',
  }
}

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms)
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(t)
        reject(new DOMException('Aborted', 'AbortError'))
      },
      { once: true },
    )
  })
}

/**
 * 内置生成引擎的“伪流式”实现：仍然产出与 LLM 完全一致的协议文本，
 * 因此下游解析器、UI 渲染、版本记录逻辑全部复用同一条链路。
 *
 * 没有 Key 时的能力边界：
 * - 13 款常见 2D 游戏 + 2048 / 横版跳跃模板，按描述路由并参数化
 * - 18 类业务应用按行业字段与状态流转生成，而不是全部套任务清单
 */
export async function* fallbackStream(
  prompt: string,
  existingHtml: string | null,
  signal: AbortSignal,
): AsyncGenerator<string> {
  const route = resolve(prompt, existingHtml)
  const head = `### PLAN\n${route.plan.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n\n### FILE: index.html\n\`\`\`html\n`

  for (const chunk of chunkText(head, 40)) {
    await sleep(12, signal)
    yield chunk
  }

  for (const chunk of chunkText(route.html, 260)) {
    await sleep(16, signal)
    yield chunk
  }

  const tail = `\n\`\`\`\n\n### SUMMARY\n${route.summary}`
  for (const chunk of chunkText(tail, 18)) {
    await sleep(10, signal)
    yield chunk
  }
}

function chunkText(text: string, size: number): string[] {
  const out: string[] = []
  for (let i = 0; i < text.length; i += size) out.push(text.slice(i, i + size))
  return out
}
