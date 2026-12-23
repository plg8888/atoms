import { ArrowUpRight, GitCommitHorizontal, RotateCcw } from 'lucide-react'
import type { Version } from '../types'
import { formatRelative } from '../lib/utils'

export default function VersionCard({
  version,
  active,
  onView,
  onRestore,
}: {
  version: Version
  active: boolean
  onView: () => void
  onRestore: () => void
}) {
  const lines = version.files.reduce((n, f) => n + f.content.split('\n').length, 0)

  return (
    <div
      className={`mt-2.5 overflow-hidden rounded-field border transition-colors ${
        active ? 'border-primary/40 bg-primaryTint' : 'border-line bg-[#fafafa]'
      }`}
    >
      <button onClick={onView} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left">
        <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-white text-primary shadow-soft">
          <GitCommitHorizontal className="h-3.5 w-3.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-1.5">
            <span className="text-[12.5px] font-semibold text-ink1">Version {version.index}</span>
            <span className="truncate text-[12px] text-ink2">{version.name}</span>
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] text-ink3">
            <span>{version.files.length} 文件</span>
            <span>·</span>
            <span>{lines} 行</span>
            <span>·</span>
            <span>{formatRelative(version.createdAt)}</span>
          </span>
        </span>
        <ArrowUpRight className="h-3.5 w-3.5 flex-none text-ink3" />
      </button>
      <div className="flex items-center gap-1 border-t border-line bg-white/60 px-2.5 py-1.5">
        {active ? (
          <span className="px-1 text-[10.5px] font-medium text-primary">当前查看中</span>
        ) : (
          <button
            onClick={onRestore}
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] text-ink2 transition-colors hover:bg-[rgba(12,12,12,0.06)] hover:text-ink1"
          >
            <RotateCcw className="h-2.5 w-2.5" />
            回退到此版本
          </button>
        )}
      </div>
    </div>
  )
}
