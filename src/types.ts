export type AgentId =
  | 'mike'
  | 'emma'
  | 'bob'
  | 'alex'
  | 'sarah'
  | 'david'
  | 'iris'
  | 'adrian'

export type ToolKind =
  | 'read'
  | 'write'
  | 'run'
  | 'review'
  | 'image'
  | 'research'
  | 'plan'
  | 'publish'

export type ToolAction = {
  kind: ToolKind
  label: string
  target?: string
}

export type ActivityStep = {
  id: string
  narration: string
  tool?: ToolAction
  status: 'running' | 'done'
}

export type AgentActivity = {
  steps: ActivityStep[]
}

export type ArtifactFile = {
  path: string
  language: string
  content: string
}

export type MessageRole = 'user' | 'agent'

export type MessageStatus = 'queued' | 'streaming' | 'done' | 'error'

export type BuildMode = 'build' | 'plan'

export type Message = {
  id: string
  projectId: string
  role: MessageRole
  agentId?: AgentId
  content: string
  createdAt: number
  status: MessageStatus
  /** 用户消息：本次请求的模式 */
  mode?: BuildMode
  /** 助手消息：可展开的活动卡片 */
  activity?: AgentActivity
  /** Mike 下发的任务简报 */
  brief?: string
  /** 被 @ 的专家 */
  mention?: AgentId
  files?: ArtifactFile[]
  summary?: string
  versionId?: string
  issue?: { title: string; detail?: string }
  feedback?: 'up' | 'down'
  notice?: string
  error?: string
  hint?: string
}

export type Version = {
  id: string
  projectId: string
  index: number
  name: string
  prompt: string
  summary: string
  files: ArtifactFile[]
  agentId: AgentId
  createdAt: number
}

export type Project = {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  publishedAt?: number
  publishedVersionId?: string
  domain?: string
}

export type Automation = {
  id: string
  projectId: string
  name: string
  prompt: string
  intervalMinutes: number
  enabled: boolean
  lastRunAt?: number
  createdAt: number
}

export type LlmSettings = {
  baseUrl: string
  apiKey: string
  model: string
}

export type AppSettings = {
  llm: LlmSettings
  teamMode: boolean
  deepResearch: boolean
  raceMode: boolean
  accent: string
  /** 图片模型（可选）：用于文生图与分镜图，留空则本地程序化生成 */
  imageModel?: string
  connectors: Record<string, boolean>
  credits: number
}

export const DEFAULT_SETTINGS: AppSettings = {
  llm: {
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    apiKey: '',
    model: 'doubao-seed-1-6-250615',
  },
  teamMode: true,
  deepResearch: false,
  raceMode: false,
  accent: 'atoms',
  imageModel: '',
  connectors: { github: false, supabase: false, stripe: false, figma: false },
  credits: 70,
}

export const ENTRY_PATH = 'index.html'

export const ACCENTS: Record<string, { hex: string; rgb: string; label: string }> = {
  atoms: { hex: '#4267ff', rgb: '66 103 255', label: 'Atoms 蓝' },
  cyan: { hex: '#0891b2', rgb: '8 145 178', label: '青' },
  emerald: { hex: '#059669', rgb: '5 150 105', label: '绿' },
  amber: { hex: '#d97706', rgb: '217 119 6', label: '橙' },
  rose: { hex: '#e11d48', rgb: '225 29 72', label: '玫红' },
  violet: { hex: '#7c3aed', rgb: '124 58 237', label: '紫' },
}
