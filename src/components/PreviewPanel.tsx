import {
  Code2,
  Download,
  ExternalLink,
  Eye,
  Loader2,
  Monitor,
  RefreshCw,
  Rocket,
  Share2,
  Smartphone,
  Sparkles,
} from 'lucide-react'
import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import type { Workspace } from '../hooks/useWorkspace'
import { downloadText } from '../lib/utils'
import { scopeHtml } from '../lib/scope'
import { ENTRY_PATH } from '../types'

type Tab = 'preview' | 'code' | 'create'

const CreateStudio = lazy(() => import('../studio/create'))

function CodeView({ ws }: { ws: Workspace }) {
  const files = ws.activeVersion?.files ?? []
  const [selected, setSelected] = useState(ENTRY_PATH)

  useEffect(() => {
    if (files.length && !files.some((f) => f.path === selected)) setSelected(files[0].path)
  }, [files, selected])

  const file = files.find((f) => f.path === selected) ?? files[0]
  const lines = useMemo(() => (file ? file.content.split('\n') : []), [file])

  if (!file) {
    return (
      <div className="grid h-full place-items-center rounded-card border border-line bg-white text-[12.5px] text-ink3">
        还没有代码产物
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-card border border-line bg-white">
      <div className="flex flex-none items-center gap-1 border-b border-line px-2.5 py-2">
        {files.map((f) => (
          <button
            key={f.path}
            onClick={() => setSelected(f.path)}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] transition-colors ${
              f.path === selected
                ? 'bg-[rgba(12,12,12,0.07)] text-ink1'
                : 'text-ink3 hover:bg-[rgba(12,12,12,0.04)]'
            }`}
          >
            <Code2 className="h-3 w-3" />
            {f.path}
          </button>
        ))}
        <span className="ml-auto pr-1 font-mono text-[10px] text-ink3">{lines.length} 行</span>
      </div>
      <div className="scroll-thin min-h-0 flex-1 overflow-auto">
        <table className="w-full border-collapse font-mono text-[11.5px] leading-[1.75]">
          <tbody>
            {lines.map((line, i) => (
              <tr key={i} className="hover:bg-[#fafafa]">
                <td className="w-10 select-none border-r border-line px-2 text-right align-top text-ink3/60">
                  {i + 1}
                </td>
                <td className="whitespace-pre px-3 text-ink1/85">{line || '\u00a0'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function PreviewPanel({
  ws,
  onPublish,
  onShare,
}: {
  ws: Workspace
  onPublish: () => void
  onShare: () => void
}) {
  const [tab, setTab] = useState<Tab>('preview')
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop')
  const [nonce, setNonce] = useState(0)

  const html = ws.previewHtml
  const scoped = useMemo(
    () => (html ? scopeHtml(html, ws.activeId ?? 'draft') : ''),
    [html, ws.activeId],
  )
  const streaming = ws.messages.some((m) => m.status === 'streaming')

  useEffect(() => {
    if (html && tab !== 'create') setTab('preview')
    // 只在产物更新时自动回到预览；用户主动停留在创作页时不打断
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [html])

  const openInNewTab = () => {
    if (!html) return
    const blob = new Blob([scoped], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }

  return (
    <section className="flex min-w-0 flex-1 flex-col bg-canvas">
      <header className="flex flex-none items-center gap-2 border-b border-line bg-white px-3 py-2">
        <div className="flex rounded-full bg-[#f0f0f0] p-0.5">
          <button
            onClick={() => setTab('preview')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-medium transition-colors ${
              tab === 'preview' ? 'bg-white text-ink1 shadow-soft' : 'text-ink2'
            }`}
          >
            <Eye className="h-3 w-3" />
            预览
          </button>
          <button
            onClick={() => setTab('code')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-medium transition-colors ${
              tab === 'code' ? 'bg-white text-ink1 shadow-soft' : 'text-ink2'
            }`}
          >
            <Code2 className="h-3 w-3" />
            代码
          </button>
          <button
            onClick={() => setTab('create')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-medium transition-colors ${
              tab === 'create' ? 'bg-white text-ink1 shadow-soft' : 'text-ink2'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            创作
          </button>
        </div>

        {streaming && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primaryTint px-2 py-1 text-[10.5px] font-medium text-primary">
            <Loader2 className="h-2.5 w-2.5 animate-spin" />
            实时预览
          </span>
        )}

        {ws.activeProject?.publishedAt && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10.5px] font-medium text-emerald-700">
            <Rocket className="h-2.5 w-2.5" />
            已发布
          </span>
        )}

        <div className={`ml-auto items-center gap-1.5 ${tab === 'create' ? 'hidden' : 'flex'}`}>
          {ws.versions.length > 0 && (
            <select
              value={ws.activeVersionId ?? ''}
              onChange={(e) => ws.selectVersion(e.target.value)}
              title="切换版本"
              className="h-7 max-w-[150px] rounded-full border border-line bg-white px-2.5 font-mono text-[10.5px] text-ink2 outline-none"
            >
              {ws.versions.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.index} · {v.name.slice(0, 12)}
                </option>
              ))}
            </select>
          )}

          {tab === 'preview' && (
            <div className="flex rounded-full bg-[#f0f0f0] p-0.5">
              <button
                onClick={() => setDevice('desktop')}
                className={`grid h-6 w-7 place-items-center rounded-full transition-colors ${
                  device === 'desktop' ? 'bg-white text-ink1 shadow-soft' : 'text-ink3'
                }`}
                title="桌面"
              >
                <Monitor className="h-3 w-3" />
              </button>
              <button
                onClick={() => setDevice('mobile')}
                className={`grid h-6 w-7 place-items-center rounded-full transition-colors ${
                  device === 'mobile' ? 'bg-white text-ink1 shadow-soft' : 'text-ink3'
                }`}
                title="手机"
              >
                <Smartphone className="h-3 w-3" />
              </button>
            </div>
          )}

          <button className="btn-icon" onClick={() => setNonce((n) => n + 1)} title="刷新">
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          <button className="btn-icon" onClick={openInNewTab} disabled={!html} title="新标签打开">
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
          <button
            className="btn-icon"
            onClick={() => html && downloadText('index.html', html)}
            disabled={!html}
            title="导出 HTML"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
          <button className="btn-icon" onClick={onShare} title="分享">
            <Share2 className="h-3.5 w-3.5" />
          </button>
          <button
            className="inline-flex h-7 items-center gap-1 rounded-full bg-primary px-3 text-[11.5px] font-medium text-white transition-all hover:brightness-110 disabled:bg-[rgba(12,12,12,0.12)] disabled:text-ink3"
            onClick={onPublish}
            disabled={!html}
          >
            <Rocket className="h-3 w-3" />
            Publish
          </button>
        </div>
      </header>

      <div className={tab === 'create' ? 'min-h-0 flex-1' : 'min-h-0 flex-1 p-3'}>
        {tab === 'create' ? (
          <Suspense
            fallback={
              <div className="grid h-full place-items-center bg-[#08090d] text-[12px] text-white/40">
                正在加载创作台…
              </div>
            }
          >
            <CreateStudio embedded />
          </Suspense>
        ) : tab === 'code' ? (
          <CodeView ws={ws} />
        ) : html ? (
          <div
            className={`mx-auto h-full overflow-hidden rounded-card border border-line bg-white shadow-card transition-all ${
              device === 'mobile' ? 'max-w-[390px]' : 'w-full'
            }`}
          >
            <iframe
              key={`${ws.activeVersionId}-${nonce}`}
              title="应用预览"
              srcDoc={scoped}
              sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-downloads"
              className="h-full w-full border-0 bg-white"
            />
          </div>
        ) : (
          <div className="grid h-full place-items-center rounded-card border border-dashed border-[rgba(12,12,12,0.14)] bg-white/60">
            <div className="flex flex-col items-center gap-2 text-center">
              <div className="grid h-11 w-11 place-items-center rounded-full bg-[#f2f2f2]">
                <Eye className="h-4 w-4 text-ink3" />
              </div>
              <p className="text-[12.5px] text-ink2">应用会在这里实时呈现</p>
              <p className="text-[11px] text-ink3">在左侧描述你的想法即可生成</p>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
