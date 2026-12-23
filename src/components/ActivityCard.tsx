import {
  Check,
  ChevronRight,
  Eye,
  FileCode2,
  FileText,
  Image as ImageIcon,
  ListChecks,
  Loader2,
  Rocket,
  Search,
  Terminal,
} from 'lucide-react'
import { useState } from 'react'
import type { ActivityStep, AgentActivity, ToolKind } from '../types'

const TOOL_ICON: Record<ToolKind, typeof FileText> = {
  read: FileText,
  write: FileCode2,
  run: Terminal,
  review: Eye,
  image: ImageIcon,
  research: Search,
  plan: ListChecks,
  publish: Rocket,
}

function StepRow({ step }: { step: ActivityStep }) {
  const Icon = step.tool ? TOOL_ICON[step.tool.kind] : null
  return (
    <div className="flex items-start gap-2 py-[3px]">
      <span className="mt-[2px] grid h-4 w-4 flex-none place-items-center rounded-full border border-line bg-white">
        {step.status === 'running' ? (
          <Loader2 className="h-2.5 w-2.5 animate-spin text-primary" />
        ) : (
          <Check className="h-2.5 w-2.5 text-emerald-600" strokeWidth={3} />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11.5px] leading-[1.55] text-ink2">{step.narration}</p>
        {step.tool && (
          <span className="mt-1 inline-flex items-center gap-1 rounded-md border border-line bg-white px-1.5 py-[2px] text-[10px] text-ink3">
            {Icon && <Icon className="h-2.5 w-2.5" />}
            {step.tool.label}
            {step.tool.target && <span className="font-mono">· {step.tool.target}</span>}
          </span>
        )}
      </div>
    </div>
  )
}

export default function ActivityCard({
  activity,
  defaultOpen = false,
}: {
  activity: AgentActivity
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  const steps = activity.steps
  const runningStep = steps.find((s) => s.status === 'running')
  const done = steps.length > 0 && !runningStep

  if (!steps.length) {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-full border border-line bg-[#fafafa] px-2.5 py-1.5 text-[11px] text-ink3">
        <Loader2 className="h-2.5 w-2.5 animate-spin text-primary" />
        正在处理…
      </div>
    )
  }

  return (
    <div className="w-full">
      <button
        onClick={() => setOpen((v) => !v)}
        className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-[#fafafa] px-2.5 py-1.5 text-[11px] text-ink2 transition-colors hover:bg-[rgba(12,12,12,0.05)]"
      >
        <ChevronRight className={`h-3 w-3 transition-transform ${open ? 'rotate-90' : ''}`} />
        {runningStep ? (
          <>
            <Loader2 className="h-2.5 w-2.5 animate-spin text-primary" />
            <span className="truncate">{runningStep.narration}</span>
          </>
        ) : (
          <span>处理了 {steps.length} 个步骤</span>
        )}
        {done && <span className="text-ink3">· 已完成</span>}
      </button>

      {open && (
        <div className="mt-1.5 animate-fade-in rounded-field border border-line bg-white px-2.5 py-2 shadow-soft">
          {steps.map((s) => (
            <StepRow key={s.id} step={s} />
          ))}
        </div>
      )}
    </div>
  )
}
