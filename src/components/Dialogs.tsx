import {
  AlertTriangle,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Plug,
  Rocket,
  Settings2,
  Share2,
  Users,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { AGENTS, AGENT_ORDER } from '../agent/roster'
import type { IssueState, Workspace } from '../hooks/useWorkspace'
import { downloadText } from '../lib/utils'
import { ACCENTS, DEFAULT_SETTINGS, type AppSettings } from '../types'
import AgentAvatar from './AgentAvatar'

function Modal({
  title,
  subtitle,
  icon: Icon,
  onClose,
  children,
  footer,
  width = 480,
}: {
  title: string
  subtitle?: string
  icon: typeof Rocket
  onClose: () => void
  children: React.ReactNode
  footer?: React.ReactNode
  width?: number
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className="w-full animate-fade-up overflow-hidden rounded-card border border-line bg-white shadow-lift"
        style={{ maxWidth: width }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-line px-5 py-4">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-primaryTint text-primary">
            <Icon className="h-4 w-4" />
          </span>
          <div className="flex-1">
            <h2 className="text-[14px] font-semibold text-ink1">{title}</h2>
            {subtitle && <p className="text-[11px] text-ink3">{subtitle}</p>}
          </div>
          <button className="btn-icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-line bg-[#fafafa] px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

export function PublishDialog({ ws, onClose }: { ws: Workspace; onClose: () => void }) {
  const project = ws.activeProject
  const [copied, setCopied] = useState(false)
  if (!project) return null
  const live = project.publishedAt
  const url = `${window.location.origin}${window.location.pathname}#/p/${project.id}`

  return (
    <Modal
      title={live ? '已发布' : '发布你的项目'}
      subtitle="发布后得到一个可公开访问的地址，访客看到的是成品页面"
      icon={Rocket}
      onClose={onClose}
      footer={
        live ? (
          <>
            <button className="btn-outline h-8 text-[12px]" onClick={() => void ws.unpublish()}>
              下架
            </button>
            <button className="btn-primary h-8 text-[12px]" onClick={() => void ws.publish()}>
              更新线上版本
            </button>
          </>
        ) : (
          <>
            <button className="btn-outline h-8 text-[12px]" onClick={onClose}>
              取消
            </button>
            <button
              className="btn-primary h-8 text-[12px]"
              onClick={() => void ws.publish()}
              disabled={!ws.versions.length}
            >
              发布
            </button>
          </>
        )
      }
    >
      <div className="space-y-3">
        <div className="rounded-field border border-line bg-[#fafafa] px-3 py-2.5">
          <p className="mb-1 flex items-center gap-1.5 text-[10.5px] font-medium text-ink3">
            <Globe className="h-3 w-3" />
            访问地址
          </p>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-ink1">{url}</code>
            {live && (
              <>
                <button
                  className="btn-icon h-7 w-7"
                  onClick={() => {
                    void navigator.clipboard.writeText(url)
                    setCopied(true)
                    setTimeout(() => setCopied(false), 1500)
                  }}
                  title="复制"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                </button>
                <a
                  className="btn-icon h-7 w-7"
                  href={`#/p/${project.id}`}
                  target="_blank"
                  rel="noreferrer"
                  title="打开"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11.5px] text-ink2">
          <span
            className={`h-2 w-2 rounded-full ${live ? 'bg-emerald-500' : 'bg-[rgba(12,12,12,0.2)]'}`}
          />
          {live
            ? `线上版本 v${ws.versions.find((v) => v.id === project.publishedVersionId)?.index ?? 1} · 编辑不会自动同步，需点「更新线上版本」`
            : '尚未发布 · 发布后编辑仍只留在编辑器里'}
        </div>

        <p className="text-[11px] leading-relaxed text-ink3">
          发布前建议在预览里跑一遍主流程，确认按钮、表单与移动端布局都正常。
        </p>
      </div>
    </Modal>
  )
}

export function ShareDialog({ ws, onClose }: { ws: Workspace; onClose: () => void }) {
  const project = ws.activeProject
  const [mode, setMode] = useState<'private' | 'link' | 'edit'>('link')
  const [copied, setCopied] = useState(false)
  if (!project) return null
  const url = `${window.location.origin}${window.location.pathname}#/project/${project.id}`
  const html = ws.previewHtml

  return (
    <Modal
      title="分享项目"
      subtitle="让别人打开项目本身，或导出可直接运行的成品"
      icon={Share2}
      onClose={onClose}
    >
      <div className="space-y-3">
        <div>
          <p className="mb-1.5 text-[11px] font-medium text-ink2">项目链接</p>
          <div className="flex items-center gap-2 rounded-field border border-line bg-[#fafafa] px-3 py-2">
            <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-ink1">{url}</code>
            <button
              className="btn-icon h-7 w-7"
              onClick={() => {
                void navigator.clipboard.writeText(url)
                setCopied(true)
                setTimeout(() => setCopied(false), 1500)
              }}
            >
              {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
            </button>
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[11px] font-medium text-ink2">访问权限</p>
          <div className="space-y-1">
            {[
              { id: 'private' as const, label: '仅自己可见', desc: '只有你能打开这个项目' },
              { id: 'link' as const, label: '获得链接的人可查看', desc: '任何拿到链接的人都能预览' },
              { id: 'edit' as const, label: '获得链接的人可编辑', desc: '协作者可以继续发起修改' },
            ].map((o) => (
              <button
                key={o.id}
                onClick={() => setMode(o.id)}
                className={`flex w-full items-center gap-2.5 rounded-field border px-3 py-2 text-left transition-colors ${
                  mode === o.id ? 'border-primary/40 bg-primaryTint' : 'border-line hover:bg-[#fafafa]'
                }`}
              >
                <span className="w-3.5">
                  {mode === o.id && <Check className="h-3 w-3 text-primary" />}
                </span>
                <span>
                  <span className="block text-[12px] font-medium text-ink1">{o.label}</span>
                  <span className="block text-[10.5px] text-ink3">{o.desc}</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <button
          className="btn-outline w-full text-[12px]"
          disabled={!html}
          onClick={() => html && downloadText(`${project.name}.html`, html)}
        >
          <Download className="h-3.5 w-3.5" />
          导出为单文件 HTML
        </button>
      </div>
    </Modal>
  )
}

export function SettingsDialog({ ws, onClose }: { ws: Workspace; onClose: () => void }) {
  const [tab, setTab] = useState<'model' | 'team' | 'theme' | 'connectors'>('model')
  const [form, setForm] = useState<AppSettings>({ ...ws.settings })

  const save = (patch: Partial<AppSettings>) => {
    const next = { ...form, ...patch }
    setForm(next)
    void ws.saveSettings(next)
  }

  const presets = [
    { name: '火山方舟 · 豆包', baseUrl: 'https://ark.cn-beijing.volces.com/api/v3', model: 'doubao-seed-1-6-250615' },
    { name: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
    { name: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
    { name: '通义千问', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
    { name: '本地 Ollama', baseUrl: 'http://localhost:11434/v1', model: 'qwen2.5-coder' },
  ]

  const tabs = [
    { id: 'model' as const, label: '模型', icon: Settings2 },
    { id: 'team' as const, label: '团队', icon: Users },
    { id: 'theme' as const, label: '主题', icon: Globe },
    { id: 'connectors' as const, label: '连接器', icon: Plug },
  ]

  return (
    <Modal
      title="设置"
      subtitle="模型、团队模式、主题与外部集成"
      icon={Settings2}
      onClose={onClose}
      width={560}
      footer={
        <button className="btn-primary h-8 text-[12px]" onClick={onClose}>
          完成
        </button>
      }
    >
      <div className="mb-4 flex gap-1 rounded-full bg-[#f2f2f2] p-0.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-2 py-1.5 text-[11.5px] font-medium transition-colors ${
              tab === t.id ? 'bg-white text-ink1 shadow-soft' : 'text-ink2'
            }`}
          >
            <t.icon className="h-3 w-3" />
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'model' && (
        <div className="space-y-3.5">
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-ink2">快速预设</label>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((p) => (
                <button
                  key={p.name}
                  onClick={() =>
                    save({ llm: { ...form.llm, baseUrl: p.baseUrl, model: p.model } })
                  }
                  className={`rounded-full border px-2.5 py-1.5 text-[11px] transition-colors ${
                    form.llm.baseUrl === p.baseUrl
                      ? 'border-primary/40 bg-primaryTint text-primary'
                      : 'border-line text-ink2 hover:bg-[#fafafa]'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-ink2">Base URL</label>
            <input
              className="field font-mono text-[11.5px]"
              value={form.llm.baseUrl}
              onChange={(e) => setForm({ ...form, llm: { ...form.llm, baseUrl: e.target.value } })}
              onBlur={() => save({})}
              spellCheck={false}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-ink2">API Key</label>
            <input
              className="field font-mono text-[11.5px]"
              type="password"
              value={form.llm.apiKey}
              placeholder="sk-..."
              onChange={(e) => setForm({ ...form, llm: { ...form.llm, apiKey: e.target.value } })}
              onBlur={() => save({})}
              spellCheck={false}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-ink2">模型名称</label>
            <input
              className="field font-mono text-[11.5px]"
              value={form.llm.model}
              onChange={(e) => setForm({ ...form, llm: { ...form.llm, model: e.target.value } })}
              onBlur={() => save({})}
              spellCheck={false}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-ink2">图片模型（可选）</label>
            <input
              className="field font-mono text-[11.5px]"
              value={form.imageModel ?? ''}
              placeholder="doubao-seedream-3-0-t2i-250415"
              onChange={(e) => setForm({ ...form, imageModel: e.target.value })}
              onBlur={() => save({})}
              spellCheck={false}
            />
            <p className="mt-1 text-[10px] leading-relaxed text-ink3">
              文生图与视频分镜图会调用图片接口；留空则用本地程序化画面。Base URL 与 Key 复用上方配置。
            </p>
          </div>
          <p className="rounded-field bg-[#fafafa] px-3 py-2 text-[10.5px] leading-relaxed text-ink3">
            Key 只保存在浏览器的 IndexedDB 中，不会上传。留空且地址是 localhost 时会直连本地 Ollama / LM Studio；其他地址需要填 Key。
            <br />
            本地 Ollama：先执行 <code>ollama serve</code> 和 <code>ollama pull qwen2.5-coder</code>，模型名与上方保持一致；若浏览器拦截跨域，用 <code>OLLAMA_ORIGINS=* ollama serve</code> 启动。
          </p>
        </div>
      )}

      {tab === 'team' && (
        <div className="space-y-3">
          {[
            { key: 'teamMode' as const, label: '团队模式', desc: 'Mike 会拉上 Emma、Bob 一起确认范围与结构' },
            { key: 'deepResearch' as const, label: '深度调研', desc: '让 Iris 先做一轮需求与竞品检索' },
            { key: 'raceMode' as const, label: '并行赛马', desc: '同一需求生成多套方案供你挑选' },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => save({ [f.key]: !form[f.key] } as Partial<AppSettings>)}
              className="flex w-full items-center gap-3 rounded-field border border-line px-3 py-2.5 text-left transition-colors hover:bg-[#fafafa]"
            >
              <span className="flex-1">
                <span className="block text-[12px] font-medium text-ink1">{f.label}</span>
                <span className="block text-[10.5px] text-ink3">{f.desc}</span>
              </span>
              <span
                className={`h-4 w-7 rounded-full p-[2px] transition-colors ${
                  form[f.key] ? 'bg-primary' : 'bg-[rgba(12,12,12,0.16)]'
                }`}
              >
                <span
                  className={`block h-3 w-3 rounded-full bg-white transition-transform ${
                    form[f.key] ? 'translate-x-3' : ''
                  }`}
                />
              </span>
            </button>
          ))}
          <div>
            <p className="mb-1.5 text-[11px] font-medium text-ink2">你的 AI 团队</p>
            <div className="grid grid-cols-2 gap-1.5">
              {AGENT_ORDER.map((id) => {
                const a = AGENTS[id]
                return (
                  <div key={id} className="flex items-center gap-2 rounded-field border border-line px-2 py-1.5">
                    <AgentAvatar id={id} size={22} />
                    <span className="min-w-0">
                      <span className="block truncate text-[11px] font-medium text-ink1">{a.name}</span>
                      <span className="block truncate text-[9.5px] text-ink3">{a.role}</span>
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'theme' && (
        <div className="space-y-3">
          <p className="text-[11px] text-ink2">选择一个主题色，会应用到按钮、选中态与高亮。</p>
          <div className="grid grid-cols-5 gap-2">
            {Object.entries(ACCENTS).map(([key, a]) => (
              <button
                key={key}
                onClick={() => save({ accent: key })}
                className={`flex flex-col items-center gap-1.5 rounded-field border px-2 py-2.5 transition-colors ${
                  form.accent === key ? 'border-primary/40 bg-primaryTint' : 'border-line hover:bg-[#fafafa]'
                }`}
              >
                <span className="h-5 w-5 rounded-full" style={{ background: a.hex }} />
                <span className="text-[10px] text-ink2">{a.label}</span>
              </button>
            ))}
          </div>
          <div className="rounded-field bg-[#fafafa] px-3 py-2 text-[10.5px] text-ink3">
            当前积分：
            <strong className="text-ink1">{ws.settings.credits}</strong> · 每次生成消耗 1 点
          </div>
        </div>
      )}

      {tab === 'connectors' && (
        <div className="space-y-1.5">
          {[
            { id: 'github', name: 'GitHub', desc: '连接仓库，把产物提交到版本控制' },
            { id: 'supabase', name: 'Supabase', desc: '接入数据库与鉴权' },
            { id: 'stripe', name: 'Stripe', desc: '接入支付与订阅' },
            { id: 'figma', name: 'Figma', desc: '导入设计稿作为参考' },
          ].map((c) => (
            <button
              key={c.id}
              onClick={() =>
                save({ connectors: { ...form.connectors, [c.id]: !form.connectors[c.id] } })
              }
              className="flex w-full items-center gap-3 rounded-field border border-line px-3 py-2.5 text-left transition-colors hover:bg-[#fafafa]"
            >
              <span className="grid h-7 w-7 place-items-center rounded-full bg-[#f2f2f2] text-[11px] font-semibold text-ink2">
                {c.name[0]}
              </span>
              <span className="flex-1">
                <span className="block text-[12px] font-medium text-ink1">{c.name}</span>
                <span className="block text-[10.5px] text-ink3">{c.desc}</span>
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  form.connectors[c.id]
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-[rgba(12,12,12,0.05)] text-ink3'
                }`}
              >
                {form.connectors[c.id] ? '已连接' : '未连接'}
              </span>
            </button>
          ))}
        </div>
      )}
    </Modal>
  )
}

export function IssueToast({
  issue,
  onResolve,
  onDismiss,
  onDetails,
}: {
  issue: IssueState
  onResolve: () => void
  onDismiss: () => void
  onDetails: () => void
}) {
  return (
    <div className="fixed bottom-4 left-4 z-40 w-[320px] animate-fade-up overflow-hidden rounded-field border border-red-500/25 bg-white shadow-lift">
      <div className="flex items-start gap-2 px-3 py-2.5">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-none text-red-500" />
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-medium text-ink1">生成遇到问题</p>
          <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-ink2">{issue.title}</p>
        </div>
        <button className="text-ink3 hover:text-ink1" onClick={onDismiss}>
          <X className="h-3 w-3" />
        </button>
      </div>
      <div className="flex items-center gap-1 border-t border-line bg-[#fafafa] px-2.5 py-1.5">
        <button
          className="rounded-full bg-primary px-2.5 py-1 text-[10.5px] font-medium text-white"
          onClick={onResolve}
        >
          Resolve
        </button>
        <button
          className="inline-flex items-center gap-0.5 rounded-full px-2 py-1 text-[10.5px] text-ink2 hover:bg-white"
          onClick={onDetails}
        >
          查看详情
          <ChevronDown className="h-2.5 w-2.5" />
        </button>
      </div>
    </div>
  )
}

export { DEFAULT_SETTINGS }
