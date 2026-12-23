import type { LlmSettings } from '../types'

export type ChatTurn = { role: 'system' | 'user' | 'assistant'; content: string }

export class LlmError extends Error {
  constructor(
    message: string,
    readonly hint?: string,
  ) {
    super(message)
    this.name = 'LlmError'
  }
}

function normalizeBase(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, '')
}

/** 本地 Ollama / LM Studio 这类网关不校验 Key，允许留空 */
export function isLocalEndpoint(baseUrl: string): boolean {
  return /^(https?:\/\/)?(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?/i.test(baseUrl.trim())
}

/**
 * 调用 OpenAI 兼容的 /chat/completions 流式接口。
 * 兼容 OpenAI、DeepSeek、火山方舟、通义、Ollama 等任何遵循该协议的网关。
 */
export async function streamChat(
  settings: LlmSettings,
  turns: ChatTurn[],
  onDelta: (text: string) => void,
  signal: AbortSignal,
): Promise<void> {
  const base = normalizeBase(settings.baseUrl)
  if (!base) throw new LlmError('未配置 API Base URL', '请在「设置」里填写兼容 OpenAI 的接口地址')
  if (!settings.apiKey && !isLocalEndpoint(base)) {
    throw new LlmError('未配置 API Key', '请在「设置」里填写 API Key，或使用本地 Ollama')
  }

  const url = `${base}/chat/completions`
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (settings.apiKey) headers.Authorization = `Bearer ${settings.apiKey}`

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: settings.model,
      messages: turns,
      stream: true,
      temperature: 0.7,
    }),
    signal,
  })

  if (!res.ok) {
    let detail = ''
    try {
      const text = await res.text()
      detail = text.slice(0, 400)
    } catch {
      /* ignore */
    }
    if (res.status === 401 || res.status === 403) {
      throw new LlmError(`鉴权失败（HTTP ${res.status}）`, 'API Key 无效或没有该模型的权限')
    }
    if (res.status === 404) {
      throw new LlmError(`接口不存在（HTTP 404）`, `请检查 Base URL 是否为 ${base}/v1 这类正确前缀`)
    }
    throw new LlmError(`请求失败（HTTP ${res.status}）`, detail)
  }

  if (!res.body) throw new LlmError('响应体为空', '当前网络环境可能拦截了流式响应')

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    // SSE 以空行分隔事件
    let sep: number
    while ((sep = buffer.indexOf('\n\n')) !== -1) {
      const rawEvent = buffer.slice(0, sep)
      buffer = buffer.slice(sep + 2)
      handleEvent(rawEvent, onDelta)
    }
  }
  if (buffer.trim()) handleEvent(buffer, onDelta)
}

function handleEvent(rawEvent: string, onDelta: (t: string) => void) {
  for (const line of rawEvent.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('data:')) continue
    const data = trimmed.slice(5).trim()
    if (!data || data === '[DONE]') continue
    try {
      const json = JSON.parse(data)
      const choice = json.choices?.[0]
      const delta =
        choice?.delta?.content ??
        choice?.message?.content ??
        choice?.text ??
        ''
      if (typeof delta === 'string' && delta) onDelta(delta)
    } catch {
      // 忽略无法解析的 keep-alive 片段
    }
  }
}

export function isConfigured(settings: LlmSettings): boolean {
  const base = settings.baseUrl.trim()
  return Boolean(base && settings.model.trim() && (settings.apiKey.trim() || isLocalEndpoint(base)))
}
