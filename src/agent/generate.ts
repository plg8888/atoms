import { fallbackStream } from './fallback'
import { isConfigured, LlmError, streamChat, type ChatTurn } from './llm'
import { OutputParser, parsePlanSteps } from './parser'
import { buildIterateHint, SYSTEM_PROMPT } from './prompt'
import type { ArtifactFile, LlmSettings } from '../types'

export type GenerateResult = {
  files: ArtifactFile[]
  summary: string
  planText: string
}

export type GenerateCallbacks = {
  onPlanDelta?: (delta: string) => void
  onFileStart?: (path: string, language: string) => void
  onFileDelta?: (path: string, delta: string) => void
  onFileEnd?: (path: string) => void
  onSummaryDelta?: (delta: string) => void
  onNotice?: (message: string) => void
}

export type GenerateOptions = {
  settings: LlmSettings
  history: Array<{ role: 'user' | 'assistant'; content: string }>
  prompt: string
  existingHtml: string | null
  signal: AbortSignal
  callbacks: GenerateCallbacks
}

/**
 * 调用模型（或内置模板引擎）产出代码，并把流式过程通过回调抛给上层。
 * 这一层不关心"谁在写"，只负责"写了什么"。
 */
export async function generate(opts: GenerateOptions): Promise<GenerateResult> {
  const { settings, history, prompt, existingHtml, signal, callbacks } = opts

  const files = new Map<string, ArtifactFile>()
  let planText = ''
  let summary = ''

  const makeParser = (cb: GenerateCallbacks) =>
    new OutputParser((e) => {
      switch (e.type) {
        case 'plan':
          planText += e.delta
          cb.onPlanDelta?.(e.delta)
          break
        case 'file_start':
          files.set(e.path, { path: e.path, language: e.language, content: '' })
          cb.onFileStart?.(e.path, e.language)
          break
        case 'file_delta': {
          const f = files.get(e.path)
          if (f) f.content += e.delta
          cb.onFileDelta?.(e.path, e.delta)
          break
        }
        case 'file_end':
          cb.onFileEnd?.(e.path)
          break
        case 'summary':
          summary += e.delta
          cb.onSummaryDelta?.(e.delta)
          break
      }
    })

  const parser = makeParser(callbacks)
  const reset = () => {
    files.clear()
    planText = ''
    summary = ''
  }

  const consume = async (source: AsyncIterable<string>) => {
    for await (const chunk of source) {
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
      parser.push(chunk)
    }
  }

  const finish = (): GenerateResult => {
    parser.end()
    const out = Array.from(files.values()).filter((f) => f.content.trim().length > 0)
    if (!out.length) {
      throw new LlmError('模型没有返回可用的代码文件', '可以换一个模型，或把需求描述得更具体一些')
    }
    return { files: out, summary: summary.trim(), planText: parsePlanSteps(planText).join('\n') }
  }

  if (!isConfigured(settings)) {
    await consume(fallbackStream(prompt, existingHtml, signal))
    return finish()
  }

  const turns: ChatTurn[] = [{ role: 'system', content: SYSTEM_PROMPT }]
  for (const h of history.slice(-8)) turns.push({ role: h.role, content: h.content })
  turns.push({
    role: 'user',
    content: existingHtml ? `${prompt}\n\n${buildIterateHint(existingHtml)}` : prompt,
  })

  const queue: string[] = []
  let notify: (() => void) | null = null
  let finished = false
  let failure: unknown = null

  const producer = streamChat(
    settings,
    turns,
    (delta) => {
      queue.push(delta)
      notify?.()
    },
    signal,
  )
    .catch((err) => {
      failure = err
    })
    .finally(() => {
      finished = true
      notify?.()
    })

  async function* fromQueue(): AsyncGenerator<string> {
    while (true) {
      if (queue.length) {
        yield queue.shift() as string
        continue
      }
      if (finished) {
        if (failure) throw failure
        return
      }
      await new Promise<void>((resolve) => {
        notify = () => {
          notify = null
          resolve()
        }
      })
    }
  }

  try {
    await consume(fromQueue())
    await producer
    return finish()
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      parser.end()
      const out = Array.from(files.values()).filter((f) => f.content.trim().length > 0)
      return {
        files: out,
        summary: summary.trim(),
        planText: parsePlanSteps(planText).join('\n'),
      }
    }

    if (err instanceof LlmError && !signal.aborted) {
      callbacks.onNotice?.(`${err.message}，已切换到内置模板引擎`)
      reset()
      const retryParser = makeParser(callbacks)
      const consumeRetry = async (source: AsyncIterable<string>) => {
        for await (const chunk of source) {
          if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
          retryParser.push(chunk)
        }
      }
      await consumeRetry(fallbackStream(prompt, existingHtml, signal))
      retryParser.end()
      const out = Array.from(files.values()).filter((f) => f.content.trim().length > 0)
      if (!out.length) throw err
      return { files: out, summary: summary.trim(), planText: parsePlanSteps(planText).join('\n') }
    }

    throw err
  }
}
