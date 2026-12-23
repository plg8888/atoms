import {
  ArrowUp,
  AtSign,
  Check,
  ChevronDown,
  FlaskConical,
  Layers,
  ListChecks,
  Paperclip,
  Palette,
  Plus,
  Search,
  Square,
  Swords,
  Users,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { AGENTS, AGENT_ORDER } from '../agent/roster'
import { ACCENTS, type AppSettings, type BuildMode } from '../types'

export type Attachment = { name: string; content: string }

type Props = {
  onSubmit: (text: string, mode: BuildMode) => void
  onStop?: () => void
  running?: boolean
  placeholder?: string
  autoFocus?: boolean
  variant?: 'home' | 'chat'
  settings: AppSettings
  onToggleFlag: (key: 'teamMode' | 'deepResearch' | 'raceMode') => void
  onOpenTemplates: () => void
  onOpenSettings: () => void
}

const FLAGS = [
  { key: 'teamMode' as const, label: '团队模式', desc: '引入多位专家协作', icon: Users },
  { key: 'deepResearch' as const, label: '深度调研', desc: '先检索再动手', icon: Search },
  { key: 'raceMode' as const, label: '并行赛马', desc: '同一需求多方案对比', icon: Swords },
]

export default function Composer({
  onSubmit,
  onStop,
  running = false,
  placeholder = '描述你想构建的东西…',
  autoFocus = false,
  variant = 'chat',
  settings,
  onToggleFlag,
  onOpenTemplates,
  onOpenSettings,
}: Props) {
  const [value, setValue] = useState('')
  const [mode, setMode] = useState<BuildMode>('build')
  const [modeOpen, setModeOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [agentOpen, setAgentOpen] = useState(false)
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const taRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (autoFocus) taRef.current?.focus()
  }, [autoFocus])

  useEffect(() => {
    const el = taRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, variant === 'home' ? 190 : 132)}px`
  }, [value, variant])

  const submit = () => {
    const text = value.trim()
    if (!text) return
    let payload = text
    if (attachments.length) {
      payload += `\n\n参考附件：\n${attachments
        .map((a) => `【${a.name}】\n${a.content.slice(0, 3000)}`)
        .join('\n\n')}`
    }
    onSubmit(payload, mode)
    setValue('')
    setAttachments([])
    setModeOpen(false)
    setMoreOpen(false)
  }

  const addFiles = async (list: FileList | null) => {
    if (!list?.length) return
    const next: Attachment[] = []
    for (const f of Array.from(list).slice(0, 3)) {
      if (f.size > 512 * 1024) continue
      next.push({ name: f.name, content: await f.text() })
    }
    setAttachments((prev) => [...prev, ...next].slice(0, 3))
  }

  return (
    <div
      className={`rounded-card border border-[rgba(12,12,12,0.12)] bg-white transition-all focus-within:border-primary/50 ${
        variant === 'home' ? 'p-3 shadow-card' : 'p-2.5 shadow-soft'
      }`}
    >
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-1 pb-1.5">
          {attachments.map((a) => (
            <span
              key={a.name}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-[#f6f6f6] px-2 py-1 text-[10.5px] text-ink2"
            >
              <Paperclip className="h-2.5 w-2.5" />
              <span className="max-w-[140px] truncate">{a.name}</span>
              <button
                onClick={() => setAttachments((prev) => prev.filter((x) => x.name !== a.name))}
                className="text-ink3 hover:text-red-500"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      <textarea
        ref={taRef}
        rows={1}
        value={value}
        placeholder={placeholder}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            submit()
          }
        }}
        className={`scroll-thin block w-full resize-none bg-transparent px-1.5 outline-none placeholder:text-ink3 ${
          variant === 'home'
            ? 'pt-2 text-[15px] leading-7 text-ink1'
            : 'pt-1.5 text-[13px] leading-6 text-ink1'
        }`}
      />

      <div className="flex items-center gap-1.5 px-0.5 pt-1">
        <div className="relative">
          <button
            onClick={() => {
              setModeOpen((v) => !v)
              setMoreOpen(false)
              setAgentOpen(false)
            }}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-[#f6f6f6] px-2.5 py-1.5 text-[11.5px] font-medium text-ink1 transition-colors hover:bg-[#ececec]"
          >
            {mode === 'build' ? <FlaskConical className="h-3 w-3" /> : <ListChecks className="h-3 w-3" />}
            {mode === 'build' ? 'Build' : 'Plan'}
            <ChevronDown className="h-3 w-3 text-ink3" />
          </button>
          {modeOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setModeOpen(false)} />
              <div className="absolute bottom-full left-0 z-40 mb-2 w-[224px] animate-fade-up rounded-field border border-line bg-white p-1 shadow-lift">
                {[
                  { id: 'build' as const, label: 'Build', desc: '直接动手实现' },
                  { id: 'plan' as const, label: 'Plan', desc: '先出方案，确认后再做' },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      setMode(m.id)
                      setModeOpen(false)
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-[rgba(12,12,12,0.05)]"
                  >
                    <span className="w-3.5">
                      {mode === m.id && <Check className="h-3 w-3 text-primary" />}
                    </span>
                    <span>
                      <span className="block text-[12px] font-medium text-ink1">{m.label}</span>
                      <span className="block text-[10.5px] text-ink3">{m.desc}</span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => {
              setMoreOpen((v) => !v)
              setModeOpen(false)
              setAgentOpen(false)
            }}
            className={`grid h-[27px] w-[27px] place-items-center rounded-full border transition-colors ${
              moreOpen
                ? 'border-primary/40 bg-primaryTint text-primary'
                : 'border-line bg-[#f6f6f6] text-ink2 hover:bg-[#ececec]'
            }`}
            title="更多工具"
          >
            <Plus className={`h-3.5 w-3.5 transition-transform ${moreOpen ? 'rotate-45' : ''}`} />
          </button>
          {moreOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setMoreOpen(false)} />
              <div className="absolute bottom-full left-0 z-40 mb-2 w-[250px] animate-fade-up rounded-field border border-line bg-white p-1 shadow-lift">
                {FLAGS.map((f) => {
                  const on = settings[f.key]
                  return (
                    <button
                      key={f.key}
                      onClick={() => onToggleFlag(f.key)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-[rgba(12,12,12,0.05)]"
                    >
                      <f.icon className={`h-3.5 w-3.5 ${on ? 'text-primary' : 'text-ink3'}`} />
                      <span className="flex-1">
                        <span className="block text-[12px] font-medium text-ink1">{f.label}</span>
                        <span className="block text-[10.5px] text-ink3">{f.desc}</span>
                      </span>
                      <span
                        className={`h-3.5 w-6 rounded-full p-[2px] transition-colors ${
                          on ? 'bg-primary' : 'bg-[rgba(12,12,12,0.16)]'
                        }`}
                      >
                        <span
                          className={`block h-[10px] w-[10px] rounded-full bg-white transition-transform ${
                            on ? 'translate-x-[10px]' : ''
                          }`}
                        />
                      </span>
                    </button>
                  )
                })}
                <div className="my-1 h-px bg-line" />
                <button
                  onClick={() => {
                    onOpenTemplates()
                    setMoreOpen(false)
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12px] text-ink1 transition-colors hover:bg-[rgba(12,12,12,0.05)]"
                >
                  <Layers className="h-3.5 w-3.5 text-ink3" />
                  从模板开始
                </button>
                <button
                  onClick={() => {
                    setMoreOpen(false)
                    fileRef.current?.click()
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12px] text-ink1 transition-colors hover:bg-[rgba(12,12,12,0.05)]"
                >
                  <Paperclip className="h-3.5 w-3.5 text-ink3" />
                  添加附件
                </button>
                <button
                  onClick={() => {
                    setMoreOpen(false)
                    onOpenSettings()
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12px] text-ink1 transition-colors hover:bg-[rgba(12,12,12,0.05)]"
                >
                  <Palette className="h-3.5 w-3.5 text-ink3" />
                  主题与连接器
                </button>
                <div className="mt-1 flex items-center gap-1.5 px-2.5 pb-1.5">
                  {Object.entries(ACCENTS).map(([key, a]) => (
                    <span
                      key={key}
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: a.hex }}
                      title={a.label}
                    />
                  ))}
                  <span className="ml-auto text-[9.5px] text-ink3">主题色</span>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => {
              setAgentOpen((v) => !v)
              setModeOpen(false)
              setMoreOpen(false)
            }}
            className={`grid h-[27px] w-[27px] place-items-center rounded-full border transition-colors ${
              agentOpen
                ? 'border-primary/40 bg-primaryTint text-primary'
                : 'border-line bg-[#f6f6f6] text-ink2 hover:bg-[#ececec]'
            }`}
            title="呼叫指定专家"
          >
            <AtSign className="h-3.5 w-3.5" />
          </button>
          {agentOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setAgentOpen(false)} />
              <div className="absolute bottom-full left-0 z-40 mb-2 max-h-[320px] w-[276px] animate-fade-up overflow-y-auto rounded-field border border-line bg-white p-1 shadow-lift">
                <p className="px-2.5 py-1.5 text-[10px] leading-snug text-ink3">
                  直接点名，该专家会按你的要求单独交付；也可以直接输入 @Alex 做…
                </p>
                {AGENT_ORDER.map((id) => {
                  const a = AGENTS[id]
                  return (
                    <button
                      key={id}
                      onClick={() => {
                        const prefix = value.trim() ? (value.endsWith(' ') ? '' : ' ') : ''
                        setValue(`${value}${prefix}@${a.name} `)
                        setAgentOpen(false)
                        taRef.current?.focus()
                      }}
                      className="flex w-full items-start gap-2 rounded-xl px-2.5 py-1.5 text-left transition-colors hover:bg-[rgba(12,12,12,0.05)]"
                    >
                      <span
                        className="mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full text-[11px]"
                        style={{ background: `linear-gradient(135deg, ${a.from}, ${a.to})` }}
                      >
                        {a.emoji}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[11.5px] font-medium text-ink1">
                          {a.name} · {a.title}
                        </span>
                        <span className="mt-0.5 block truncate text-[10px] text-ink3">
                          {a.specialties.join(' / ')}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </div>

        <span className="ml-1 hidden text-[10px] text-ink3 sm:block">
          {settings.teamMode ? 'Team Mode 已开启' : 'Enter 发送'}
        </span>

        <input
          ref={fileRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => void addFiles(e.target.files)}
        />

        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={() => fileRef.current?.click()}
            className="grid h-7 w-7 place-items-center rounded-full text-ink3 transition-colors hover:bg-[rgba(12,12,12,0.06)] hover:text-ink1"
            title="添加附件"
          >
            <Paperclip className="h-3.5 w-3.5" />
          </button>
          {running && (
            <button
              onClick={onStop}
              className="inline-flex h-7 items-center gap-1 rounded-full border border-amber-500/40 bg-amber-50 px-2.5 text-[11px] font-medium text-amber-700 transition-colors hover:bg-amber-100"
              title="停止当前生成"
            >
              <Square className="h-2.5 w-2.5 fill-current" />
              停止
            </button>
          )}
          <button
            onClick={submit}
            disabled={!value.trim()}
            className="inline-flex h-7 items-center gap-1 rounded-full bg-primary px-3 text-[11.5px] font-medium text-white transition-all hover:brightness-110 disabled:bg-[rgba(12,12,12,0.12)] disabled:text-ink3"
            title={running ? '加入队列，当前任务结束后执行' : '发送'}
          >
            {running ? '排队' : '开始'}
            <ArrowUp className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  )
}
