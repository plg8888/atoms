import { ChevronLeft, Pencil, Rocket, Share2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Workspace } from '../hooks/useWorkspace'
import type { BuildMode, Message, Version } from '../types'
import AgentMessageItem from './AgentMessage'
import Composer from './Composer'

function UserBubble({ message }: { message: Message }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[88%] animate-fade-up rounded-card rounded-tr-lg bg-[#ececec] px-3.5 py-2.5">
        <p className="whitespace-pre-wrap text-[12.5px] leading-[1.7] text-ink1">
          {message.content}
        </p>
      </div>
    </div>
  )
}

function QueuedBubble({
  message,
  index,
  onEdit,
  onRemove,
  onMove,
}: {
  message: Message
  index: number
  onEdit: (id: string, text: string) => void
  onRemove: (id: string) => void
  onMove: (id: string, dir: -1 | 1) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(message.content)

  return (
    <div className="flex justify-end">
      <div className="max-w-[88%] animate-fade-up rounded-card rounded-tr-lg border border-dashed border-primary/40 bg-primaryTint px-3.5 py-2.5">
        <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium text-primary">
          <span className="rounded-full bg-primary/15 px-1.5 py-[1px]">排队中 · #{index + 1}</span>
        </div>
        {editing ? (
          <textarea
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => {
              onEdit(message.id, draft)
              setEditing(false)
            }}
            className="w-full resize-none rounded-lg border border-primary/30 bg-white px-2 py-1.5 text-[12.5px] text-ink1 outline-none"
            rows={2}
          />
        ) : (
          <p className="whitespace-pre-wrap text-[12.5px] leading-[1.7] text-ink1">{message.content}</p>
        )}
        <div className="mt-1.5 flex items-center gap-1">
          <button
            onClick={() => onMove(message.id, -1)}
            className="rounded-full px-1.5 py-0.5 text-[10px] text-ink2 hover:bg-white"
          >
            上移
          </button>
          <button
            onClick={() => onMove(message.id, 1)}
            className="rounded-full px-1.5 py-0.5 text-[10px] text-ink2 hover:bg-white"
          >
            下移
          </button>
          <button
            onClick={() => {
              setDraft(message.content)
              setEditing(true)
            }}
            className="rounded-full px-1.5 py-0.5 text-[10px] text-ink2 hover:bg-white"
          >
            编辑
          </button>
          <button
            onClick={() => onRemove(message.id)}
            className="ml-auto inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] text-red-500 hover:bg-white"
          >
            <X className="h-2.5 w-2.5" />
            删除
          </button>
        </div>
      </div>
    </div>
  )
}

export default function ChatPanel({
  ws,
  onPublish,
  onShare,
}: {
  ws: Workspace
  onPublish: () => void
  onShare: () => void
}) {
  const bottomRef = useRef<HTMLDivElement>(null)
  const [renaming, setRenaming] = useState(false)
  const [nameDraft, setNameDraft] = useState('')

  const last = ws.messages[ws.messages.length - 1]
  const streaming = last?.status === 'streaming'

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: streaming ? 'auto' : 'smooth', block: 'end' })
  }, [ws.messages, streaming])

  const versionOf = (id?: string): Version | undefined => ws.versions.find((v) => v.id === id)

  const queued = ws.messages.filter((m) => m.status === 'queued')
  const visible = ws.messages.filter((m) => m.status !== 'queued')

  return (
    <section className="flex h-full w-[440px] flex-none flex-col border-r border-line bg-white">
      <header className="flex flex-none items-center gap-2 border-b border-line px-3 py-2.5">
        <button className="btn-icon" onClick={() => ws.goHome()} title="返回首页">
          <ChevronLeft className="h-4 w-4" />
        </button>

        {renaming ? (
          <input
            autoFocus
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={() => {
              if (nameDraft.trim()) void ws.renameProject(ws.activeProject!.id, nameDraft.trim())
              setRenaming(false)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
              if (e.key === 'Escape') setRenaming(false)
            }}
            className="min-w-0 flex-1 rounded-full border border-primary/40 px-2.5 py-1 text-[13px] outline-none"
          />
        ) : (
          <button
            className="group flex min-w-0 flex-1 items-center gap-1.5 text-left"
            onClick={() => {
              setNameDraft(ws.activeProject?.name ?? '')
              setRenaming(true)
            }}
            title="重命名"
          >
            <span className="truncate text-[13px] font-medium text-ink1">
              {ws.activeProject?.name ?? '未命名应用'}
            </span>
            <Pencil className="h-2.5 w-2.5 flex-none text-ink3 opacity-0 transition-opacity group-hover:opacity-100" />
          </button>
        )}

        <span className="flex-none rounded-full bg-[rgba(12,12,12,0.05)] px-2 py-0.5 font-mono text-[10px] text-ink2">
          {ws.versions.length} 版本
        </span>
        <button className="btn-icon" onClick={onShare} title="分享">
          <Share2 className="h-3.5 w-3.5" />
        </button>
        <button className="btn-icon" onClick={onPublish} title="发布">
          <Rocket className="h-3.5 w-3.5" />
        </button>
      </header>

      <div className="scroll-thin min-h-0 flex-1 space-y-4 overflow-y-auto bg-canvas px-3.5 py-4">
        {visible.map((m) =>
          m.role === 'user' ? (
            <UserBubble key={m.id} message={m} />
          ) : (
            <AgentMessageItem
              key={m.id}
              message={m}
              version={versionOf(m.versionId)}
              onViewVersion={ws.selectVersion}
              onRestoreVersion={(id) => void ws.revertTo(id)}
              onFeedback={() => {}}
              onRevert={() => {}}
            />
          ),
        )}

        {queued.map((m, i) => (
          <QueuedBubble
            key={m.id}
            message={m}
            index={i}
            onEdit={ws.updateQueued}
            onRemove={ws.removeQueued}
            onMove={ws.moveQueued}
          />
        ))}

        <div ref={bottomRef} className="h-1" />
      </div>

      <div className="flex-none border-t border-line p-3">
        <Composer
          onSubmit={(text: string, mode: BuildMode) => {
            void ws.send(text, mode)
          }}
          onStop={ws.stop}
          running={ws.running}
          variant="chat"
          settings={ws.settings}
          onToggleFlag={ws.toggleFlag}
          onOpenTemplates={() => ws.navigate('templates')}
          onOpenSettings={() => ws.setSettingsOpen(true)}
          placeholder={
            ws.versions.length
              ? '描述要修改的地方，或输入 @ 点名专家，例如：@Sarah 优化 SEO'
              : '描述你想构建的东西，或输入 @ 点名专家…'
          }
        />
      </div>
    </section>
  )
}
