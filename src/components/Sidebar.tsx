import {
  BarChart3,
  Clapperboard,
  Compass,
  Clock3,
  FolderOpen,
  Home,
  Layers,
  Settings2,
  Sparkles,
  Zap,
} from 'lucide-react'
import { isConfigured } from '../agent/llm'
import type { Workspace } from '../hooks/useWorkspace'
import { formatRelative } from '../lib/utils'

const NAV = [
  { id: 'app', label: '首页', icon: Home, path: '/app' },
  { id: 'projects', label: '项目', icon: FolderOpen, path: '/projects' },
  { id: 'templates', label: '模板', icon: Layers, path: '/templates' },
  { id: 'create', label: '创作台', icon: Clapperboard, path: '/create' },
  { id: 'discover', label: '发现', icon: Compass, path: '/discover' },
  { id: 'automations', label: '自动化', icon: Clock3, path: '/automations' },
  { id: 'analytics', label: '分析', icon: BarChart3, path: '/analytics' },
]

export default function Sidebar({
  ws,
  current,
  onNew,
}: {
  ws: Workspace
  current: string
  onNew: () => void
}) {
  const connected = isConfigured(ws.settings.llm)

  return (
    <aside className="relative z-20 flex h-full w-[248px] flex-none flex-col border-r border-line bg-white">
      <div className="flex items-center gap-2 px-4 pb-3 pt-4">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-white shadow-soft">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
            <circle cx="12" cy="12" r="3.2" fill="currentColor" />
            <ellipse cx="12" cy="12" rx="9" ry="3.9" stroke="currentColor" strokeWidth="1.4" opacity=".8" />
            <ellipse cx="12" cy="12" rx="9" ry="3.9" stroke="currentColor" strokeWidth="1.4" opacity=".55" transform="rotate(60 12 12)" />
            <ellipse cx="12" cy="12" rx="9" ry="3.9" stroke="currentColor" strokeWidth="1.4" opacity=".4" transform="rotate(120 12 12)" />
          </svg>
        </span>
        <div className="min-w-0">
          <div className="text-[14px] font-semibold tracking-tight text-ink1">Atoms</div>
          <div className="truncate text-[10px] text-ink3">个人工作区</div>
        </div>
      </div>

      <div className="px-3">
        <button className="btn-primary h-9 w-full text-[12.5px]" onClick={onNew}>
          <Sparkles className="h-3.5 w-3.5" />
          新建项目
        </button>
      </div>

      <nav className="mt-4 space-y-0.5 px-2.5">
        {NAV.map((n) => (
          <button
            key={n.id}
            onClick={() => ws.navigate(n.path)}
            className={`nav-item ${current === n.id ? 'nav-item-active' : 'nav-item-idle'}`}
          >
            <n.icon className="h-4 w-4" />
            {n.label}
          </button>
        ))}
      </nav>

      <div className="mt-5 flex min-h-0 flex-1 flex-col">
        <div className="px-4 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink3">
          最近项目
        </div>
        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2">
          {ws.projects.length === 0 && (
            <p className="px-2 py-4 text-[11.5px] leading-relaxed text-ink3">
              还没有项目
              <br />
              描述一个想法就能开始
            </p>
          )}
          {ws.projects.slice(0, 12).map((p) => (
            <button
              key={p.id}
              onClick={() => ws.navigate(`/project/${p.id}`)}
              className={`nav-item mb-0.5 ${current === `project:${p.id}` ? 'nav-item-active' : 'nav-item-idle'}`}
            >
              <span className="grid h-4 w-4 flex-none place-items-center rounded-[5px] bg-[rgba(12,12,12,0.06)] text-[8px] font-bold text-ink2">
                {p.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1 truncate text-left">{p.name}</span>
              <span className="flex-none text-[9px] text-ink3">{formatRelative(p.updatedAt)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-2.5">
        <div className="mb-1.5 flex items-center gap-1.5 rounded-full bg-primaryTint px-2.5 py-1.5">
          <Zap className="h-3 w-3 text-primary" />
          <span className="text-[11px] font-medium text-primary">剩余积分</span>
          <span className="ml-auto font-mono text-[11px] font-semibold text-primary">
            {ws.settings.credits}
          </span>
        </div>
        <button
          onClick={() => ws.setSettingsOpen(true)}
          className="flex w-full items-center gap-2 rounded-full px-2.5 py-1.5 text-left transition-colors hover:bg-[rgba(12,12,12,0.05)]"
        >
          <span
            className={`h-1.5 w-1.5 flex-none rounded-full ${connected ? 'bg-emerald-500' : 'bg-amber-500'}`}
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[11px] font-medium text-ink1">
              {connected ? ws.settings.llm.model : '内置模板引擎'}
            </span>
            <span className="block truncate text-[9.5px] text-ink3">
              {connected ? '已连接模型' : '未配置 API Key'}
            </span>
          </span>
          <Settings2 className="h-3 w-3 flex-none text-ink3" />
        </button>
      </div>
    </aside>
  )
}
