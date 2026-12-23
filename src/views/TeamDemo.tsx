import { ArrowRight, Check, Loader2, Play, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { AGENTS } from '../agent/roster'
import { injectSeo, localRole, seoPackage } from '../agent/roles'
import { scopeHtml } from '../lib/scope'
import type { LlmSettings } from '../types'

/* ------------------------------------------------------------------ */
/* 落地页内嵌：把想法交给 AI 团队，七个角色依次产出真实交付物             */
/* ------------------------------------------------------------------ */

const RUN = ['mike', 'emma', 'bob', 'alex', 'sarah', 'david', 'adrian'] as const
type RunId = (typeof RUN)[number]

const EXAMPLES = [
  '做一个记账看板，顺便帮我做推广获客',
  '做一个团队待办清单，支持本地保存和筛选',
  '做一个习惯打卡小应用，绿色主题',
  '做一个 AI 笔记工具的产品落地页',
]

const EMPTY_LLM: LlmSettings = { baseUrl: '', apiKey: '', model: '' }

function mikeBrief(prompt: string) {
  return `**目标**：${prompt}\n\n**拆解**：先把主流程做到能跑，再补增长面。\n1. Emma 收敛范围与验收标准\n2. Bob 定结构、存储与主题变量\n3. Alex 产出单文件 index.html 并自检\n4. Sarah 写 title / description / OG\n5. David 定埋点事件与漏斗\n6. Adrian 出投放草案\n\n**边界**：不接后端、不做账号；数据只存在浏览器本地。`
}

export default function TeamDemo({ onStart }: { onStart: (prompt: string) => void }) {
  const [prompt, setPrompt] = useState(EXAMPLES[0])
  const [stage, setStage] = useState(-1)
  const [outputs, setOutputs] = useState<Partial<Record<RunId, string>>>({})
  const [open, setOpen] = useState<RunId | null>(null)
  const [html, setHtml] = useState('')
  const [ms, setMs] = useState(0)
  const [error, setError] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const runIdRef = useRef(0)
  const running = stage >= 0 && stage < RUN.length

  useEffect(() => () => abortRef.current?.abort(), [])

  const wait = (ms: number, signal: AbortSignal) =>
    new Promise<void>((resolve, reject) => {
      if (signal.aborted) return reject(new DOMException('Aborted', 'AbortError'))
      const t = setTimeout(resolve, ms)
      signal.addEventListener('abort', () => {
        clearTimeout(t)
        reject(new DOMException('Aborted', 'AbortError'))
      })
    })

  const run = async () => {
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    const rid = ++runIdRef.current
    const started = performance.now()

    setStage(-1)
    setOutputs({})
    setHtml('')
    setError('')
    setMs(0)

    const set = (id: RunId, text: string) => {
      if (rid !== runIdRef.current) return
      setOutputs((prev) => ({ ...prev, [id]: text }))
      setOpen(id)
    }

    try {
      setStage(0)
      await wait(420, ctrl.signal)
      set('mike', mikeBrief(prompt))

      setStage(1)
      await wait(520, ctrl.signal)
      set('emma', localRole('emma', prompt, false))

      setStage(2)
      await wait(520, ctrl.signal)
      set('bob', localRole('bob', prompt, false))

      setStage(3)
      const { generate } = await import('../agent/generate')
      const result = await generate({
        settings: EMPTY_LLM,
        history: [],
        prompt,
        existingHtml: null,
        signal: ctrl.signal,
        callbacks: {},
      })
      if (rid !== runIdRef.current) return
      const seo = seoPackage(prompt)
      const final = injectSeo(result.files[0]?.content ?? '', seo)
      setHtml(final)
      set(
        'alex',
        `已产出 index.html（${(final.length / 1024).toFixed(1)} KB），含页面结构、交互逻辑与 localStorage 持久化；页面右侧就是这次的真实产物，可以直接点。`,
      )
      await wait(420, ctrl.signal)

      setStage(4)
      await wait(520, ctrl.signal)
      set('sarah', localRole('sarah', prompt, false))

      setStage(5)
      await wait(480, ctrl.signal)
      set('david', localRole('david', prompt, false))

      setStage(6)
      await wait(420, ctrl.signal)
      set('adrian', localRole('adrian', prompt, false))

      setStage(RUN.length)
      setMs(Math.round((performance.now() - started) / 100) / 10)
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      setError(err instanceof Error ? err.message : '运行失败')
      setStage(-1)
    }
  }

  const seo = seoPackage(prompt)

  return (
    <section id="team-live" className="scroll-mt-28 border-y border-[rgba(12,12,12,0.05)] bg-white py-16">
      <div className="mx-auto max-w-[1506px] px-4 lg:px-6">
        <div className="reveal flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10.5px] font-medium tracking-[0.2em] text-ink3">AGENT RUNWAY</p>
            <h2 className="mt-1.5 max-w-[620px] text-[30px] font-medium leading-[1.1] tracking-[-0.035em] text-ink1 sm:text-[42px]">
              把想法直接交给这支团队
            </h2>
          </div>
          <p className="max-w-[380px] text-[12px] leading-relaxed text-ink2">
            这不是演示动画：Emma 的规格、Bob 的结构、Alex 的页面、Sarah 的 SEO meta、David 的埋点、Adrian 的投放，
            都在你的浏览器里真实生成。不需要登录，也不需要密钥。
          </p>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[0.92fr_1.08fr]">
          {/* 左：输入 + 团队 */}
          <div className="reveal rounded-[22px] border border-[rgba(12,12,12,0.06)] bg-white p-4">
            <div className="rounded-[14px] bg-[#f7f7f5] p-3">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={2}
                className="w-full resize-none bg-transparent text-[13px] leading-relaxed text-ink1 outline-none placeholder:text-ink3"
                placeholder="描述你想做的东西：记账看板、待办、落地页…"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  onClick={() => setPrompt(ex)}
                  className={`max-w-[220px] truncate rounded-full px-2.5 py-1 text-[10.5px] transition-colors ${
                    prompt === ex ? 'bg-[#111] text-white' : 'bg-[#f1f1ef] text-ink2 hover:bg-[#e8e8e5]'
                  }`}
                >
                  {ex}
                </button>
              ))}
            </div>

            <button
              onClick={() => void run()}
              disabled={running}
              className="mt-3 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#111] text-[12.5px] font-medium text-white transition-transform hover:scale-[1.01] disabled:opacity-50"
            >
              {running ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  团队处理中 · {AGENTS[RUN[Math.min(stage, RUN.length - 1)]].name}
                </>
              ) : (
                <>
                  <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                  让团队开始
                </>
              )}
            </button>

            <div className="mt-3 space-y-1.5">
              {RUN.map((id, i) => {
                const meta = AGENTS[id]
                const text = outputs[id]
                const state = i < stage ? 'done' : i === stage ? 'running' : 'idle'
                return (
                  <div
                    key={id}
                    className={`overflow-hidden rounded-[12px] border transition-colors ${
                      state === 'running'
                        ? 'border-[#4267ff]/30 bg-[#4267ff]/[0.04]'
                        : 'border-[rgba(12,12,12,0.06)] bg-white'
                    }`}
                  >
                    <button
                      onClick={() => text && setOpen(open === id ? null : id)}
                      className="flex w-full items-center gap-2 px-2.5 py-2 text-left"
                    >
                      <span
                        className="grid h-7 w-7 flex-none place-items-center rounded-full text-[12px]"
                        style={{ background: `linear-gradient(135deg, ${meta.from}, ${meta.to})` }}
                      >
                        {meta.emoji}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline gap-1.5">
                          <span className="text-[12px] font-medium text-ink1">{meta.name}</span>
                          <span className="truncate text-[9.5px] text-ink3">{meta.title}</span>
                        </span>
                        <span className="mt-0.5 block truncate text-[10px] text-ink3">
                          {text
                            ? text.replace(/\n+/g, ' ').slice(0, 34) + '…'
                            : state === 'running'
                              ? '正在处理…'
                              : '等待上一位交付'}
                        </span>
                      </span>
                      {state === 'running' ? (
                        <Loader2 className="h-3.5 w-3.5 flex-none animate-spin text-[#4267ff]" />
                      ) : text ? (
                        <Check className="h-3.5 w-3.5 flex-none text-[#1f9d63]" />
                      ) : (
                        <span className="h-1.5 w-1.5 flex-none rounded-full bg-[#d5d5d2]" />
                      )}
                    </button>
                    {open === id && text && (
                      <p className="max-h-[190px] overflow-y-auto whitespace-pre-line border-t border-[rgba(12,12,12,0.06)] px-3 py-2.5 text-[10.5px] leading-relaxed text-ink2">
                        {text}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>

            {error && (
              <p className="mt-2 rounded-[10px] bg-[#fff1f0] px-2.5 py-1.5 text-[10.5px] text-[#b42318]">{error}</p>
            )}

            {stage >= RUN.length && (
              <div className="mt-3 flex items-center gap-2 rounded-[12px] bg-[#f4f7ff] px-3 py-2">
                <span className="text-[10.5px] text-[#3957c9]">7 个角色全部完成 · 用时 {ms.toFixed(1)}s</span>
                <button
                  onClick={() => onStart(prompt)}
                  className="ml-auto inline-flex h-7 items-center gap-1 rounded-full bg-[#111] px-3 text-[10.5px] font-medium text-white"
                >
                  在工作台继续
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>

          {/* 右：真实产物 */}
          <div className="reveal overflow-hidden rounded-[22px] border border-[rgba(12,12,12,0.06)] bg-white">
            <div className="flex items-center gap-2 border-b border-[rgba(12,12,12,0.06)] px-3 py-2">
              <span className="flex gap-1">
                <span className="h-2 w-2 rounded-full bg-[#ff5f57]" />
                <span className="h-2 w-2 rounded-full bg-[#febc2e]" />
                <span className="h-2 w-2 rounded-full bg-[#28c840]" />
              </span>
              <span className="font-mono text-[10px] text-ink3">index.html</span>
              <span className="ml-auto font-mono text-[9.5px] text-ink3">
                {html ? `${(html.length / 1024).toFixed(1)} KB` : '等待 Alex 产出'}
              </span>
            </div>

            <div className="relative aspect-[16/10] bg-[#f1f1ef]">
              {html ? (
                <iframe
                  key={html.length}
                  title="AI 团队产物预览"
                  srcDoc={scopeHtml(html, 'team-demo')}
                  sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"
                  className="h-full w-full border-0 bg-white"
                />
              ) : (
                <div className="grid h-full place-items-center px-6 text-center">
                  <div>
                    <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white shadow-sm">
                      <Sparkles className="h-5 w-5 text-[#4267ff]" />
                    </span>
                    <p className="mt-3 text-[12px] font-medium text-ink1">这里会出现真实可点的页面</p>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-ink3">
                      Mike 拆解 → Emma 收敛 → Bob 定结构 → Alex 写页面，
                      <br />
                      完成后可以直接在预览里操作。
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-[rgba(12,12,12,0.06)] px-3 py-2.5">
              <p className="text-[9.5px] font-medium tracking-[0.14em] text-ink3">SARAH 写入页面的 SEO</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-[#f3f3f1] px-2 py-1 text-[10px] text-ink2">title · {seo.title}</span>
                {seo.keywords.slice(0, 3).map((k) => (
                  <span key={k} className="rounded-full bg-[#f3f3f1] px-2 py-1 text-[10px] text-ink3">
                    {k}
                  </span>
                ))}
                <span className="rounded-full bg-[#f3f3f1] px-2 py-1 text-[10px] text-ink3">JSON-LD · WebApplication</span>
              </div>
              <p className="mt-2 text-[10px] leading-relaxed text-ink3">
                {html
                  ? '以上字段已经写进这个 iframe 里的 <head>，不是停留在文案里。切到工作台后可以导出完整 HTML 检查。'
                  : '跑完 Alex 之后，这里会显示真正写进页面的 title、关键词与结构化数据。'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
