import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { orchestrate, type OrchHost } from '../agent/orchestrator'
import { messagesRepo, projectsRepo, settingsRepo, versionsRepo, automationsRepo } from '../lib/db'
import { uid } from '../lib/utils'
import {
  DEFAULT_SETTINGS,
  ENTRY_PATH,
  type ActivityStep,
  type AgentId,
  type AppSettings,
  type ArtifactFile,
  type Automation,
  type BuildMode,
  type Message,
  type Project,
  type Version,
} from '../types'

const DIRECT_IDS: AgentId[] = ['mike', 'emma', 'bob', 'alex', 'iris', 'sarah', 'david', 'adrian']
const DIRECT_RE = /^@([a-zA-Z]+)[\s,，:：]*/

/** 解析「@Alex 做…」这类直接点名，返回角色与去掉前缀后的任务文本 */
function parseDirect(text: string): { agent: AgentId; task: string } | null {
  const m = text.match(DIRECT_RE)
  if (!m) return null
  const key = m[1].toLowerCase() as AgentId
  if (!DIRECT_IDS.includes(key)) return null
  const task = text.replace(DIRECT_RE, '').trim()
  return task ? { agent: key, task } : null
}

function deriveName(prompt: string): string {
  const clean = prompt
    .replace(/^(帮我|请|麻烦|我想|我要|需要|做一个|做个|搭建|创建|生成|写一个)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!clean) return '未命名应用'
  return clean.length > 18 ? `${clean.slice(0, 18)}…` : clean
}

export function entryHtml(files: ArtifactFile[] | undefined): string | null {
  if (!files?.length) return null
  const entry =
    files.find((f) => f.path === ENTRY_PATH) ??
    files.find((f) => f.path.endsWith('.html')) ??
    files[0]
  return entry ? entry.content : null
}

export type IssueState = { messageId: string; title: string; detail?: string }

export function useWorkspace() {
  const [ready, setReady] = useState(false)
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [projects, setProjects] = useState<Project[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [versions, setVersions] = useState<Version[]>([])
  const [activeVersionId, setActiveVersionId] = useState<string | null>(null)
  const [running, setRunning] = useState(false)
  const [queue, setQueue] = useState<string[]>([])
  const [streamHtml, setStreamHtml] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [issue, setIssue] = useState<IssueState | null>(null)
  const [automations, setAutomations] = useState<Automation[]>([])

  const activeIdRef = useRef<string | null>(null)
  const settingsRef = useRef<AppSettings>(settings)
  const versionsRef = useRef<Version[]>([])
  const messagesRef = useRef<Message[]>([])
  const projectRef = useRef<Project | null>(null)
  const runningRef = useRef(false)
  const pendingRef = useRef<string[]>([])
  const liveRef = useRef<Map<string, Message>>(new Map())
  const abortRef = useRef<AbortController | null>(null)
  const prevActiveRef = useRef<string | null>(null)
  const localInitRef = useRef<string | null>(null)
  const activeVersionIdRef = useRef<string | null>(null)

  useEffect(() => {
    activeVersionIdRef.current = activeVersionId
  }, [activeVersionId])

  useEffect(() => {
    activeIdRef.current = activeId
  }, [activeId])
  useEffect(() => {
    settingsRef.current = settings
  }, [settings])
  useEffect(() => {
    versionsRef.current = versions
  }, [versions])
  useEffect(() => {
    messagesRef.current = messages
  }, [messages])
  useEffect(() => {
    projectRef.current = projects.find((p) => p.id === activeId) ?? null
  }, [projects, activeId])

  /* ---------------- 初始化 ---------------- */

  useEffect(() => {
    ;(async () => {
      const [list, saved, autos] = await Promise.all([
        projectsRepo.list(),
        settingsRepo.get(),
        automationsRepo.list(),
      ])
      setProjects(list)
      if (saved) setSettings({ ...DEFAULT_SETTINGS, ...saved })
      setAutomations(autos)
      setReady(true)
    })()
  }, [])

  /* ---------------- 打开项目时加载 ---------------- */

  useEffect(() => {
    // 从 A 项目切到 B 项目时，中断 A 的生成，避免结果写进 B
    const prev = prevActiveRef.current
    prevActiveRef.current = activeId
    if (prev && prev !== activeId) {
      abortRef.current?.abort()
      abortRef.current = null
    }
    if (!activeId) {
      setMessages([])
      setVersions([])
      setActiveVersionId(null)
      setStreamHtml(null)
      return
    }
    if (localInitRef.current === activeId) {
      localInitRef.current = null
      return
    }
    let cancelled = false
    ;(async () => {
      const [msgs, vers] = await Promise.all([
        messagesRepo.list(activeId),
        versionsRepo.list(activeId),
      ])
      if (cancelled) return
      setMessages(msgs)
      setVersions(vers)
      setActiveVersionId(vers.length ? vers[vers.length - 1].id : null)
      setStreamHtml(null)
    })()
    return () => {
      cancelled = true
    }
  }, [activeId])

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeId) ?? null,
    [projects, activeId],
  )
  const activeVersion = useMemo(
    () => versions.find((v) => v.id === activeVersionId) ?? null,
    [versions, activeVersionId],
  )
  const previewHtml = useMemo(
    () => streamHtml ?? entryHtml(activeVersion?.files),
    [streamHtml, activeVersion],
  )

  /* ---------------- 项目 CRUD ---------------- */

  const createProject = useCallback(async (name = '未命名应用'): Promise<Project> => {
    const now = Date.now()
    const p: Project = { id: uid('proj'), name, createdAt: now, updatedAt: now }
    await projectsRepo.put(p)
    localInitRef.current = p.id
    activeIdRef.current = p.id
    versionsRef.current = []
    setProjects((prev) => [p, ...prev])
    setActiveId(p.id)
    setMessages([])
    setVersions([])
    setActiveVersionId(null)
    setStreamHtml(null)
    return p
  }, [])

  const deleteProject = useCallback(async (id: string) => {
    await Promise.all([
      projectsRepo.delete(id),
      messagesRepo.deleteByProject(id),
      versionsRepo.deleteByProject(id),
    ])
    setProjects((prev) => {
      const next = prev.filter((p) => p.id !== id)
      if (activeIdRef.current === id) {
        activeIdRef.current = next[0]?.id ?? null
        setActiveId(next[0]?.id ?? null)
      }
      return next
    })
  }, [])

  const renameProject = useCallback(async (id: string, name: string) => {
    const target = projects.find((p) => p.id === id)
    if (!target) return
    const updated = { ...target, name, updatedAt: Date.now() }
    await projectsRepo.put(updated)
    setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)))
  }, [projects])

  /* ---------------- 单次执行 ---------------- */

  const execute = useCallback(
    async (prompt: string, projectId: string, userMsgId: string, mode: BuildMode) => {
      const controller = new AbortController()
      abortRef.current = controller
      liveRef.current = new Map()

      const direct = parseDirect(prompt)
      const taskPrompt = direct?.task ?? prompt

      const persist = () => {
        for (const m of liveRef.current.values()) void messagesRepo.put({ ...m })
      }

      const host: OrchHost = {
        create: (init) => {
          liveRef.current.set(init.id, init)
          if (init.projectId === activeIdRef.current) {
            setMessages((prev) => [...prev, init])
          }
        },
        patch: (id, patch) => {
          const cur = liveRef.current.get(id)
          if (!cur) return
          const next = { ...cur, ...patch }
          liveRef.current.set(id, next)
          if (next.projectId === activeIdRef.current) {
            setMessages((prev) =>
              prev.map((m) => (m.id === id ? { ...next, files: next.files?.map((f) => ({ ...f })) } : m)),
            )
            if (next.files?.length) setStreamHtml(entryHtml(next.files))
          }
        },
        addStep: (msgId, step: ActivityStep) => {
          const cur = liveRef.current.get(msgId)
          if (!cur) return
          const activity = { steps: [...(cur.activity?.steps ?? []), step] }
          const next = { ...cur, activity }
          liveRef.current.set(msgId, next)
          if (next.projectId === activeIdRef.current) {
            setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...next } : m)))
          }
        },
        patchStep: (msgId, stepId, patch) => {
          const cur = liveRef.current.get(msgId)
          if (!cur?.activity) return
          const activity = {
            steps: cur.activity.steps.map((s) => (s.id === stepId ? { ...s, ...patch } : s)),
          }
          const next = { ...cur, activity }
          liveRef.current.set(msgId, next)
          if (next.projectId === activeIdRef.current) {
            setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...next } : m)))
          }
        },
        nextVersionIndex: () => versionsRef.current.length + 1,
        saveVersion: (v: Version) => {
          void versionsRepo.put(v)
          if (v.projectId !== activeIdRef.current) return
          versionsRef.current = [...versionsRef.current, v]
          setVersions(versionsRef.current)
          setActiveVersionId(v.id)
          setStreamHtml(null)
        },
        issue: (payload) => setIssue(payload),
      }

      const existingHtml = entryHtml(
        versionsRef.current.find((v) => v.id === activeVersionIdRef.current)?.files ??
          versionsRef.current[versionsRef.current.length - 1]?.files,
      )

      const history = messagesRef.current
        .filter((m) => m.role === 'user' || (m.role === 'agent' && m.summary))
        .map((m) => ({
          role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
          content: m.role === 'agent' ? (m.summary ?? '') : m.content,
        }))

      try {
        await orchestrate({
          projectId,
          prompt: taskPrompt,
          mode,
          existingHtml,
          history,
          settings: settingsRef.current,
          signal: controller.signal,
          host,
          direct: direct?.agent,
        })
      } finally {
        persist()
        setStreamHtml(null)
        abortRef.current = null
        const p = projects.find((x) => x.id === projectId)
        if (p) {
          const updated = { ...p, updatedAt: Date.now() }
          void projectsRepo.put(updated)
          setProjects((prev) => prev.map((x) => (x.id === projectId ? updated : x)))
        }
        // 消耗积分：一次生成计 1 点
        setSettings((prev) => {
          const next = { ...prev, credits: Math.max(0, prev.credits - 1) }
          void settingsRepo.set(next)
          return next
        })
        void userMsgId
      }
    },
    [activeVersionId, projects],
  )

  /* ---------------- 队列循环 ---------------- */

  const runLoop = useCallback(async () => {
    if (runningRef.current) return
    runningRef.current = true
    setRunning(true)
    try {
      while (pendingRef.current.length) {
        const id = pendingRef.current[0]
        pendingRef.current = pendingRef.current.slice(1)
        setQueue([...pendingRef.current])

        const msg = messagesRef.current.find((m) => m.id === id)
        if (!msg) continue

        const updated = { ...msg, status: 'done' as const }
        setMessages((prev) => prev.map((m) => (m.id === id ? updated : m)))
        void messagesRepo.put(updated)

        await execute(msg.content, msg.projectId, msg.id, msg.mode ?? 'build')
      }
    } finally {
      runningRef.current = false
      setRunning(false)
    }
  }, [execute])

  const send = useCallback(
    async (text: string, mode: BuildMode = 'build') => {
      const prompt = text.trim()
      if (!prompt) return undefined

      let pid = activeIdRef.current
      if (!pid) {
        const p = await createProject(deriveName(prompt))
        pid = p.id
      }

      const project = projects.find((p) => p.id === pid)
      if (project && (project.name === '未命名应用' || project.name === '新应用')) {
        void renameProject(pid, deriveName(prompt))
      }

      const queued = runningRef.current
      const msg: Message = {
        id: uid('msg'),
        projectId: pid,
        role: 'user',
        content: prompt,
        createdAt: Date.now(),
        status: queued ? 'queued' : 'done',
        mode,
      }
      setMessages((prev) => [...prev, msg])
      messagesRef.current = [...messagesRef.current, msg]
      void messagesRepo.put(msg)

      pendingRef.current = [...pendingRef.current, msg.id]
      setQueue([...pendingRef.current])

      if (!queued) void runLoop()
      return pid
    },
    [createProject, projects, renameProject, runLoop],
  )

  const stop = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  const removeQueued = useCallback((id: string) => {
    pendingRef.current = pendingRef.current.filter((x) => x !== id)
    setQueue([...pendingRef.current])
    setMessages((prev) => prev.filter((m) => m.id !== id))
    void messagesRepo.put
  }, [])

  const moveQueued = useCallback((id: string, dir: -1 | 1) => {
    const list = [...pendingRef.current]
    const i = list.indexOf(id)
    const j = i + dir
    if (i < 0 || j < 0 || j >= list.length) return
    ;[list[i], list[j]] = [list[j], list[i]]
    pendingRef.current = list
    setQueue(list)
  }, [])

  const updateQueued = useCallback((id: string, content: string) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, content } : m)))
    messagesRef.current = messagesRef.current.map((m) => (m.id === id ? { ...m, content } : m))
    void messagesRepo.put({ ...(messagesRef.current.find((m) => m.id === id) as Message) })
  }, [])

  /* ---------------- 版本 ---------------- */

  const selectVersion = useCallback((id: string) => {
    setStreamHtml(null)
    setActiveVersionId(id)
  }, [])

  const revertTo = useCallback(
    async (versionId: string) => {
      const target = versionsRef.current.find((v) => v.id === versionId)
      if (!target) return
      const keep = versionsRef.current.filter((v) => v.index <= target.index)
      const drop = versionsRef.current.filter((v) => v.index > target.index)
      versionsRef.current = keep
      setVersions(keep)
      setActiveVersionId(target.id)
      setStreamHtml(null)
      await Promise.all(drop.map((v) => versionsRepo.delete(v.id)))
    },
    [],
  )

  /* ---------------- 发布 ---------------- */

  const publish = useCallback(async () => {
    const p = projectRef.current
    if (!p || !versionsRef.current.length) return
    const updated: Project = {
      ...p,
      publishedAt: Date.now(),
      publishedVersionId: activeVersionId ?? versionsRef.current[versionsRef.current.length - 1].id,
      domain: p.domain ?? `${p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20) || 'app'}.atoms.site`,
    }
    await projectsRepo.put(updated)
    setProjects((prev) => prev.map((x) => (x.id === p.id ? updated : x)))
    projectRef.current = updated
  }, [activeVersionId])

  const unpublish = useCallback(async () => {
    const p = projectRef.current
    if (!p) return
    const updated: Project = { ...p, publishedAt: undefined, publishedVersionId: undefined }
    await projectsRepo.put(updated)
    setProjects((prev) => prev.map((x) => (x.id === p.id ? updated : x)))
    projectRef.current = updated
  }, [])

  /* ---------------- 设置 ---------------- */

  const saveSettings = useCallback(async (next: AppSettings) => {
    setSettings(next)
    await settingsRepo.set(next)
  }, [])

  /* ---------------- 自动化 ---------------- */

  const addAutomation = useCallback(async (a: Omit<Automation, 'id' | 'createdAt'>) => {
    const item: Automation = { ...a, id: uid('auto'), createdAt: Date.now() }
    await automationsRepo.put(item)
    setAutomations((prev) => [...prev, item])
  }, [])

  const toggleAutomation = useCallback(async (id: string) => {
    setAutomations((prev) => {
      const next = prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
      const item = next.find((a) => a.id === id)
      if (item) void automationsRepo.put(item)
      return next
    })
  }, [])

  const deleteAutomation = useCallback(async (id: string) => {
    await automationsRepo.delete(id)
    setAutomations((prev) => prev.filter((a) => a.id !== id))
  }, [])

  const markAutomationRun = useCallback((id: string) => {
    setAutomations((prev) => {
      const next = prev.map((a) => (a.id === id ? { ...a, lastRunAt: Date.now() } : a))
      const item = next.find((a) => a.id === id)
      if (item) void automationsRepo.put(item)
      return next
    })
  }, [])

  /* ---------------- 打开项目 ---------------- */

  const openProject = useCallback((id: string) => {
    setActiveId(id)
  }, [])

  const goHome = useCallback(() => {
    activeIdRef.current = null
    setActiveId(null)
  }, [])

  const toggleFlag = useCallback((key: 'teamMode' | 'deepResearch' | 'raceMode') => {
    setSettings((prev) => {
      const next = { ...prev, [key]: !prev[key] }
      void settingsRepo.set(next)
      return next
    })
  }, [])

  const navigate = useCallback((path: string) => {
    window.location.hash = path
  }, [])

  return {
    ready,
    settings,
    saveSettings,
    settingsOpen,
    setSettingsOpen,
    projects,
    activeProject,
    activeId,
    openProject,
    goHome,
    navigate,
    toggleFlag,
    createProject,
    deleteProject,
    renameProject,
    messages,
    running,
    queue,
    send,
    stop,
    removeQueued,
    moveQueued,
    updateQueued,
    versions,
    activeVersion,
    activeVersionId,
    selectVersion,
    revertTo,
    previewHtml,
    issue,
    dismissIssue: () => setIssue(null),
    publish,
    unpublish,
    automations,
    addAutomation,
    toggleAutomation,
    deleteAutomation,
    markAutomationRun,
  }
}

export type Workspace = ReturnType<typeof useWorkspace>
