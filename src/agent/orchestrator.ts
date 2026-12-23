import { generate } from './generate'
import { LlmError } from './llm'
import { injectSeo, localRole, runRole, seoPackage } from './roles'
import type {
  ActivityStep,
  AgentId,
  AppSettings,
  ArtifactFile,
  BuildMode,
  Message,
  ToolAction,
  Version,
} from '../types'
import { uid } from '../lib/utils'

export type OrchHost = {
  create(init: Message): void
  patch(id: string, patch: Partial<Message>): void
  addStep(msgId: string, step: ActivityStep): void
  patchStep(msgId: string, stepId: string, patch: Partial<ActivityStep>): void
  nextVersionIndex(): number
  saveVersion(v: Version): void
  issue(payload: { messageId: string; title: string; detail?: string }): void
}

export type OrchestrateOptions = {
  projectId: string
  prompt: string
  mode: BuildMode
  existingHtml: string | null
  history: Array<{ role: 'user' | 'assistant'; content: string }>
  settings: AppSettings
  signal: AbortSignal
  host: OrchHost
  /** 直接点名某位专家时只跑该角色，不进入完整的团队编排 */
  direct?: AgentId
}

const ABORT = () => new DOMException('Aborted', 'AbortError')

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(ABORT())
    const t = setTimeout(resolve, ms)
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(t)
        reject(ABORT())
      },
      { once: true },
    )
  })
}

function shortName(prompt: string): string {
  const clean = prompt
    .replace(/^(帮我|请|麻烦|我想|我要|需要|做一个|做个|搭建|创建|生成|写一个)/g, '')
    .replace(/[，。,.！!？?；;：:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!clean) return '新应用'
  return clean.length > 12 ? `${clean.slice(0, 12)}…` : clean
}

const COLOR_WORDS = ['绿', '蓝', '红', '橙', '粉', '紫', '青', '黑', '白', '黄']

function versionName(prompt: string, isIterate: boolean): string {
  if (!isIterate) return `初始版本 · ${shortName(prompt)}`
  if (/标题|名称|文案|文字/.test(prompt)) return '文案调整'
  const color = COLOR_WORDS.find((c) => prompt.includes(c))
  if (color) return `${color}色主题改造`
  if (/移动|手机|窄屏|响应/.test(prompt)) return '响应式优化'
  if (/新增|添加|加上|增加/.test(prompt)) return `新增能力 · ${shortName(prompt)}`
  return `迭代 · ${shortName(prompt)}`
}

function buildBrief(prompt: string, isIterate: boolean): string {
  const scope = isIterate
    ? '- 在现有 index.html 上增量修改，保留原有功能与数据键名'
    : '- 从零产出单文件 index.html，零外部依赖'
  return `**目标**：${prompt}

**范围**
${scope}
- 覆盖核心主流程，并至少提供一个延展能力
- 界面文案默认中文

**约束**
- 纯 HTML/CSS/JS，不使用构建工具与外部 CDN
- 数据通过 localStorage 持久化
- 窄屏（< 640px）不出现横向滚动

**验收标准**
- 主要交互可点击、状态会变化
- 刷新页面后数据不丢失
- 空状态与异常输入有兜底`
}

export async function orchestrate(opts: OrchestrateOptions): Promise<void> {
  const { projectId, prompt, existingHtml, history, settings, signal, host } = opts
  const mode: BuildMode = opts.direct ? 'build' : opts.mode
  const isIterate = Boolean(existingHtml)
  const now = Date.now()
  const isDirectAlex = opts.direct === 'alex'
  const teamMode = isDirectAlex ? false : settings.teamMode
  const deepResearch = isDirectAlex ? false : settings.deepResearch

  const mkStep = (narration: string, tool?: ToolAction): ActivityStep => ({
    id: uid('step'),
    narration,
    tool,
    status: 'running',
  })

  const runStep = async (msgId: string, narration: string, tool?: ToolAction, ms = 380) => {
    const s = mkStep(narration, tool)
    host.addStep(msgId, s)
    await wait(ms, signal)
    host.patchStep(msgId, s.id, { status: 'done' })
  }

  /* ---------------- 0. 直接点名某位专家 ---------------- */

  if (opts.direct && opts.direct !== 'alex') {
    const agent = opts.direct
    const msgId = uid('msg')
    host.create({
      id: msgId,
      projectId,
      role: 'agent',
      agentId: agent,
      content: '',
      createdAt: now,
      status: 'streaming',
      activity: { steps: [] },
    })

    const plans: Record<string, Array<[string, ToolAction?]>> = {
      mike: [['读取你的需求，评估范围与依赖'], ['拆成可执行的任务清单，标出先后顺序']],
      emma: [['梳理目标用户与必须覆盖的场景'], ['写出范围边界与验收标准']],
      bob: [['选择技术形态与运行方式'], ['设计状态结构、存储键与分层']],
      iris: [['检索同类产品的做法与依据'], ['提炼可复用的结论与风险']],
      sarah: [['提取主题与关键词'], ['生成 title / description / OG / JSON-LD']],
      david: [['定义关键事件与属性'], ['设计转化漏斗与 7 日目标']],
      adrian: [['拆分受众与卖点'], ['给标题、预算与测试假设']],
    }
    for (const [narration, tool] of plans[agent] ?? [['处理你的需求']]) {
      await runStep(msgId, narration, tool, 340)
    }

    const text = await runRole(agent, prompt, isIterate, settings.llm, signal)
    host.patch(msgId, { status: 'done', content: text })

    if (agent === 'sarah' && existingHtml) {
      const seo = seoPackage(prompt)
      commitVersion(host, {
        projectId,
        prompt,
        files: [{ path: 'index.html', language: 'html', content: injectSeo(existingHtml, seo) }],
        summary: '已把 SEO 元信息写入现有页面的 head：title / description / keywords / OG / JSON-LD。',
        isIterate: true,
        agentMessageId: msgId,
        agentId: 'sarah',
      })
    }
    return
  }

  if (!isDirectAlex) {
    /* ---------------- 1. Mike：拆解 + 简报 ---------------- */

    const mikeId = uid('msg')
    host.create({
      id: mikeId,
      projectId,
      role: 'agent',
      agentId: 'mike',
      content: '',
      createdAt: now,
      status: 'streaming',
      activity: { steps: [] },
    })

    await runStep(mikeId, '读取你的需求，判断工作范围与复杂度', { kind: 'plan', label: 'Analyze request' }, 420)
    await runStep(mikeId, '拆解任务：页面范围、交互点、数据存储', undefined, 360)

    if (deepResearch) {
      await runStep(mikeId, '让 Iris 先做一轮需求调研', { kind: 'research', label: 'Deep Research' }, 400)
    }

    const brief = buildBrief(prompt, isIterate)

    host.patch(mikeId, {
      status: 'done',
      brief,
      mention: mode === 'plan' ? undefined : 'alex',
      content:
        mode === 'plan'
          ? `这是方案阶段。我已经和团队把范围、结构、验收标准定下来了——你确认没问题后，切到 Build，我让 Alex 开始实现。`
          : isIterate
            ? `收到，这是一个增量修改。我已把它收敛成一份可执行简报，交给 Alex 直接在现有版本上改，不会推翻已有的东西。`
            : `收到。我把你的想法拆成了一份可执行简报，范围先收在「一个能真正跑起来的主流程」上，细节留给下一轮迭代。`,
    })
  }

  /* ---------------- 2. Team Mode：专家补充 ---------------- */

  if (teamMode) {
    const emmaId = uid('msg')
    host.create({
      id: emmaId,
      projectId,
      role: 'agent',
      agentId: 'emma',
      content: '',
      createdAt: Date.now(),
      status: 'streaming',
      activity: { steps: [] },
    })
    await runStep(emmaId, '梳理目标用户与核心使用场景', { kind: 'plan', label: 'Define scope' }, 320)
    await runStep(emmaId, '把需求收敛为可验收的主流程', undefined, 300)
    const emmaText = await runRole('emma', prompt, isIterate, settings.llm, signal)
    host.patch(emmaId, {
      status: 'done',
      content: emmaText,
    })

    const bobId = uid('msg')
    host.create({
      id: bobId,
      projectId,
      role: 'agent',
      agentId: 'bob',
      content: '',
      createdAt: Date.now(),
      status: 'streaming',
      activity: { steps: [] },
    })
    await runStep(bobId, '选择技术形态与运行方式', { kind: 'plan', label: 'Choose stack' }, 300)
    await runStep(bobId, '确定状态结构与存储键设计', undefined, 280)
    const bobText = await runRole('bob', prompt, isIterate, settings.llm, signal)
    host.patch(bobId, {
      status: 'done',
      content: bobText,
    })
  }

  if (deepResearch) {
    const irisId = uid('msg')
    host.create({
      id: irisId,
      projectId,
      role: 'agent',
      agentId: 'iris',
      content: '',
      createdAt: Date.now(),
      status: 'streaming',
      activity: { steps: [] },
    })
    await runStep(irisId, '检索同类产品的交互模式与信息结构', { kind: 'research', label: 'Search sources' }, 460)
    await runStep(irisId, '提炼可复用的设计惯例', undefined, 340)
    const irisText = await runRole('iris', prompt, isIterate, settings.llm, signal)
    host.patch(irisId, {
      status: 'done',
      content: irisText,
    })
  }

  /* ---------------- 3. Alex：实现 ---------------- */

  if (mode === 'plan') return

  const alexId = uid('msg')
  host.create({
    id: alexId,
    projectId,
    role: 'agent',
    agentId: 'alex',
    content: '',
    createdAt: Date.now(),
    status: 'streaming',
    activity: { steps: [] },
    files: [],
  })

  if (isIterate) {
    await runStep(alexId, '读取现有 index.html，定位需要改动的部分', { kind: 'read', label: 'Read file', target: 'index.html' }, 420)
  }
  await runStep(alexId, '确定页面结构与视觉基调', { kind: 'plan', label: 'Plan structure' }, 340)

  const writeStep = mkStep('编写页面结构与交互逻辑', { kind: 'write', label: 'Write code', target: 'index.html' })
  host.addStep(alexId, writeStep)

  let files: ArtifactFile[] = []
  const writeStart = Date.now()

  try {
    const result = await generate({
      settings: settings.llm,
      history,
      prompt,
      existingHtml,
      signal,
      callbacks: {
        onFileStart: () => {
          files = [{ path: 'index.html', language: 'html', content: '' }]
          host.patch(alexId, { files })
        },
        onFileDelta: (_path, delta) => {
          if (!files.length) files = [{ path: 'index.html', language: 'html', content: '' }]
          files[0] = { ...files[0], content: files[0].content + delta }
          host.patch(alexId, { files: files.map((f) => ({ ...f })) })
        },
        onNotice: (message) => host.patch(alexId, { notice: message }),
      },
    })

    const writeMs = Date.now() - writeStart
    if (writeMs < 600) await wait(600 - writeMs, signal)
    host.patchStep(alexId, writeStep.id, { status: 'done' })

    await runStep(alexId, '在预览中检查渲染结果与关键交互', { kind: 'review', label: 'Review preview' }, 420)
    await runStep(alexId, '自检数据持久化与窄屏布局', { kind: 'run', label: 'Run checks' }, 360)

    files = result.files

    /* ---------------- 3.5 Sarah：SEO 元信息真正写进页面 ---------------- */
    if (teamMode) {
      const sarahId = uid('msg')
      host.create({
        id: sarahId,
        projectId,
        role: 'agent',
        agentId: 'sarah',
        content: '',
        createdAt: Date.now(),
        status: 'streaming',
        activity: { steps: [] },
      })
      await runStep(sarahId, '从需求里提取主题与关键词', { kind: 'research', label: 'Keywords' }, 320)
      const seo = seoPackage(prompt)
      files = files.map((f) => (f.path.endsWith('.html') ? { ...f, content: injectSeo(f.content, seo) } : f))
      await runStep(sarahId, '写入 title / description / OG / JSON-LD', { kind: 'write', label: 'Write meta', target: 'index.html' }, 340)
      host.patch(sarahId, { status: 'done', content: localRole('sarah', prompt, isIterate) })
    }

    commitVersion(host, {
      projectId,
      prompt,
      files,
      summary: result.summary || '已完成本轮实现。',
      isIterate,
      agentMessageId: alexId,
    })

    /* ---------------- 4. David / Adrian：有营销意图时接入 ---------------- */
    if (teamMode && /营销|推广|广告|投放|增长|获客|SEO|上线|发布|品牌/.test(prompt)) {
      for (const id of ['david', 'adrian'] as const) {
        const mid = uid('msg')
        host.create({
          id: mid,
          projectId,
          role: 'agent',
          agentId: id,
          content: '',
          createdAt: Date.now(),
          status: 'streaming',
          activity: { steps: [] },
        })
        await runStep(
          mid,
          id === 'david' ? '设计关键事件与转化漏斗' : '拆分受众、标题与预算',
          { kind: 'plan', label: id === 'david' ? 'Define metrics' : 'Plan ads' },
          320,
        )
        const text = await runRole(id, prompt, isIterate, settings.llm, signal)
        host.patch(mid, { status: 'done', content: text })
      }
    }
  } catch (err) {
    host.patchStep(alexId, writeStep.id, { status: 'done' })

    const aborted = err instanceof DOMException && err.name === 'AbortError'
    const partial = files.filter((f) => f.content.trim().length > 0)

    if (aborted) {
      if (partial.length) {
        commitVersion(host, {
          projectId,
          prompt,
          files: partial,
          summary: '生成被中断，中断前完成的代码已保留并固化为一个版本。补充缺失的信息后继续发送即可从当前状态接续。',
          isIterate,
          agentMessageId: alexId,
          suffix: '（中断保存）',
        })
      } else {
        host.patch(alexId, {
          status: 'error',
          content: '',
          issue: { title: '生成已中断', detail: '中断时还没有产出可用的文件。' },
        })
      }
      return
    }

    const failure = describeFailure(err)
    host.patch(alexId, {
      status: 'error',
      content: '',
      issue: failure,
      error: failure.title,
      hint: failure.detail,
    })
    host.issue({ messageId: alexId, ...failure })
  }
}

function commitVersion(
  host: OrchHost,
  payload: {
    projectId: string
    prompt: string
    files: ArtifactFile[]
    summary: string
    isIterate: boolean
    agentMessageId: string
    suffix?: string
    agentId?: AgentId
  },
) {
  const base = versionName(payload.prompt, payload.isIterate)
  const version: Version = {
    id: uid('ver'),
    projectId: payload.projectId,
    index: host.nextVersionIndex(),
    name: payload.suffix ? `${base}${payload.suffix}` : base,
    prompt: payload.prompt,
    summary: payload.summary,
    files: payload.files,
    agentId: payload.agentId ?? 'alex',
    createdAt: Date.now(),
  }
  host.saveVersion(version)
  host.patch(payload.agentMessageId, {
    status: 'done',
    files: payload.files,
    summary: payload.summary,
    versionId: version.id,
    content: payload.summary,
  })
}

export function describeFailure(err: unknown): { title: string; detail?: string } {
  if (err instanceof LlmError) {
    return { title: err.message, detail: err.hint }
  }
  if (err instanceof Error) return { title: err.message }
  return { title: '生成过程中出现未知错误' }
}

export function shouldReport(err: unknown): boolean {
  return !(err instanceof DOMException && err.name === 'AbortError')
}
