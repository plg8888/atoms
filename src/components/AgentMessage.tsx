import { AlertTriangle, Copy, FileCode2, Info, ThumbsDown, ThumbsUp, Undo2 } from 'lucide-react'
import { AGENTS } from '../agent/roster'
import type { Message, Version } from '../types'
import ActivityCard from './ActivityCard'
import AgentAvatar from './AgentAvatar'
import VersionCard from './VersionCard'

function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return (
    <p className="whitespace-pre-wrap text-[12.5px] leading-[1.75] text-ink1/85">
      {parts.map((p, i) =>
        p.startsWith('**') && p.endsWith('**') ? (
          <strong key={i} className="font-semibold text-ink1">
            {p.slice(2, -2)}
          </strong>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </p>
  )
}

export default function AgentMessageItem({
  message,
  version,
  onViewVersion,
  onRestoreVersion,
  onFeedback,
  onRevert,
}: {
  message: Message
  version?: Version
  onViewVersion: (id: string) => void
  onRestoreVersion: (id: string) => void
  onFeedback: (id: string, value: 'up' | 'down') => void
  onRevert: (id: string) => void
}) {
  const agent = AGENTS[message.agentId ?? 'mike']
  const streaming = message.status === 'streaming'
  const writing = message.files?.[0]
  const writtenLines = writing ? writing.content.split('\n').length : 0

  return (
    <div className="animate-fade-up">
      <div className="mb-1.5 flex items-center gap-2">
        <AgentAvatar id={agent.id} size={26} />
        <span className="text-[12.5px] font-semibold text-ink1">{agent.name}</span>
        <span className="rounded-full bg-[rgba(12,12,12,0.05)] px-2 py-[1px] text-[10px] text-ink2">
          {agent.role}
        </span>
        {streaming && (
          <span className="ml-auto flex items-center gap-1 text-[10px] font-medium text-primary">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
            </span>
            工作中
          </span>
        )}
      </div>

      <div className="rounded-card rounded-tl-lg border border-[rgba(12,12,12,0.07)] bg-white px-3.5 py-3 shadow-soft">
        {message.activity && (
          <div className="mb-2">
            <ActivityCard activity={message.activity} />
          </div>
        )}

        {message.brief && (
          <div className="mb-2 rounded-field border border-line bg-[#fafafa] px-3 py-2.5">
            <div className="mb-1.5 flex items-center gap-1.5">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-ink3">
                任务简报
              </span>
              {message.mention && (
                <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-primaryTint px-2 py-[1px] text-[10px] font-medium text-primary">
                  @{AGENTS[message.mention].name} · {AGENTS[message.mention].role}
                </span>
              )}
            </div>
            <div className="scroll-thin max-h-[260px] overflow-y-auto">
              <RichText text={message.brief} />
            </div>
          </div>
        )}

        {message.content && <RichText text={message.content} />}

        {streaming && writing && (
          <div className="mt-2 overflow-hidden rounded-field border border-line bg-[#fafafa]">
            <div className="flex items-center gap-2 px-3 py-2">
              <FileCode2 className="h-3 w-3 flex-none text-primary" />
              <span className="font-mono text-[11px] text-ink1/80">index.html</span>
              <span className="ml-auto font-mono text-[10px] text-ink3">
                {writtenLines} 行 · {(new Blob([writing.content]).size / 1024).toFixed(1)} KB
              </span>
            </div>
            <div className="h-[2px] w-full overflow-hidden bg-[rgba(12,12,12,0.06)]">
              <div className="h-full w-1/2 animate-shimmer bg-gradient-to-r from-transparent via-primary to-transparent bg-[length:200%_100%]" />
            </div>
          </div>
        )}

        {message.notice && (
          <div className="mt-2 flex items-start gap-1.5 rounded-field border border-amber-500/30 bg-amber-50 px-2.5 py-1.5">
            <Info className="mt-0.5 h-3 w-3 flex-none text-amber-600" />
            <span className="text-[11px] leading-relaxed text-amber-800">{message.notice}</span>
          </div>
        )}

        {message.issue && (
          <div className="mt-2 flex items-start gap-1.5 rounded-field border border-red-500/25 bg-red-50 px-2.5 py-1.5">
            <AlertTriangle className="mt-0.5 h-3 w-3 flex-none text-red-600" />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-red-700">{message.issue.title}</p>
              {message.issue.detail && (
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-red-700/70">
                  {message.issue.detail}
                </p>
              )}
            </div>
          </div>
        )}

        {version && (
          <VersionCard
            version={version}
            active={version.id === message.versionId}
            onView={() => onViewVersion(version.id)}
            onRestore={() => onRestoreVersion(version.id)}
          />
        )}
      </div>

      {!streaming && (
        <div className="mt-1 flex items-center gap-0.5 pl-1">
          <button
            className="grid h-6 w-6 place-items-center rounded-full text-ink3 transition-colors hover:bg-[rgba(12,12,12,0.06)] hover:text-ink1"
            onClick={() => onRevert(message.id)}
            title="回退到这条消息之前的版本"
          >
            <Undo2 className="h-3 w-3" />
          </button>
          <button
            className="grid h-6 w-6 place-items-center rounded-full text-ink3 transition-colors hover:bg-[rgba(12,12,12,0.06)] hover:text-ink1"
            onClick={() => void navigator.clipboard.writeText(message.content || message.summary || '')}
            title="复制"
          >
            <Copy className="h-3 w-3" />
          </button>
          <button
            className={`grid h-6 w-6 place-items-center rounded-full transition-colors hover:bg-[rgba(12,12,12,0.06)] ${
              message.feedback === 'up' ? 'text-emerald-600' : 'text-ink3 hover:text-ink1'
            }`}
            onClick={() => onFeedback(message.id, 'up')}
            title="有帮助"
          >
            <ThumbsUp className="h-3 w-3" />
          </button>
          <button
            className={`grid h-6 w-6 place-items-center rounded-full transition-colors hover:bg-[rgba(12,12,12,0.06)] ${
              message.feedback === 'down' ? 'text-red-500' : 'text-ink3 hover:text-ink1'
            }`}
            onClick={() => onFeedback(message.id, 'down')}
            title="没帮助"
          >
            <ThumbsDown className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  )
}
