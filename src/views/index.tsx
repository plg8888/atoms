import { ArrowRight, Clapperboard, Clock3, Compass, FolderOpen, Layers, Plus, Sparkles, Trash2, TrendingUp, X } from 'lucide-react'
import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { AGENTS, AGENT_ORDER } from '../agent/roster'
import type { Workspace } from '../hooks/useWorkspace'
import { versionsRepo } from '../lib/db'
import { scopeHtml } from '../lib/scope'
import { formatRelative } from '../lib/utils'
import { ENTRY_PATH, type Version } from '../types'
import AgentAvatar from '../components/AgentAvatar'
import Composer from '../components/Composer'

const CreateStudio = lazy(() => import('../studio/create'))

/* ------------------------------------------------------------------ */
/* 首页                                                                */
/* ------------------------------------------------------------------ */

const QUICK_STARTS = [
  {
    icon: '🌐',
    label: '网站',
    prompt:
      '为一家街区咖啡馆做一个单页官网，包含菜单、营业时间、地址和一段品牌故事。用温暖的配色，手机上要容易阅读。',
  },
  {
    icon: '📊',
    label: '应用',
    prompt:
      '做一个个人记账看板：记录金额、分类和备注，顶部用环形图展示各分类占比和本月总支出，下方列出最近记录。数据保存在本地。',
  },
  {
    icon: '🎞️',
    label: '幻灯片',
    prompt:
      '做一份可以左右翻页的产品介绍幻灯片，共 5 页：封面、问题、方案、数据、行动号召。支持键盘方向键切换。',
  },
  {
    icon: '🎮',
    label: '小游戏',
    prompt:
      '做一个记忆翻牌小游戏：4x4 卡片，点击翻开两张，配对成功保持翻开，记录步数和用时，通关后显示成绩。',
  },
]

export function HomeView({ ws }: { ws: Workspace }) {
  const [createOpen, setCreateOpen] = useState(false)

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[880px] px-8 pb-16 pt-14">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-[11px] text-ink2">
          <Sparkles className="h-3 w-3 text-primary" />
          一个完整的 AI 团队，帮你以更低成本更快发布
        </div>

        <h1 className="mb-3 text-[42px] font-normal leading-[1.15] tracking-[-0.02em] text-ink1">
          你的 AI 团队，
          <br />
          帮助你更快构建并赢得客户
        </h1>
        <p className="mb-8 max-w-[520px] text-[13.5px] leading-relaxed text-ink2">
          你做决策，智能体负责研究、规划、构建、测试和增长。
          描述你想要的结果，Mike 会把任务拆给合适的专家。
        </p>

        <Composer
          onSubmit={async (text, mode) => {
            const id = await ws.send(text, mode)
            if (id) ws.navigate(`/project/${id}`)
          }}
          onStop={ws.stop}
          running={ws.running}
          variant="home"
          autoFocus
          settings={ws.settings}
          onToggleFlag={ws.toggleFlag}
          onOpenTemplates={() => ws.navigate('/templates')}
          onOpenSettings={() => ws.setSettingsOpen(true)}
          placeholder="告知 Atoms 团队你的需求，例如：做一个内部仪表板来管理我的设备库存…"
        />

        <div className="mt-3 flex flex-wrap gap-1.5">
          {QUICK_STARTS.map((q) => (
            <button
              key={q.label}
              onClick={async () => {
                const id = await ws.send(q.prompt)
                if (id) ws.navigate(`/project/${id}`)
              }}
              disabled={ws.running}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1.5 text-[11.5px] text-ink2 transition-colors hover:bg-[#f0f0f0] hover:text-ink1 disabled:opacity-50"
            >
              <span>{q.icon}</span>
              {q.label}
            </button>
          ))}
        </div>

        <button
          onClick={() => setCreateOpen(true)}
          className="mt-4 flex w-full items-center gap-3 rounded-[14px] border border-line bg-white px-4 py-3 text-left shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card"
        >
          <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-primaryTint text-primary">
            <Clapperboard className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[12.5px] font-medium text-ink1">
              创作台 · 文生图 / 短视频 / 剪辑
            </span>
            <span className="block text-[11px] text-ink3">
              不离开这个页面，直接出图、出片、剪片
            </span>
          </span>
          <span className="flex-none text-[11.5px] text-ink2">打开 →</span>
        </button>

        {/* AI 团队 */}
        <section className="mt-14">
          <div className="mb-1 flex items-baseline gap-2">
            <h2 className="text-[22px] font-medium tracking-[-0.01em] text-ink1">你的 AI 团队</h2>
            <span className="text-[11.5px] text-ink3">8 位专家 · 按需协作</span>
          </div>
          <p className="mb-5 text-[12.5px] text-ink2">
            每位智能体有自己的专长。团队模式下，Mike 会协调他们一起完成任务。
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {AGENT_ORDER.map((id) => {
              const a = AGENTS[id]
              return (
                <div
                  key={id}
                  className="rounded-card border border-[rgba(12,12,12,0.06)] bg-white p-3.5 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card"
                >
                  <AgentAvatar id={id} size={34} ring />
                  <p className="mt-2.5 text-[12.5px] font-semibold text-ink1">{a.name}</p>
                  <p className="text-[10px] text-ink3">{a.role}</p>
                  <p className="mt-1.5 line-clamp-2 text-[10.5px] leading-relaxed text-ink2">{a.blurb}</p>
                </div>
              )
            })}
          </div>
        </section>

        {/* 最近项目 */}
        {ws.projects.length > 0 && (
          <section className="mt-12">
            <div className="mb-3 flex items-center gap-2">
              <h2 className="text-[18px] font-medium text-ink1">最近项目</h2>
              <button
                onClick={() => ws.navigate('/projects')}
                className="ml-auto inline-flex items-center gap-0.5 text-[11.5px] text-ink2 hover:text-ink1"
              >
                全部
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {ws.projects.slice(0, 6).map((p) => (
                <button
                  key={p.id}
                  onClick={() => ws.navigate(`/project/${p.id}`)}
                  className="rounded-card border border-[rgba(12,12,12,0.06)] bg-white p-3.5 text-left shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card"
                >
                  <p className="truncate text-[12.5px] font-medium text-ink1">{p.name}</p>
                  <p className="mt-0.5 text-[10.5px] text-ink3">{formatRelative(p.updatedAt)}</p>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-[70] flex flex-col bg-[#08090d]">
          <div className="flex flex-none items-center justify-between border-b border-white/10 px-4 py-2">
            <span className="inline-flex items-center gap-2 text-[12px] text-white/75">
              <Clapperboard className="h-3.5 w-3.5" />
              创作台
            </span>
            <button
              onClick={() => setCreateOpen(false)}
              className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-white/60 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3 w-3" />
              关闭
            </button>
          </div>
          <div className="min-h-0 flex-1">
            <Suspense
              fallback={
                <div className="grid h-full place-items-center text-[12px] text-white/40">
                  正在加载创作台…
                </div>
              }
            >
              <CreateStudio embedded />
            </Suspense>
          </div>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 项目列表                                                            */
/* ------------------------------------------------------------------ */

export function ProjectsView({ ws }: { ws: Workspace }) {
  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[980px] px-8 py-10">
        <div className="mb-6 flex items-center gap-3">
          <FolderOpen className="h-5 w-5 text-ink2" />
          <h1 className="text-[24px] font-medium tracking-[-0.01em] text-ink1">项目</h1>
          <span className="text-[12px] text-ink3">{ws.projects.length} 个</span>
          <button
            className="btn-primary ml-auto h-8 text-[12px]"
            onClick={() => {
              ws.goHome()
              ws.navigate('/app')
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            新建
          </button>
        </div>

        {ws.projects.length === 0 ? (
          <div className="grid place-items-center rounded-card border border-dashed border-[rgba(12,12,12,0.14)] bg-white/60 py-20">
            <p className="text-[13px] text-ink2">还没有项目</p>
            <p className="mt-1 text-[11.5px] text-ink3">回到首页描述你的第一个想法</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ws.projects.map((p) => (
              <div
                key={p.id}
                className="group rounded-card border border-[rgba(12,12,12,0.06)] bg-white p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card"
              >
                <button
                  className="block w-full text-left"
                  onClick={() => ws.navigate(`/project/${p.id}`)}
                >
                  <div className="mb-2.5 flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-primaryTint text-[11px] font-semibold text-primary">
                      {p.name.slice(0, 1).toUpperCase()}
                    </span>
                    {p.publishedAt && (
                      <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9.5px] font-medium text-emerald-700">
                        已发布
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[13px] font-medium text-ink1">{p.name}</p>
                  <p className="mt-0.5 text-[10.5px] text-ink3">更新于 {formatRelative(p.updatedAt)}</p>
                </button>
                <div className="mt-3 flex items-center gap-1">
                  <button
                    className="rounded-full px-2 py-1 text-[10.5px] text-ink2 hover:bg-[#f3f3f3]"
                    onClick={() => ws.navigate(`/project/${p.id}`)}
                  >
                    打开
                  </button>
                  <button
                    className="ml-auto grid h-6 w-6 place-items-center rounded-full text-ink3 opacity-0 transition-opacity hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
                    onClick={() => {
                      if (confirm(`删除项目「${p.name}」？`)) void ws.deleteProject(p.id)
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>


    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 模板                                                                */
/* ------------------------------------------------------------------ */

const TEMPLATES = [
  {
    icon: '🍽️',
    name: '餐厅官网',
    desc: '菜单、营业时间、地址与品牌故事',
    prompt:
      '为一家街区咖啡馆做一个单页官网，包含菜单、营业时间、地址和一段品牌故事。用温暖的配色，手机上要容易阅读。',
  },
  {
    icon: '💰',
    name: '记账看板',
    desc: '分类占比环形图 + 流水记录',
    prompt:
      '做一个个人记账看板：记录金额、分类和备注，顶部用环形图展示各分类占比和本月总支出，下方列出最近记录。数据保存在本地。',
  },
  {
    icon: '🔥',
    name: '习惯打卡',
    desc: '本周七天格子 + 连续天数统计',
    prompt:
      '做一个习惯打卡应用：可以添加习惯，展示本周七天的打卡格子、支持点击切换，并统计连续打卡天数。数据保存在本地。',
  },
  {
    icon: '✅',
    name: '任务管理',
    desc: '增删改查、筛选与完成进度',
    prompt:
      '做一个简洁的任务管理应用：支持添加任务、勾选完成、删除、按全部/进行中/已完成筛选，并显示完成进度。数据保存在本地。',
  },
  {
    icon: '🎮',
    name: '记忆翻牌',
    desc: '4x4 翻牌配对，记录步数与成绩',
    prompt:
      '做一个记忆翻牌小游戏：4x4 卡片，点击翻开两张，配对成功保持翻开，记录步数和用时，通关后显示成绩。',
  },
  {
    icon: '🎞️',
    name: '产品幻灯片',
    desc: '5 页可翻页的产品介绍',
    prompt:
      '做一份可以左右翻页的产品介绍幻灯片，共 5 页：封面、问题、方案、数据、行动号召。支持键盘方向键切换。',
  },
]

export function TemplatesView({ ws }: { ws: Workspace }) {
  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[980px] px-8 py-10">
        <div className="mb-1 flex items-center gap-2">
          <Layers className="h-5 w-5 text-ink2" />
          <h1 className="text-[24px] font-medium tracking-[-0.01em] text-ink1">模板</h1>
        </div>
        <p className="mb-6 text-[12.5px] text-ink2">从一个可用的起点开始，再让团队按你的需求改造。</p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TEMPLATES.map((t) => (
            <div
              key={t.name}
              className="rounded-card border border-[rgba(12,12,12,0.06)] bg-white p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card"
            >
              <div className="mb-3 grid h-20 place-items-center rounded-field bg-[#f6f6f6] text-[26px]">
                {t.icon}
              </div>
              <p className="text-[13px] font-medium text-ink1">{t.name}</p>
              <p className="mt-0.5 text-[10.5px] text-ink3">{t.desc}</p>
              <button
                className="btn-outline mt-3 h-7 w-full text-[11.5px]"
                disabled={ws.running}
                onClick={async () => {
                  const id = await ws.send(t.prompt)
                  if (id) ws.navigate(`/project/${id}`)
                }}
              >
                使用此模板
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 发现                                                                */
/* ------------------------------------------------------------------ */

const DISCOVER = [
  { title: '设备租赁管理台', tag: '内部工具', emoji: '🛠️', prompt: '做一个医疗设备租赁管理台：设备列表、租借状态、归还提醒，支持搜索和按状态筛选，数据本地保存。' },
  { title: '冥想呼吸引导', tag: '健康', emoji: '🧘', prompt: '做一个呼吸引导应用：4-7-8 呼吸节奏的动画圆环、开始/暂停控制、完成次数统计，数据本地保存。' },
  { title: '读书笔记卡片', tag: '效率', emoji: '📚', prompt: '做一个读书笔记应用：新增书名、摘录和评分，以卡片瀑布流展示，支持按评分筛选和搜索。' },
  { title: '数据看板 Demo', tag: '分析', emoji: '📈', prompt: '做一个销售数据看板：本月总额、同比变化、按渠道的柱状图（用 CSS 绘制）、最近订单列表。' },
  { title: '番茄钟', tag: '效率', emoji: '🍅', prompt: '做一个番茄钟：25 分钟专注 + 5 分钟休息循环，环形进度、提示音、今日完成个数统计，数据本地保存。' },
  { title: '团队周报生成器', tag: '协作', emoji: '📝', prompt: '做一个周报生成器：填写本周完成、下周计划、风险项，实时预览格式化后的周报，支持一键复制。' },
]

export function DiscoverView({ ws }: { ws: Workspace }) {
  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[980px] px-8 py-10">
        <div className="mb-1 flex items-center gap-2">
          <Compass className="h-5 w-5 text-ink2" />
          <h1 className="text-[24px] font-medium tracking-[-0.01em] text-ink1">发现</h1>
        </div>
        <p className="mb-6 text-[12.5px] text-ink2">看看别人用 Atoms 做了什么，一键复刻成你自己的项目。</p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {DISCOVER.map((d) => (
            <div
              key={d.title}
              className="group overflow-hidden rounded-card border border-[rgba(12,12,12,0.06)] bg-white shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card"
            >
              <div className="grid h-24 place-items-center bg-gradient-to-br from-[#f6f6f6] to-[#ededed] text-[30px]">
                {d.emoji}
              </div>
              <div className="p-3.5">
                <div className="flex items-center gap-1.5">
                  <p className="text-[12.5px] font-medium text-ink1">{d.title}</p>
                  <span className="rounded-full bg-[rgba(12,12,12,0.05)] px-1.5 py-0.5 text-[9.5px] text-ink2">
                    {d.tag}
                  </span>
                </div>
                <button
                  className="mt-2.5 inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                  disabled={ws.running}
                  onClick={async () => {
                    const id = await ws.send(d.prompt)
                    if (id) ws.navigate(`/project/${id}`)
                  }}
                >
                  试做一个
                  <ArrowRight className="h-2.5 w-2.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 自动化                                                              */
/* ------------------------------------------------------------------ */

export function AutomationsView({ ws }: { ws: Workspace }) {
  const [form, setForm] = useState({ name: '', prompt: '', intervalMinutes: 60 })
  const [open, setOpen] = useState(false)

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[820px] px-8 py-10">
        <div className="mb-1 flex items-center gap-2">
          <Clock3 className="h-5 w-5 text-ink2" />
          <h1 className="text-[24px] font-medium tracking-[-0.01em] text-ink1">自动化</h1>
          <button className="btn-primary ml-auto h-8 text-[12px]" onClick={() => setOpen((v) => !v)}>
            <Plus className="h-3.5 w-3.5" />
            新建
          </button>
        </div>
        <p className="mb-6 text-[12.5px] text-ink2">
          按固定节奏把一条需求送进项目，让团队在你不在的时候继续推进。
        </p>

        {open && (
          <div className="mb-5 space-y-2.5 rounded-card border border-line bg-white p-4 shadow-soft">
            <input
              className="field"
              placeholder="自动化名称，例如：每天更新一次数据看板"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <textarea
              className="field resize-none"
              rows={2}
              placeholder="要发送给团队的需求"
              value={form.prompt}
              onChange={(e) => setForm({ ...form, prompt: e.target.value })}
            />
            <div className="flex items-center gap-2">
              <select
                className="field w-auto"
                value={form.intervalMinutes}
                onChange={(e) => setForm({ ...form, intervalMinutes: Number(e.target.value) })}
              >
                <option value={15}>每 15 分钟</option>
                <option value={60}>每小时</option>
                <option value={360}>每 6 小时</option>
                <option value={1440}>每天</option>
              </select>
              <button
                className="btn-primary ml-auto h-8 text-[12px]"
                disabled={!form.name.trim() || !form.prompt.trim() || !ws.projects.length}
                onClick={() => {
                  void ws.addAutomation({
                    projectId: ws.projects[0].id,
                    name: form.name.trim(),
                    prompt: form.prompt.trim(),
                    intervalMinutes: form.intervalMinutes,
                    enabled: true,
                  })
                  setForm({ name: '', prompt: '', intervalMinutes: 60 })
                  setOpen(false)
                }}
              >
                保存
              </button>
            </div>
            {!ws.projects.length && (
              <p className="text-[10.5px] text-ink3">需要先有一个项目才能挂自动化。</p>
            )}
          </div>
        )}

        {ws.automations.length === 0 ? (
          <div className="grid place-items-center rounded-card border border-dashed border-[rgba(12,12,12,0.14)] bg-white/60 py-16">
            <p className="text-[13px] text-ink2">还没有自动化</p>
            <p className="mt-1 text-[11.5px] text-ink3">新建一条，让团队定时推进</p>
          </div>
        ) : (
          <div className="space-y-2">
            {ws.automations.map((a) => {
              const project = ws.projects.find((p) => p.id === a.projectId)
              return (
                <div
                  key={a.id}
                  className="flex items-center gap-3 rounded-card border border-line bg-white px-4 py-3 shadow-soft"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-primaryTint text-primary">
                    <Clock3 className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium text-ink1">{a.name}</p>
                    <p className="truncate text-[10.5px] text-ink3">
                      {project?.name ?? '未知项目'} · 每 {a.intervalMinutes} 分钟
                      {a.lastRunAt ? ` · 上次 ${formatRelative(a.lastRunAt)}` : ''}
                    </p>
                  </div>
                  <button
                    className="rounded-full px-2.5 py-1 text-[10.5px] text-ink2 hover:bg-[#f3f3f3]"
                    onClick={() => {
                      ws.markAutomationRun(a.id)
                      if (project) {
                        ws.navigate(`/project/${project.id}`)
                        void ws.send(a.prompt)
                      }
                    }}
                  >
                    立即运行
                  </button>
                  <button
                    onClick={() => void ws.toggleAutomation(a.id)}
                    className={`h-4 w-7 rounded-full p-[2px] transition-colors ${
                      a.enabled ? 'bg-primary' : 'bg-[rgba(12,12,12,0.16)]'
                    }`}
                  >
                    <span
                      className={`block h-3 w-3 rounded-full bg-white transition-transform ${
                        a.enabled ? 'translate-x-3' : ''
                      }`}
                    />
                  </button>
                  <button
                    className="grid h-6 w-6 place-items-center rounded-full text-ink3 hover:bg-red-50 hover:text-red-500"
                    onClick={() => void ws.deleteAutomation(a.id)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 分析                                                                */
/* ------------------------------------------------------------------ */

export function AnalyticsView({ ws }: { ws: Workspace }) {
  const [all, setAll] = useState<Version[]>([])

  useEffect(() => {
    void versionsRepo.listAll().then(setAll)
  }, [ws.versions.length])

  const stats = useMemo(() => {
    const byProject = new Map<string, number>()
    for (const v of all) byProject.set(v.projectId, (byProject.get(v.projectId) ?? 0) + 1)
    const last7 = Array.from({ length: 7 }, (_, i) => {
      const day = new Date()
      day.setHours(0, 0, 0, 0)
      day.setDate(day.getDate() - (6 - i))
      const next = new Date(day)
      next.setDate(next.getDate() + 1)
      const count = all.filter((v) => v.createdAt >= day.getTime() && v.createdAt < next.getTime()).length
      return { label: `${day.getMonth() + 1}/${day.getDate()}`, count }
    })
    const max = Math.max(1, ...last7.map((d) => d.count))
    return {
      projects: ws.projects.length,
      versions: all.length,
      lines: all.reduce(
        (n, v) => n + v.files.reduce((m, f) => m + f.content.split('\n').length, 0),
        0,
      ),
      last7,
      max,
      top: [...byProject.entries()]
        .map(([id, count]) => ({ name: ws.projects.find((p) => p.id === id)?.name ?? '已删除项目', count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
    }
  }, [all, ws.projects])

  const cards = [
    { label: '项目数', value: stats.projects, icon: FolderOpen },
    { label: '版本数', value: stats.versions, icon: Layers },
    { label: '累计代码行', value: stats.lines, icon: TrendingUp },
    { label: '剩余积分', value: ws.settings.credits, icon: Sparkles },
  ]

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[900px] px-8 py-10">
        <div className="mb-6 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-ink2" />
          <h1 className="text-[24px] font-medium tracking-[-0.01em] text-ink1">分析</h1>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {cards.map((c) => (
            <div key={c.label} className="rounded-card border border-[rgba(12,12,12,0.06)] bg-white p-4 shadow-soft">
              <c.icon className="mb-2 h-4 w-4 text-ink3" />
              <p className="text-[22px] font-medium tabular-nums text-ink1">{c.value}</p>
              <p className="text-[10.5px] text-ink3">{c.label}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-card border border-line bg-white p-4 shadow-soft">
            <p className="mb-4 text-[12.5px] font-medium text-ink1">最近 7 天产出</p>
            <div className="flex h-32 items-end gap-2">
              {stats.last7.map((d) => (
                <div key={d.label} className="flex flex-1 flex-col items-center gap-1.5">
                  <div
                    className="w-full rounded-t-md bg-primary/80 transition-all"
                    style={{ height: `${Math.max(4, (d.count / stats.max) * 96)}px` }}
                    title={`${d.count} 个版本`}
                  />
                  <span className="text-[9px] text-ink3">{d.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-card border border-line bg-white p-4 shadow-soft">
            <p className="mb-3 text-[12.5px] font-medium text-ink1">版本最多的项目</p>
            {stats.top.length === 0 && <p className="text-[11.5px] text-ink3">暂无数据</p>}
            <div className="space-y-2">
              {stats.top.map((t) => (
                <div key={t.name} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink2">{t.name}</span>
                  <span className="h-1.5 w-24 overflow-hidden rounded-full bg-[rgba(12,12,12,0.06)]">
                    <span
                      className="block h-full rounded-full bg-primary"
                      style={{ width: `${Math.min(100, (t.count / (stats.top[0]?.count || 1)) * 100)}%` }}
                    />
                  </span>
                  <span className="w-5 text-right font-mono text-[10.5px] text-ink3">{t.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 已发布页面                                                          */
/* ------------------------------------------------------------------ */

export function PublishedView({ ws, projectId }: { ws: Workspace; projectId: string }) {
  const [html, setHtml] = useState<string | null>(null)
  const [missing, setMissing] = useState(false)
  const project = ws.projects.find((p) => p.id === projectId)

  useEffect(() => {
    if (!project) {
      setMissing(true)
      return
    }
    ;(async () => {
      const list = await versionsRepo.list(projectId)
      const target =
        list.find((v) => v.id === project.publishedVersionId) ?? list[list.length - 1]
      const entry = target?.files.find((f) => f.path === ENTRY_PATH)
      if (entry) setHtml(entry.content)
      else setMissing(true)
    })()
  }, [project, projectId])

  if (missing) {
    return (
      <div className="grid h-full place-items-center bg-canvas">
        <div className="text-center">
          <p className="text-[14px] text-ink1">这个页面不存在或已下架</p>
          <a href="#/" className="mt-2 inline-block text-[12px] text-primary hover:underline">
            回到 Atoms
          </a>
        </div>
      </div>
    )
  }

  if (!html) {
    return (
      <div className="grid h-full place-items-center bg-canvas text-[12.5px] text-ink3">
        正在加载线上版本…
      </div>
    )
  }

  return (
    <iframe
      title={project?.name ?? 'published'}
      srcDoc={scopeHtml(html, projectId)}
      sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-downloads"
      className="h-full w-full border-0 bg-white"
    />
  )
}
