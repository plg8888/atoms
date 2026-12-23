import {
  detectKindFromHtml,
  matchTemplate,
  renderTemplate,
  type TemplateKind,
} from './templates'

const KIND_LABEL: Record<TemplateKind, string> = {
  autofinance: '汽车金融车贷方案',
  todo: '任务管理应用',
  expense: '记账看板',
  habit: '习惯打卡',
  landing: '产品落地页',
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

/** 本地引擎能做的文案级修改：标题、名称等（配色另算） */
function applyEdits(html: string, prompt: string): string {
  let out = applyColors(html, prompt)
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
  return parts.length ? parts.join('与') : '主题与文案'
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
 * 内置模板引擎的“伪流式”实现：仍然产出与 LLM 完全一致的协议文本，
 * 因此下游解析器、UI 渲染、版本记录逻辑全部复用同一条链路。
 *
 * 迭代场景下优先“保留原应用形态”：只有用户明确要求换一种应用时
 * 才切换模板，否则在既有产物上做主题级增量调整。
 */
export async function* fallbackStream(
  prompt: string,
  existingHtml: string | null,
  signal: AbortSignal,
): AsyncGenerator<string> {
  const requestedKind = matchTemplate(prompt)
  const detectedKind = existingHtml ? detectKindFromHtml(existingHtml) : null
  const isIterate = Boolean(existingHtml)

  let html: string
  let kindLabel: string
  let changed = false

  if (existingHtml && !requestedKind) {
    // 只做文案/主题级调整，绝不丢弃用户已有的应用
    html = applyEdits(existingHtml, prompt)
    changed = html !== existingHtml
    kindLabel = detectedKind ? KIND_LABEL[detectedKind] : '现有应用'
  } else {
    const kind: TemplateKind = requestedKind ?? detectedKind ?? 'todo'
    html = applyEdits(renderTemplate(kind), prompt)
    changed = true
    kindLabel = KIND_LABEL[kind]
  }

  const plan = isIterate
    ? [
        `读取现有 index.html，识别为「${kindLabel}」`,
        `解析修改意图：${prompt.slice(0, 22)}`,
        `在保留现有结构与本地数据的前提下应用变更`,
        `重写完整单文件并自检响应式与持久化`,
      ]
    : [
        `解析需求，判断应用形态为「${kindLabel}」`,
        `设计信息架构与视觉基调，确定主题色与排版节奏`,
        `生成单文件 index.html：结构 + 样式 + 交互逻辑`,
        `接入 localStorage 完成数据持久化`,
        `自检空状态、异常输入与窄屏布局`,
      ]

  const head = `### PLAN\n${plan.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n\n### FILE: index.html\n\`\`\`html\n`

  for (const chunk of chunkText(head, 40)) {
    await sleep(12, signal)
    yield chunk
  }

  for (const chunk of chunkText(html, 260)) {
    await sleep(16, signal)
    yield chunk
  }

  let summary: string
  if (!isIterate) {
    summary = `已生成一个可运行的「${kindLabel}」：支持核心增删改查与状态切换，所有数据通过 localStorage 持久化，窄屏下自动堆叠布局。`
    if (!requestedKind) {
      summary = `内置模板引擎没有识别到该行业的专用模板，先按「${kindLabel}」骨架生成一个可运行版本。接入大模型后会按行业重写；也可以直接描述更具体的关键词（如车贷、记账、习惯打卡）。`
    }
  } else if (changed) {
    summary = `已在原有「${kindLabel}」基础上完成调整：更新了${describeEdits(prompt)}，功能与本地数据结构保持不变，已有数据不会丢失。`
  } else {
    summary = `未检测到内置模板引擎可自动应用的变更，已原样保留当前应用。内置引擎只支持配色与标题等文案级微调；接入大模型后即可进行任意代码级修改。`
  }

  const tail = `\n\`\`\`\n\n### SUMMARY\n${summary}`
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
