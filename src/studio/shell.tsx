import { ArrowLeft, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'

/* ------------------------------------------------------------------ */
/* 三个演示页共用的外壳                                                  */
/* ------------------------------------------------------------------ */

export default function StudioShell({
  badge,
  title,
  subtitle,
  accent = '#4267ff',
  onExit,
  aside,
  children,
}: {
  badge: string
  title: string
  subtitle: string
  accent?: string
  onExit: () => void
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="h-full overflow-y-auto bg-[#0d0d10] text-white">
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 0%, rgba(255,255,255,0.5) 0.5px, transparent 0.5px), radial-gradient(circle at 80% 100%, rgba(255,255,255,0.4) 0.5px, transparent 0.5px)',
          backgroundSize: '26px 26px',
        }}
      />
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0d0d10]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-3 px-4 lg:px-6">
          <button
            onClick={onExit}
            className="flex h-8 items-center gap-1.5 rounded-full border border-white/15 px-3 text-[12px] text-white/80 transition-colors hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回首页
          </button>
          <div className="ml-1 flex min-w-0 items-center gap-2">
            <span
              className="grid h-6 w-6 flex-none place-items-center rounded-full text-[11px] font-semibold"
              style={{ background: `${accent}26`, color: accent }}
            >
              A
            </span>
            <span className="truncate text-[13px] font-medium">{badge}</span>
          </div>
          {aside && <div className="ml-auto hidden items-center gap-2 sm:flex">{aside}</div>}
        </div>
      </header>

      <div className="relative mx-auto max-w-[1280px] px-4 pb-20 pt-8 lg:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-medium"
              style={{ background: `${accent}1f`, color: accent }}
            >
              <Sparkles className="h-3 w-3" />
              本地生成引擎 · 无需任何密钥
            </span>
            <h1 className="mt-3 text-[30px] font-medium leading-[1.1] tracking-[-0.03em] sm:text-[42px]">{title}</h1>
            <p className="mt-2 max-w-[640px] text-[12.5px] leading-relaxed text-white/50">{subtitle}</p>
          </div>
        </div>
        <div className="mt-7">{children}</div>
      </div>
    </div>
  )
}
