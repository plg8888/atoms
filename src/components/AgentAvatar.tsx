import { AGENTS } from '../agent/roster'
import type { AgentId } from '../types'

export default function AgentAvatar({
  id,
  size = 26,
  ring = false,
}: {
  id: AgentId
  size?: number
  ring?: boolean
}) {
  const a = AGENTS[id]
  return (
    <span
      className={`grid flex-none place-items-center rounded-lg ${
        ring ? 'ring-2 ring-white/10' : ''
      }`}
      style={{
        width: size,
        height: size,
        background: `linear-gradient(140deg, ${a.from}, ${a.to})`,
        fontSize: Math.round(size * 0.54),
        lineHeight: 1,
      }}
      title={`${a.name} · ${a.role}`}
    >
      {a.emoji}
    </span>
  )
}
