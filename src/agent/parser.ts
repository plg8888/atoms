/**
 * 增量解析 Agent 的输出协议。
 *
 * 约定格式：
 *   ### PLAN
 *   1. xxx
 *
 *   ### FILE: index.html
 *   ```html
 *   ...
 *   ```
 *
 *   ### SUMMARY
 *   ...
 *
 * 解析器逐 chunk 消费，边收边吐出事件，因此 UI 可以实时展示
 * “思考 → 写文件 → 总结” 的全过程，而不用等整段响应结束。
 */

export type ParserEvent =
  | { type: 'plan'; delta: string }
  | { type: 'file_start'; path: string; language: string }
  | { type: 'file_delta'; path: string; delta: string }
  | { type: 'file_end'; path: string }
  | { type: 'summary'; delta: string }

type Phase = 'idle' | 'plan' | 'file_fence' | 'file_content' | 'summary'

const MARKER_RE = /###\s*(PLAN|SUMMARY|FILE\s*:\s*[^\n`]+)\r?\n/i
const TAIL_GUARD = 24

export class OutputParser {
  private buf = ''
  private phase: Phase = 'idle'
  private path = ''
  private lang = ''
  private emit: (e: ParserEvent) => void

  constructor(emit: (e: ParserEvent) => void) {
    this.emit = emit
  }

  push(chunk: string) {
    if (!chunk) return
    this.buf += chunk
    this.drain(false)
  }

  end() {
    this.drain(true)
    // 收尾：把残留内容按当前阶段吐出
    if (this.buf) {
      if (this.phase === 'plan') {
        this.emit({ type: 'plan', delta: this.buf })
      } else if (this.phase === 'file_content') {
        this.emit({ type: 'file_delta', path: this.path, delta: this.buf })
        this.emit({ type: 'file_end', path: this.path })
      } else if (this.phase === 'summary') {
        this.emit({ type: 'summary', delta: this.buf })
      }
      this.buf = ''
    }
    if (this.phase === 'file_content') {
      this.emit({ type: 'file_end', path: this.path })
    }
    this.phase = 'idle'
  }

  private drain(final: boolean) {
    let progressed = true
    while (progressed) {
      progressed = false

      if (this.phase === 'idle') {
        const m = MARKER_RE.exec(this.buf)
        if (m) {
          this.buf = this.buf.slice(m.index + m[0].length)
          const head = m[1].toUpperCase()
          if (head === 'PLAN') {
            this.phase = 'plan'
          } else if (head === 'SUMMARY') {
            this.phase = 'summary'
          } else {
            this.path = m[1].replace(/^FILE\s*:\s*/i, '').trim()
            this.lang = ''
            this.phase = 'file_fence'
          }
          progressed = true
        } else if (this.buf.length > 3000) {
          // 丢弃大量无法识别的开场白，避免无限增长
          this.buf = this.buf.slice(-200)
        }
        continue
      }

      if (this.phase === 'plan') {
        const m = MARKER_RE.exec(this.buf)
        if (m) {
          const text = this.buf.slice(0, m.index)
          if (text) this.emit({ type: 'plan', delta: text })
          this.buf = this.buf.slice(m.index)
          this.phase = 'idle'
          progressed = true
        } else {
          const safe = final ? this.buf.length : this.buf.length - TAIL_GUARD
          if (safe > 0) {
            this.emit({ type: 'plan', delta: this.buf.slice(0, safe) })
            this.buf = this.buf.slice(safe)
          }
        }
        continue
      }

      if (this.phase === 'file_fence') {
        const i = this.buf.indexOf('```')
        if (i === -1) {
          if (this.buf.length > 200) this.buf = this.buf.slice(-16)
          continue
        }
        const nl = this.buf.indexOf('\n', i)
        if (nl === -1 && !final) continue
        this.lang = this.buf.slice(i + 3, nl === -1 ? undefined : nl).trim()
        this.buf = nl === -1 ? '' : this.buf.slice(nl + 1)
        this.emit({ type: 'file_start', path: this.path, language: this.lang || 'html' })
        this.phase = 'file_content'
        progressed = true
        continue
      }

      if (this.phase === 'file_content') {
        if (this.buf.startsWith('```')) {
          this.buf = this.buf.replace(/^```[^\n]*\r?\n?/, '')
          this.emit({ type: 'file_end', path: this.path })
          this.phase = 'idle'
          progressed = true
          continue
        }
        const idx = this.buf.indexOf('\n```')
        if (idx !== -1) {
          const content = this.buf.slice(0, idx)
          if (content) this.emit({ type: 'file_delta', path: this.path, delta: content })
          const rest = this.buf.slice(idx + 4)
          const nl = rest.indexOf('\n')
          this.buf = nl === -1 ? rest.replace(/^[^\n]*/, '') : rest.slice(nl + 1)
          this.emit({ type: 'file_end', path: this.path })
          this.phase = 'idle'
          progressed = true
        } else {
          const safe = final ? this.buf.length : this.buf.length - TAIL_GUARD
          if (safe > 0) {
            this.emit({ type: 'file_delta', path: this.path, delta: this.buf.slice(0, safe) })
            this.buf = this.buf.slice(safe)
          }
        }
        continue
      }

      if (this.phase === 'summary') {
        if (this.buf) {
          this.emit({ type: 'summary', delta: this.buf })
          this.buf = ''
        }
      }
    }
  }
}

/** 从 PLAN 文本里提取步骤列表 */
export function parsePlanSteps(text: string): string[] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .map((l) => l.replace(/^(\d+[.、)]|[-*•])\s*/, '').trim())
    .filter((l) => l.length > 1)
    .slice(0, 8)
}
