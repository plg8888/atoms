import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Heart,
  Menu,
  Minus,
  Play,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AGENTS, AGENT_ORDER } from '../agent/roster'
import TeamDemo from './TeamDemo'

/* ------------------------------------------------------------------ */
/* 静态内容                                                             */
/* ------------------------------------------------------------------ */

const PROMO_END = new Date('2026-12-31T23:59:59+08:00').getTime()

const NAV_MENUS: Record<string, { label: string; desc?: string; prompt?: string }[]> = {
  产品: [
    { label: '网页版与 app', desc: '构建可在正式环境运行的网站或 app', prompt: '为一个 AI 笔记工具做营销落地页：首屏标题、三大卖点、用户评价、定价和 FAQ。' },
    { label: '游戏', desc: '将创意变成可玩的游戏', prompt: '做一个记忆翻牌小游戏：4x4 卡片，点击翻开两张，配对成功保持翻开，记录步数和用时。' },
    { label: '视频', desc: '生成有声视频', prompt: '做一个视频脚本工作台：按场景列出分镜、旁白和时间轴，可本地保存。' },
    { label: '幻灯片', desc: '将简报转化为演示', prompt: '做一份 6 页产品介绍幻灯片，支持左右方向键翻页，深色背景。' },
  ],
  解决方案: [
    { label: '构建控制台和批准 app', desc: '适用于工作' },
    { label: '搭建网站并设置在线预订', desc: '适用于小型企业' },
    { label: '通过落地页或最小可行产品验证想法', desc: '创始人' },
    { label: '制作功能流程原型并进行测试', desc: '产品经理' },
  ],
  提示词: [
    { label: '热门', desc: '本周社区最常使用的提示词' },
    { label: '营销网站', desc: '落地页、官网、活动页' },
    { label: '内部工具', desc: '表单、审批、库存' },
    { label: '数据看板', desc: '指标、图表、排行榜' },
  ],
  资源: [
    { label: '发现', desc: '浏览共享项目' },
    { label: '社区', desc: '加入我们的 Discord 社区' },
    { label: '博客', desc: '新闻与故事' },
    { label: '帮助中心', desc: '指南与答案' },
  ],
}

const TRUST = {
  map: '170+',
  stars: '16.8万',
  papers: '约 30 篇',
  builders: '1M+',
}

const TEAM = AGENT_ORDER.map((id) => AGENTS[id])

const CAPABILITIES = [
  {
    icon: Search,
    title: '调研',
    desc: 'Iris 用深度研究把模糊想法变成可验证的机会。',
  },
  {
    icon: Sparkles,
    title: '设计',
    desc: 'Bob 与 Emma 负责信息架构与视觉一致性。',
  },
  {
    icon: Minus,
    title: '编程',
    desc: 'Alex 把结构落成可运行的前端、后端与部署配置。',
  },
  {
    icon: ArrowUpRight,
    title: '增长',
    desc: 'Sarah、David、Adrian 让产品被找到、被理解、被转化。',
  },
]

const PILL_FEATURES = ['真实应用，不只是演示', '商业工具包，尽在一处', '获得付费客户和收入', '始终拥有完整所有权']

const FEATURES = [
  {
    id: 'editor',
    title: '可视化编辑器',
    desc: '精准实现你的设计。一个可视化编辑器，可快速调整布局和组件。',
  },
  { id: 'cloud', title: 'Atoms云', desc: '内置数据库、用户登录、文件存储与可扩展托管。' },
  { id: 'race', title: '竞赛模式', desc: '在多个模型上运行你的 prompt，即刻获得最佳版本。' },
  { id: 'ai', title: '即时 AI 集成', desc: '一句描述就接入模型能力，无需自己写调用层。' },
  { id: 'seo', title: 'SEO 智能体', desc: '自动生成标题、描述与结构化数据，带来自然流量。' },
  { id: 'ads', title: '广告专家', desc: '自动创建和优化投放系列，用更少投入换取增长。' },
  { id: 'more', title: '更多功能', desc: '自定义域名、版本回滚、团队协作与一键发布。' },
]

const PLANS = [
  {
    name: 'Basic',
    tagline: '适合独立创作者和轻量级项目',
    monthly: 20,
    yearly: 11,
    credits: 100,
    features: ['所有免费版特性', '2 个工作区', '私密项目与源码下载', '全部模型可用'],
    dark: false,
  },
  {
    name: 'Pro',
    tagline: '适合普通创作者和小型团队',
    monthly: 50,
    yearly: 32.5,
    credits: 250,
    features: ['Basic 全部特性', '5 个工作区', '自定义域名', '无限后端调用', '优先支持'],
    dark: false,
  },
  {
    name: 'Max',
    tagline: '更多产出，更强的团队协作',
    monthly: 200,
    yearly: 120,
    credits: 1000,
    features: ['Pro 全部特性', '20 个工作区', '无限计算资源', '竞赛模式', '提前使用最新特性'],
    dark: true,
  },
]

const FAQS = [
  { q: 'Atoms 到底是什么？', a: 'Atoms 是一个多智能体工作台。你描述想要的结果，一个由产品经理、架构师、工程师、研究员和增长专家组成的 AI 团队会拆解任务、并行协作，并把成果交付成可访问的产品。' },
  { q: '我不会写代码，也能用吗？', a: '可以。你只需要说清楚目标和约束，Mike 会把任务分派给合适的专家。构建完成后可以直接预览、发布，或者导出源码继续修改。' },
  { q: '生成的东西可以上线吗？', a: '可以。每次构建都会产出一个完整、可运行的版本，点击发布即可得到可访问链接，也可以导出为单文件 HTML 自行托管。' },
  { q: '我的数据会被用来训练模型吗？', a: '不会。项目默认保存在你自己的浏览器本地，是否接入模型、接入哪一家模型都由你在设置里决定。' },
  { q: '免费版和付费版有什么区别？', a: '免费版可以体验完整的团队协作流程，但每月积分和可用模型有限。付费版提供更高积分、更多工作区、自定义域名和优先支持。' },
  { q: '可以随时取消订阅吗？', a: '可以。订阅按期计费，随时可取消，取消后仍然可以使用到当前周期结束。' },
]

const FOOTER = [
  {
    title: '产品',
    links: ['定价', 'AI Agents', '模型', '帮助中心', '资源', 'Atoms Router', '模板', '发现', '用例', '比较', '博客', 'GitHub'],
  },
  { title: '公司', links: ['关于我们', '加入我们', 'MetaGPT', 'OpenManus', 'Foundation Agents', '隐私政策', '服务条款'] },
  { title: '社区', links: ['探索者计划', 'X / Twitter', 'LinkedIn', 'Discord'] },
]

/* ------------------------------------------------------------------ */
/* 基础组件                                                             */
/* ------------------------------------------------------------------ */

function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      <svg viewBox="0 0 24 24" className={`h-[18px] w-[18px] ${light ? 'text-white' : 'text-ink1'}`} fill="none">
        <path
          d="M6.6 19.1c.1-1.3 2.4-2.1 5.1-1.9 2.7.2 4.8 1.4 4.7 2.6-.1 1.3-2.4 2.1-5.1 1.9-2.7-.2-4.8-1.4-4.7-2.6zM16.7 12.1c.6-2.8 2.5-4.8 4.1-4.4 1.6.4 2.4 3 1.8 5.8-.6 2.8-2.5 4.8-4.1 4.4-1.6-.4-2.4-3-1.8-5.8zM2.6 6.5C4.5 2.5 8.3.4 11 .7c2.7.3 3.3 3.5 1.4 7.6-1.9 4-5.7 6.2-8.4 5.9-2.7-.3-3.3-3.6-1.4-7.7zM13.8 1.2c.4-.6 2.3-.1 4.1 1.1 1.9 1.2 3 2.8 2.6 3.4-.4.6-2.3.1-4.1-1.1-1.9-1.2-3-2.8-2.6-3.4z"
          fill="currentColor"
        />
      </svg>
      <span className={`text-[17px] font-semibold tracking-[-0.03em] ${light ? 'text-white' : 'text-ink1'}`}>
        Atoms
      </span>
    </span>
  )
}

function BluePill({
  children,
  onClick,
  className = '',
}: {
  children: React.ReactNode
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-[12.5px] font-medium text-white transition-all hover:brightness-105 active:scale-[0.98] ${className}`}
    >
      {children}
    </button>
  )
}

/* 固定悬浮的「从模板开始」卡片 */
function TemplateGuide({ onStart, hidden }: { onStart: (prompt?: string) => void; hidden?: boolean }) {
  return (
    <button
      onClick={() => onStart('用模板帮我做一个 SaaS 落地页，参考现代 SaaS 官网的结构和配色。')}
      className={`fixed bottom-6 right-6 z-[60] hidden w-[286px] items-center gap-3 rounded-[20px] border border-[rgba(12,12,12,0.08)] bg-white/95 p-3 text-left shadow-[0_16px_40px_-12px_rgba(12,12,12,0.24)] backdrop-blur transition-all duration-200 hover:-translate-y-0.5 lg:flex ${
        hidden ? 'pointer-events-none translate-y-4 opacity-0' : ''
      }`}
    >
      <span className="relative h-[52px] w-[52px] flex-none">
        <img src="/landing/preview-studio.svg" alt="" className="absolute left-0 top-1 h-[46px] w-[34px] -rotate-6 rounded-[5px] object-cover shadow-sm" />
        <img src="/landing/preview-shop.svg" alt="" className="absolute left-[14px] top-0 h-[46px] w-[34px] rotate-3 rounded-[5px] object-cover shadow-sm" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium text-ink1">从模板开始</span>
        <span className="mt-0.5 block text-[10.5px] leading-snug text-ink3">
          开始构建，解锁你的 26 美元启动基金
        </span>
      </span>
      <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-[#f0f0f0] text-ink2">
        <ArrowRight className="h-3.5 w-3.5" />
      </span>
    </button>
  )
}

/* 倒计时 */
function Countdown({ className = '' }: { className?: string }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const left = Math.max(0, PROMO_END - now)
  const days = Math.floor(left / 86400000)
  const hours = Math.floor((left % 86400000) / 3600000)
  const mins = Math.floor((left % 3600000) / 60000)
  const secs = Math.floor((left % 60000) / 1000)
  const cells: [number, string][] = [
    [days, 'DAY'],
    [hours, 'HRS'],
    [mins, 'MIN'],
    [secs, 'SEC'],
  ]
  return (
    <div className={`flex items-end gap-1.5 ${className}`}>
      {cells.map(([v, label], i) => (
        <span key={label} className="flex items-end gap-1.5">
          <span className="flex flex-col items-center">
            <span className="flex h-[44px] w-[44px] items-center justify-center rounded-[9px] bg-[#2a0a11]/95 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
              <span className="font-mono text-[18px] font-semibold leading-none text-white">
                {String(v).padStart(2, '0')}
              </span>
            </span>
            <span className="mt-1.5 text-[8px] tracking-[0.14em] text-white/55">{label}</span>
          </span>
          {i < cells.length - 1 && <span className="pb-5 text-[14px] text-white/40">:</span>}
        </span>
      ))}
    </div>
  )
}

/* 斜置的项目预览卡 */
function TiltCard({
  src,
  className,
  rotate,
}: {
  src: string
  className: string
  rotate: number
}) {
  return (
    <div className={`absolute overflow-hidden rounded-[14px] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] ${className}`} style={{ transform: `rotate(${rotate}deg)` }}>
      <img src={src} alt="" className="h-full w-full object-cover" />
    </div>
  )
}

/* 雪点 */
function Snow() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        left: [8, 22, 34, 66, 78, 90, 48][i],
        top: [12, 58, 24, 18, 66, 40, 78][i],
        size: [26, 16, 20, 24, 18, 14, 12][i],
        delay: i * 1.3,
        opacity: [0.55, 0.35, 0.45, 0.5, 0.3, 0.4, 0.25][i],
      })),
    [],
  )
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {flakes.map((f, i) => (
        <img
          key={i}
          src="/landing/snowflake.webp"
          alt=""
          className="landing-snow absolute"
          style={{
            left: `${f.left}%`,
            top: `${f.top}%`,
            width: f.size,
            opacity: f.opacity,
            animationDelay: `${f.delay}s`,
          }}
        />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 模型 & 社区作品                                                      */
/* ------------------------------------------------------------------ */

const SMALL_MODELS = [
  {
    name: 'Atoms Creator',
    desc: '文生图、短视频与剪辑台，一站出片',
    tag: '创作',
    path: '/create',
    art: 'banana' as const,
  },
  {
    name: 'GPT6.3 Astra',
    desc: '一句提示词，打造可玩的 3D 游戏',
    tag: '3D',
    path: '/game',
    art: 'astra' as const,
  },
  {
    name: 'Nano Banana 3',
    desc: '选择并修改图片的任意部分',
    tag: '图像',
    path: '/image',
    art: 'banana' as const,
  },
  {
    name: 'Atoms Video',
    desc: '将文本或图片转为有声视频',
    tag: '视频',
    path: '/video',
    art: 'video' as const,
  },
  {
    name: 'Seed Audio 1.5',
    desc: '六种语音，一键翻译',
    tag: '音频',
    path: '/video',
    art: 'audio' as const,
  },
]

type Pattern = 'peaks' | 'grid' | 'waves' | 'bars' | 'orb' | 'slides' | 'dots'

interface Work {
  title: string
  author: string
  tags: string[]
  likes: string
  meta?: string
  art: { from: string; to: string; accent: string; pattern: Pattern }
}

const WORKS: Work[] = [
  {
    title: 'Starry Nightrider',
    author: 'Ebby Amir',
    tags: ['热门', '3D 渲染', '社区项目'],
    likes: '2.4k',
    meta: '00:32',
    art: { from: '#101a3a', to: '#3a2a63', accent: '#8fb6ff', pattern: 'peaks' },
  },
  {
    title: 'Cinderwatch',
    author: 'Alpine Studio',
    tags: ['热门', '3D 渲染'],
    likes: '1.8k',
    meta: '00:45',
    art: { from: '#2a0f16', to: '#8a3b2e', accent: '#ffb079', pattern: 'orb' },
  },
  {
    title: 'Alpine Outpost',
    author: 'Nora Lin',
    tags: ['3D 渲染'],
    likes: '980',
    meta: '00:18',
    art: { from: '#12303a', to: '#6b9aa8', accent: '#d8f1ff', pattern: 'peaks' },
  },
  {
    title: 'Isometric Diorama',
    author: 'Studio Kite',
    tags: ['3D 渲染'],
    likes: '1.2k',
    meta: '00:24',
    art: { from: '#1c2434', to: '#4b6b8a', accent: '#9ad8ff', pattern: 'grid' },
  },
  {
    title: 'Afterimage',
    author: 'Atoms Business',
    tags: ['Business 专区', '热门'],
    likes: '3.4k',
    art: { from: '#2b1533', to: '#8c3d63', accent: '#ffb3d1', pattern: 'waves' },
  },
  {
    title: 'Starloft Planetarium',
    author: 'Atoms Business',
    tags: ['Business 专区'],
    likes: '2.1k',
    art: { from: '#0d1030', to: '#43308a', accent: '#c0a4ff', pattern: 'orb' },
  },
  {
    title: 'Kiln & Lake',
    author: 'Atoms Business',
    tags: ['Business 专区'],
    likes: '1.5k',
    art: { from: '#2a241c', to: '#8c6b45', accent: '#f1d3a3', pattern: 'peaks' },
  },
  {
    title: 'Neon Storefront',
    author: 'Ada Yu',
    tags: ['广告与营销', '热门'],
    likes: '2.7k',
    meta: '00:15',
    art: { from: '#170d2a', to: '#6a1f7a', accent: '#ff5fd2', pattern: 'grid' },
  },
  {
    title: 'Serum Launch Film',
    author: 'Northwind',
    tags: ['广告与营销'],
    likes: '1.1k',
    meta: '00:30',
    art: { from: '#0f1f2a', to: '#3d7a8c', accent: '#9ff0ff', pattern: 'waves' },
  },
  {
    title: 'Night Drive',
    author: 'Kenji',
    tags: ['热门', 'Claude Fable'],
    likes: '3.1k',
    meta: '00:45',
    art: { from: '#0b0b1c', to: '#43214a', accent: '#ff7ab0', pattern: 'waves' },
  },
  {
    title: 'Dawn Over Kyoto',
    author: 'Mira',
    tags: ['热门', 'Claude Fable'],
    likes: '2.2k',
    meta: '00:38',
    art: { from: '#31202c', to: '#c9736a', accent: '#ffd6b8', pattern: 'peaks' },
  },
  {
    title: 'Q4 Growth Deck',
    author: 'Atoms Office',
    tags: ['Atoms Office Studio'],
    likes: '760',
    meta: '12 页',
    art: { from: '#f2f2f4', to: '#c9d3e6', accent: '#4267ff', pattern: 'slides' },
  },
  {
    title: 'Atoms Office Studio',
    author: 'Atoms Office',
    tags: ['Atoms Office Studio'],
    likes: '1.3k',
    meta: '9 页',
    art: { from: '#e8eefc', to: '#b6c8f0', accent: '#2b3d8f', pattern: 'slides' },
  },
  {
    title: 'US Hospital Capacity Atlas',
    author: 'Civic Lab',
    tags: ['数据分析'],
    likes: '1.9k',
    art: { from: '#0f1b2c', to: '#245a7a', accent: '#79e0ff', pattern: 'bars' },
  },
  {
    title: 'Global Coffee Trade',
    author: 'Civic Lab',
    tags: ['数据分析'],
    likes: '1.4k',
    art: { from: '#241a12', to: '#7a5232', accent: '#ffca8a', pattern: 'bars' },
  },
  {
    title: 'Paper Planes',
    author: 'Jonas',
    tags: ['应用', '社区项目'],
    likes: '640',
    art: { from: '#1d2a3a', to: '#6a8aa8', accent: '#e8f4ff', pattern: 'dots' },
  },
  {
    title: 'Lumen Notes',
    author: 'Rina',
    tags: ['应用', '社区项目'],
    likes: '880',
    art: { from: '#2a1f2e', to: '#7a5f8c', accent: '#e6c3ff', pattern: 'dots' },
  },
  {
    title: 'Tidepool',
    author: 'Kai',
    tags: ['应用', '社区项目'],
    likes: '1.0k',
    art: { from: '#0e2426', to: '#2f7a72', accent: '#8ff0d8', pattern: 'waves' },
  },
]

const WORK_TABS = ['热门', '应用', '3D 渲染', '广告与营销', 'Business 专区', 'Claude Fable', '社区项目', 'Atoms Office Studio', '数据分析']

const TAB_DESC: Record<string, string> = {
  热门: '探索热门短视频：社区里播放与收藏最多的短片。',
  应用: '能直接用的工具：记录、协作、轻量后台。',
  '3D 渲染': '可交互的 3D 场景与渲染作品。',
  广告与营销: '品牌片、投放素材与活动页。',
  'Business 专区': '行业模板与可商用的业务站点。',
  'Claude Fable': '用 Claude Fable 构建的视频与叙事作品。',
  社区项目: '社区成员公开分享的项目。',
  'Atoms Office Studio': '幻灯片、简报与文档模板。',
  数据分析: '把公开数据变成可读的看板。',
}

const BUSINESS_TEMPLATES = [
  { name: 'Afterimage', desc: '影像工作室官网 · 作品集与预约', prompt: '做一个影像工作室的官网：全屏作品集、导演介绍、设备清单和预约表单。', art: 'waves' as Pattern },
  { name: 'Starloft Planetarium', desc: '天文馆票务 · 场次与会员', prompt: '做一个天文馆官网：今日天象、场次购票、会员权益和交通指引。', art: 'orb' as Pattern },
  { name: 'Kiln & Lake', desc: '陶艺品牌 · 商品与课程', prompt: '做一个陶艺品牌官网：器皿商品、线下课程报名和品牌故事。', art: 'peaks' as Pattern },
]

const CREATORS = [
  { name: 'Ebby Amir', handle: '@ebby', works: 48, from: '#ff9a6b', to: '#ff4d8d', glyph: 'E' },
  { name: 'Meng To', handle: '@mengto', works: 32, from: '#8fb6ff', to: '#5b6bff', glyph: 'M' },
  { name: 'Viktor Oddy', handle: '@oddy', works: 26, from: '#9be6c4', to: '#3fb27f', glyph: 'V' },
  { name: 'Ada Yu', handle: '@ada', works: 19, from: '#e6c3ff', to: '#8f5cff', glyph: 'A' },
]

function workPath(w: Work) {
  switch (w.tags[0]) {
    case '3D 渲染':
      return '/game'
    case '热门':
    case '广告与营销':
    case 'Claude Fable':
      return '/video'
    case '社区项目':
      return '/discover'
    default:
      return '/app'
  }
}

function SmallModelArt({ kind }: { kind: 'astra' | 'banana' | 'video' | 'audio' }) {
  if (kind === 'astra') {
    return (
      <span className="absolute inset-0 block bg-[radial-gradient(120%_110%_at_50%_0%,#2c2452,#0a0916)]">
        <svg viewBox="0 0 300 140" className="absolute inset-0 h-full w-full opacity-50" preserveAspectRatio="none">
          {[0, 1, 2, 3, 4].map((i) => (
            <line key={`h${i}`} x1="0" y1={88 + i * 13} x2="300" y2={88 + i * 13} stroke="#7c6bff" strokeWidth="0.8" />
          ))}
          {[-3, -2, -1, 0, 1, 2, 3].map((i) => (
            <line key={`v${i}`} x1={150 + i * 14} y1="88" x2={150 + i * 74} y2="140" stroke="#7c6bff" strokeWidth="0.8" />
          ))}
        </svg>
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <span
            className="float-slow block h-11 w-11"
            style={{
              clipPath: 'polygon(50% 0,100% 50%,50% 100%,0 50%)',
              background: 'linear-gradient(150deg,#e4d6ff,#7c5cff)',
              filter: 'drop-shadow(0 0 14px rgba(160,120,255,0.9))',
            }}
          />
        </span>
        <span className="absolute left-2 bottom-2 rounded-full bg-black/40 px-2 py-[2px] font-mono text-[8px] text-white/70">
          three.js · 60fps
        </span>
      </span>
    )
  }
  if (kind === 'banana') {
    return (
      <span className="absolute inset-0 block bg-[linear-gradient(135deg,#f7d9b0,#dfa06c)]">
        <span className="absolute inset-y-0 right-0 block w-1/2 bg-[linear-gradient(135deg,#c9a8f0,#7c5cff)]" />
        <span className="absolute left-[16%] top-[22%] block h-[48%] w-[40%] rounded-[6px] border-2 border-dashed border-white/90" />
        <span className="absolute left-[52%] top-[54%] block h-3 w-3 rounded-full bg-white shadow-[0_0_0_5px_rgba(255,255,255,0.28)]" />
        <span className="absolute right-2 top-2 rounded-full bg-black/40 px-2 py-[2px] text-[8.5px] text-white/85">选区 18%</span>
      </span>
    )
  }
  if (kind === 'video') {
    return (
      <span className="absolute inset-0 block bg-[linear-gradient(120deg,#0f1729,#33507d)]">
        <span className="absolute inset-y-0 left-0 block w-3 bg-[repeating-linear-gradient(180deg,transparent_0_6px,rgba(255,255,255,0.3)_6px_10px)]" />
        <span className="absolute inset-y-0 right-0 block w-3 bg-[repeating-linear-gradient(180deg,transparent_0_6px,rgba(255,255,255,0.3)_6px_10px)]" />
        <span className="absolute inset-x-4 bottom-3 flex items-end gap-[3px]">
          {Array.from({ length: 26 }, (_, i) => (
            <span
              key={i}
              className="block w-[3px] rounded-full bg-white/60"
              style={{ height: 4 + ((i * 17) % 22) }}
            />
          ))}
        </span>
        <span className="absolute left-1/2 top-[42%] grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#111]">
          <Play className="ml-0.5 h-3 w-3 fill-current" />
        </span>
      </span>
    )
  }
  return (
    <span className="absolute inset-0 flex items-end justify-center gap-[3px] bg-[linear-gradient(140deg,#0e1c28,#1e5a6a)] px-4 pb-5">
      {Array.from({ length: 26 }, (_, i) => (
        <span
          key={i}
          className="wave-bar block w-[3px] rounded-full bg-[#8ff0d8]"
          style={{ height: `${16 + ((i * 13) % 58)}%`, animationDelay: `${i * 0.055}s`, opacity: 0.45 + ((i * 7) % 5) / 10 }}
        />
      ))}
      <span className="absolute left-2 top-2 rounded-full bg-black/35 px-2 py-[2px] text-[8.5px] text-white/80">6 种语音</span>
    </span>
  )
}

function WorkArt({ art }: { art: Work['art'] }) {
  return (
    <span
      className="absolute inset-0 block"
      style={{ background: `linear-gradient(150deg, ${art.from}, ${art.to})` }}
    >
      <svg viewBox="0 0 320 200" preserveAspectRatio="none" className="h-full w-full">
        {art.pattern === 'peaks' && (
          <>
            <circle cx="252" cy="46" r="20" fill="#fff" opacity="0.5" />
            <path d="M0 150 L64 84 L118 132 L176 66 L246 142 L320 92 L320 200 L0 200Z" fill={art.accent} opacity="0.35" />
            <path d="M0 174 L54 130 L124 168 L196 118 L268 164 L320 138 L320 200 L0 200Z" fill={art.accent} opacity="0.6" />
          </>
        )}
        {art.pattern === 'grid' && (
          <>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <line key={`h${i}`} x1="0" y1={110 + i * 18} x2="320" y2={110 + i * 18} stroke={art.accent} strokeWidth="1" opacity="0.35" />
            ))}
            {[-3, -2, -1, 0, 1, 2, 3].map((i) => (
              <line key={`v${i}`} x1={160 + i * 22} y1="110" x2={160 + i * 80} y2="200" stroke={art.accent} strokeWidth="1" opacity="0.3" />
            ))}
            <rect x="120" y="52" width="80" height="52" rx="6" fill={art.accent} opacity="0.5" />
          </>
        )}
        {art.pattern === 'waves' && (
          <>
            <circle cx="80" cy="52" r="26" fill={art.accent} opacity="0.45" />
            {[0, 1, 2, 3].map((i) => (
              <path
                key={i}
                d={`M0 ${112 + i * 20} C 60 ${88 + i * 20}, 100 ${140 + i * 20}, 160 ${112 + i * 20} S 260 ${84 + i * 20}, 320 ${112 + i * 20}`}
                fill="none"
                stroke={art.accent}
                strokeWidth="1.6"
                opacity={0.5 - i * 0.08}
              />
            ))}
          </>
        )}
        {art.pattern === 'bars' && (
          <>
            {[38, 72, 54, 96, 66, 118, 84].map((h, i) => (
              <rect
                key={i}
                x={26 + i * 40}
                y={168 - h}
                width="20"
                height={h}
                rx="3"
                fill={art.accent}
                opacity={0.35 + i * 0.08}
              />
            ))}
            <line x1="20" y1="170" x2="300" y2="170" stroke={art.accent} strokeWidth="1.4" opacity="0.5" />
          </>
        )}
        {art.pattern === 'orb' && (
          <>
            <circle cx="160" cy="104" r="62" fill={art.accent} opacity="0.18" />
            <circle cx="160" cy="104" r="40" fill={art.accent} opacity="0.4" />
            <circle cx="160" cy="104" r="18" fill="#fff" opacity="0.55" />
            <ellipse cx="160" cy="104" rx="86" ry="18" fill="none" stroke={art.accent} strokeWidth="1.4" opacity="0.45" />
          </>
        )}
        {art.pattern === 'slides' && (
          <>
            <rect x="26" y="42" width="160" height="100" rx="7" fill={art.accent} opacity="0.16" />
            <rect x="46" y="30" width="160" height="100" rx="7" fill="#fff" opacity="0.65" />
            <rect x="66" y="46" width="70" height="8" rx="4" fill={art.accent} opacity="0.7" />
            <rect x="66" y="62" width="110" height="5" rx="2.5" fill={art.accent} opacity="0.35" />
            <rect x="66" y="74" width="90" height="5" rx="2.5" fill={art.accent} opacity="0.35" />
            <rect x="66" y="94" width="56" height="22" rx="4" fill={art.accent} opacity="0.5" />
          </>
        )}
        {art.pattern === 'dots' && (
          <>
            {Array.from({ length: 42 }, (_, i) => (
              <circle
                key={i}
                cx={24 + (i % 7) * 44}
                cy={38 + Math.floor(i / 7) * 26}
                r={2 + ((i * 7) % 4)}
                fill={art.accent}
                opacity={0.18 + ((i * 3) % 7) * 0.09}
              />
            ))}
          </>
        )}
      </svg>
      <span className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
    </span>
  )
}

function WorkCard({ work, onClick, fixed }: { work: Work; onClick: () => void; fixed?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`group relative overflow-hidden rounded-[16px] border border-[rgba(12,12,12,0.06)] bg-white text-left shadow-[0_8px_24px_-16px_rgba(12,12,12,0.24)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-18px_rgba(12,12,12,0.3)] ${
        fixed ? 'w-[268px] flex-none' : 'w-full'
      }`}
    >
      <span className="relative block aspect-[16/10] overflow-hidden">
        <span className="absolute inset-0 transition-transform duration-[600ms] group-hover:scale-[1.06]">
          <WorkArt art={work.art} />
        </span>
        <span className="absolute left-2 top-2 rounded-full bg-black/40 px-2 py-[3px] text-[9.5px] text-white/85 backdrop-blur">
          {work.tags[0]}
        </span>
        {work.meta && (
          <span className="absolute right-2 top-2 rounded-full bg-black/40 px-2 py-[3px] font-mono text-[9px] text-white/80 backdrop-blur">
            {work.meta}
          </span>
        )}
        <span className="absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-white/90 text-[#111] shadow-lg">
            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
          </span>
        </span>
        <span className="absolute inset-x-0 bottom-0 h-[2px] overflow-hidden bg-white/25">
          <span className="block h-full w-full origin-left scale-x-0 bg-white transition-transform duration-700 group-hover:scale-x-100" />
        </span>
      </span>
      <span className="block px-2.5 py-2">
        <span className="block truncate text-[12px] font-medium text-ink1">{work.title}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[10px] text-ink3">
          <span className="truncate">{work.author}</span>
          <span className="ml-auto flex flex-none items-center gap-0.5">
            <Heart className="h-2.5 w-2.5" />
            {work.likes}
          </span>
        </span>
      </span>
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* 落地页                                                               */
/* ------------------------------------------------------------------ */

export default function Landing({
  onStart,
  onNavigate,
}: {
  onStart: (prompt: string) => void
  onNavigate: (path: string) => void
}) {
  const [scrolled, setScrolled] = useState(false)
  const [prompt, setPrompt] = useState('')
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [yearly, setYearly] = useState(true)
  const [faqOpen, setFaqOpen] = useState<number | null>(0)
  const [activeFeature, setActiveFeature] = useState(0)
  const [guideHidden, setGuideHidden] = useState(false)
  const [workTab, setWorkTab] = useState('热门')
  const rootRef = useRef<HTMLDivElement>(null)
  const footerRef = useRef<HTMLElement>(null)

  /* 滚动进场 */
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const els = Array.from(root.querySelectorAll('.reveal'))
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in')
            io.unobserve(entry.target)
          }
        })
      },
      { root, threshold: 0.08 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  /* 滚到页脚时收起浮动模板卡 */
  useEffect(() => {
    const el = footerRef.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => setGuideHidden(entry.isIntersecting),
      { root: rootRef.current, rootMargin: '0px 0px 120px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const scrollTo = (id: string) => {
    setMobileOpen(false)
    setOpenMenu(null)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const start = (text?: string) => {
    onStart((text ?? prompt).trim())
    setPrompt('')
  }

  const yearSaving = Math.round((1 - PLANS[1].yearly / PLANS[1].monthly) * 100)
  const dark = !scrolled
  const filtered = WORKS.filter((w) => w.tags.includes(workTab))

  return (
    <div
      ref={rootRef}
      onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 80)}
      className="scroll-thin h-full overflow-y-auto bg-[#f6f6f6]"
    >
      {/* 促销条 */}
      <div
        className="sticky top-0 z-[70] flex h-10 items-center justify-center gap-3 bg-[#861329] px-4 text-white"
        style={{ backgroundImage: 'url(/landing/velvet.png)', backgroundSize: 'cover' }}
      >
        <img src="/landing/snowflake.webp" alt="" className="h-3.5 w-3.5 opacity-70" />
        <span className="text-[11.5px] font-medium tracking-wide">圣诞限时优惠 · 40% 折扣</span>
        <span className="hidden items-center gap-1 sm:flex">
          {[
            ['07', 'D'],
            ['03', 'H'],
            ['29', 'M'],
            ['13', 'S'],
          ].map(([v, u], i) => (
            <span key={u} className="flex items-center gap-0.5">
              <span className="rounded-[3px] bg-black/25 px-1 py-[1px] font-mono text-[10.5px]">
                {v}
                <span className="ml-0.5 text-[7px] text-white/50">{u}</span>
              </span>
              {i < 3 && <span className="text-[9px] text-white/40">:</span>}
            </span>
          ))}
        </span>
        <button
          onClick={() => scrollTo('pricing')}
          className="ml-1 rounded-full bg-white px-3 py-[3px] text-[10.5px] font-medium text-[#861329]"
        >
          领取优惠
        </button>
      </div>

      {/* 导航 */}
      <header
        className={`sticky top-10 z-[65] transition-colors ${
          scrolled ? 'bg-[#f6f6f6]/95 shadow-[0_1px_0_rgba(12,12,12,0.06)] backdrop-blur-xl' : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-14 max-w-[1506px] items-center gap-1 px-4 lg:px-6">
          <button onClick={() => scrollTo('top')} className="mr-3 flex-none">
            <Logo light={dark} />
          </button>

          <nav className={`hidden items-center gap-0.5 text-[13px] lg:flex ${dark ? 'text-white/90' : 'text-ink2'}`}>
            <button
              onClick={() => onNavigate('/templates')}
              className={`rounded-full px-2.5 py-1.5 transition-colors ${dark ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}
            >
              模板
            </button>
            {['产品', '解决方案', '提示词', '资源'].map((label) => (
              <div
                key={label}
                className="relative"
                onMouseEnter={() => setOpenMenu(label)}
                onMouseLeave={() => setOpenMenu(null)}
              >
                <button
                  className={`flex items-center gap-0.5 rounded-full px-2.5 py-1.5 transition-colors ${
                    dark ? 'hover:bg-white/10' : 'hover:bg-black/5'
                  }`}
                >
                  {label}
                  <ChevronDown className={`h-3 w-3 transition-transform ${openMenu === label ? 'rotate-180' : ''}`} />
                </button>
                {openMenu === label && (
                  <div className="absolute left-0 top-full w-[300px] pt-2">
                    <div className="rounded-2xl border border-[rgba(12,12,12,0.08)] bg-white p-1.5 shadow-[0_24px_60px_-20px_rgba(12,12,12,0.3)]">
                      {NAV_MENUS[label].map((item) => (
                        <button
                          key={item.label}
                          onClick={() => (item.prompt ? start(item.prompt) : scrollTo('works'))}
                          className="block w-full rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-[#f4f4f4]"
                        >
                          <span className="block text-[12.5px] font-medium text-ink1">{item.label}</span>
                          {item.desc && <span className="block text-[10.5px] text-ink3">{item.desc}</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
            <button
              onClick={() => scrollTo('pricing')}
              className={`relative rounded-full px-2.5 py-1.5 transition-colors ${
                dark ? 'hover:bg-white/10' : 'hover:bg-black/5'
              }`}
            >
              定价
              <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#ff2a8a] px-1.5 py-[1.5px] text-[8px] font-medium leading-none text-white">
                40% 新客
              </span>
            </button>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => onNavigate('/app')}
              className={`hidden h-8 items-center rounded-full border px-3.5 text-[12.5px] transition-colors sm:inline-flex ${
                dark
                  ? 'border-white/25 text-white/90 hover:bg-white/10'
                  : 'border-[rgba(12,12,12,0.14)] text-ink1 hover:bg-black/5'
              }`}
            >
              登录
            </button>
            <button
              onClick={() => onNavigate('/app')}
              className="inline-flex h-8 items-center rounded-full bg-primary px-3.5 text-[12.5px] font-medium text-white transition-all hover:brightness-105"
            >
              注册
            </button>
            <button
              onClick={() => setMobileOpen((v) => !v)}
              className={`btn-icon lg:hidden ${dark ? 'text-white hover:bg-white/10' : ''}`}
              aria-label="菜单"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-black/5 bg-white px-4 py-2 lg:hidden">
            {[
              ['最新模型', 'models'],
              ['大家为什么信任', 'trust'],
              ['AI 团队', 'team'],
              ['团队演练', 'team-live'],
              ['社区作品', 'works'],
              ['核心能力', 'capabilities'],
              ['功能', 'features'],
              ['定价', 'pricing'],
              ['常见问题', 'faq'],
            ].map(([label, id]) => (
              <button
                key={id}
                onClick={() => scrollTo(id)}
                className="flex w-full items-center justify-between py-2.5 text-[13px] text-ink2"
              >
                {label}
                <ArrowRight className="h-3.5 w-3.5 text-ink3" />
              </button>
            ))}
          </div>
        )}
      </header>

      <div id="top" />

      {/* Hero */}
      <section
        className="relative overflow-hidden bg-[#861329]"
        style={{ backgroundImage: 'url(/landing/red-wall.webp)', backgroundSize: 'cover', backgroundPosition: 'center' }}
      >
        {/* 斜置卡片拼贴 */}
        <div className="pointer-events-none absolute inset-0 hidden overflow-hidden xl:block">
          <TiltCard src="/landing/preview-studio.svg" rotate={-6} className="left-[-58px] top-[64px] h-[214px] w-[308px] brightness-[0.94]" />
          <TiltCard src="/landing/preview-verdant.svg" rotate={-3} className="left-[-46px] top-[306px] h-[204px] w-[296px] brightness-[0.9]" />
          <TiltCard src="/landing/preview-shop.svg" rotate={5} className="right-[-52px] top-[58px] h-[218px] w-[314px] brightness-[0.94]" />
          <TiltCard src="/landing/preview-film.svg" rotate={7} className="right-[-66px] top-[304px] h-[202px] w-[302px] brightness-[0.9]" />
        </div>

        {/* 暗角 */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(115% 95% at 50% 22%, rgba(0,0,0,0) 42%, rgba(0,0,0,0.28) 100%)',
          }}
        />

        <Snow />

        <div className="relative mx-auto flex max-w-[1506px] flex-col items-center px-4 pb-[100px] pt-9 text-center sm:pt-12">
          <img
            src="/landing/merry-christmas.svg"
            alt="Merry Christmas"
            className="h-[118px] w-auto select-none drop-shadow-[0_18px_28px_rgba(48,4,12,0.35)] sm:h-[158px] lg:h-[184px]"
            draggable={false}
          />
          <Countdown className="mt-6" />
          <button
            onClick={() => scrollTo('pricing')}
            className="mt-6 inline-flex h-9 items-center gap-2 rounded-full bg-white pl-4 pr-1 text-[12.5px] font-medium text-[#1a1a1a] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.4)] transition-transform hover:scale-[1.02]"
          >
            最高优惠 40%
            <span className="grid h-7 w-7 place-items-center rounded-full bg-[#111] text-white">
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>

          {/* 输入框 */}
          <div className="relative z-10 mt-12 mb-[-62px] w-full max-w-[724px] text-left">
            <div className="rounded-[24px] border border-[rgba(12,12,12,0.12)] bg-white p-[14px] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)]">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    start()
                  }
                }}
                rows={2}
                placeholder="告知 Atoms 团队你的需求，例如：构建一个内部仪表板来管理我的业务数据…"
                className="w-full resize-none bg-transparent px-1 text-[13.5px] leading-relaxed text-ink1 outline-none placeholder:text-ink3"
              />
              <div className="mt-2 flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-full border border-[rgba(12,12,12,0.12)] text-ink2">
                  <Plus className="h-4 w-4" />
                </span>
                <button
                  onClick={() => start()}
                  className="ml-auto inline-flex h-8 items-center gap-1 rounded-full bg-primary px-3.5 text-[12px] font-medium text-white transition-all hover:brightness-105"
                >
                  开始
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 白色弧形过渡 */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[104px] overflow-hidden">
          <div className="absolute left-1/2 top-[12px] h-[640px] w-[190%] -translate-x-1/2 rounded-[50%] bg-[#f6f6f6]" />
        </div>
      </section>

      {/* 最新模型 */}
      <section id="models" className="scroll-mt-28 bg-[#f6f6f6] pb-16 pt-[60px]">
        <div className="mx-auto max-w-[1506px] px-4 lg:px-6">
          <div className="reveal mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10.5px] font-medium tracking-[0.2em] text-ink3">MODELS</p>
              <h2 className="mt-1.5 text-[26px] font-medium tracking-[-0.025em] text-ink1 sm:text-[32px]">
                最新模型，开箱即用
              </h2>
            </div>
            <p className="max-w-[360px] text-[12px] leading-relaxed text-ink2">
              每个模型都配了可以直接操作的演示，点开卡片就能试，不需要排队，也不需要密钥。
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-[214px_214px]">
            {/* HappyWan */}
            <button
              onClick={() => onNavigate('/video')}
              className="reveal group relative overflow-hidden rounded-[22px] text-left shadow-[0_16px_40px_-24px_rgba(12,12,12,0.4)] sm:col-span-2 lg:col-span-2 lg:row-span-2"
            >
              <span className="absolute inset-0 block" style={{ background: 'linear-gradient(180deg,#150f2e 0%,#3f2452 36%,#a9525c 62%,#f0a163 100%)' }} />
              <span
                className="absolute right-[16%] top-[12%] block h-[210px] w-[210px] rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(255,240,200,0.95) 0%, rgba(255,190,120,0.35) 42%, rgba(255,170,90,0) 70%)',
                }}
              />
              <span className="absolute right-[26%] top-[24%] block h-[44px] w-[44px] rounded-full bg-[#fff6dc] opacity-90" />
              <svg className="absolute inset-x-0 bottom-0 h-[56%] w-full transition-transform duration-700 group-hover:scale-[1.03]" viewBox="0 0 640 260" preserveAspectRatio="none">
                <path d="M0 214 L86 128 L150 186 L246 96 L352 208 L432 138 L530 204 L640 108 L640 260 L0 260Z" fill="#2a1a3c" opacity="0.92" />
                <path d="M0 244 L78 196 L172 236 L266 176 L372 244 L462 190 L556 238 L640 186 L640 260 L0 260Z" fill="#150e22" />
              </svg>
              <span className="absolute inset-0 block bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

              <span className="absolute left-4 top-4 flex items-center gap-1.5">
                <span className="flex items-center gap-1 rounded-full bg-[#ff3b57] px-2 py-[3px] text-[9.5px] font-medium text-white">
                  <span className="h-1 w-1 rounded-full bg-white" />
                  新模型
                </span>
                <span className="rounded-full bg-black/35 px-2 py-[3px] font-mono text-[9px] text-white/80 backdrop-blur">
                  45s · 6 SHOTS · AUDIO
                </span>
              </span>
              <span className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white/15 text-white backdrop-blur transition-transform group-hover:scale-110">
                <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
              </span>

              <span className="absolute inset-x-0 bottom-0 block p-5">
                <span className="flex items-center gap-2">
                  <span className="text-[21px] font-semibold tracking-[-0.02em] text-white">HappyWan</span>
                  <span className="rounded-full border border-white/25 px-2 py-[2px] text-[9.5px] text-white/70">视频</span>
                </span>
                <span className="mt-1.5 block max-w-[430px] text-[12.5px] leading-relaxed text-white/70">
                  只需一个提示词，即可创建长达 45 秒的有声视频：多镜头、交叉溶解、推镜与自动配乐。
                </span>
                <span className="mt-3 flex items-center gap-2">
                  <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 text-[11.5px] font-medium text-[#111]">
                    打开演示
                    <ArrowRight className="h-3 w-3" />
                  </span>
                  <span className="hidden text-[10.5px] text-white/45 sm:inline">Canvas 逐帧渲染 + WebAudio 合成</span>
                </span>
              </span>
            </button>

            {SMALL_MODELS.map((m) => (
              <button
                key={m.name}
                onClick={() => onNavigate(m.path)}
                className="reveal group relative overflow-hidden rounded-[20px] border border-[rgba(12,12,12,0.06)] bg-white text-left transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_38px_-20px_rgba(12,12,12,0.34)]"
              >
                <span className="relative block h-[126px] overflow-hidden">
                  <SmallModelArt kind={m.art} />
                  <span className="absolute left-2 top-2 rounded-full bg-black/40 px-2 py-[2px] text-[8.5px] text-white/80 backdrop-blur">
                    {m.tag}
                  </span>
                </span>
                <span className="block px-3 pb-2.5 pt-2">
                  <span className="flex items-center gap-1">
                    <span className="text-[13px] font-semibold text-ink1">{m.name}</span>
                    <ArrowUpRight className="h-3 w-3 text-ink3 opacity-0 transition-opacity group-hover:opacity-100" />
                  </span>
                  <span className="mt-0.5 block text-[10.5px] leading-snug text-ink2">{m.desc}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 信任 */}
      <section id="trust" className="scroll-mt-28 bg-white">
        <div className="mx-auto max-w-[1506px] px-4 pb-4 pt-14 lg:px-6">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[34px] font-medium leading-[1.1] tracking-[-0.035em] text-ink1 sm:text-[46px]">
              为什么大家信任 Atoms？
            </h2>
            <BluePill onClick={() => onNavigate('/app')}>探索 Atoms</BluePill>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-[196px_152px]">
            {/* 地图卡 */}
            <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#e8f0ff] to-[#f3f7ff] p-5 lg:row-span-2">
              <div
                className="absolute left-1/2 top-6 h-[210px] w-[300px] -translate-x-1/2 rounded-full opacity-60"
                style={{
                  backgroundImage: 'radial-gradient(circle, rgba(66,103,255,0.55) 1.1px, transparent 1.1px)',
                  backgroundSize: '8px 8px',
                  maskImage: 'radial-gradient(circle at 50% 45%, #000 46%, transparent 72%)',
                  WebkitMaskImage: 'radial-gradient(circle at 50% 45%, #000 46%, transparent 72%)',
                }}
              />
              <div
                className="absolute inset-0 opacity-30"
                style={{
                  backgroundImage: 'radial-gradient(circle, rgba(66,103,255,0.3) 1px, transparent 1px)',
                  backgroundSize: '14px 14px',
                  maskImage: 'radial-gradient(70% 60% at 50% 40%, #000 10%, transparent 70%)',
                  WebkitMaskImage: 'radial-gradient(70% 60% at 50% 40%, #000 10%, transparent 70%)',
                }}
              />
              <div className="relative flex h-full flex-col justify-end">
                <span className="text-[11px] font-medium text-[#4267ff]">全球触达</span>
                <span className="mt-1 text-[44px] font-semibold leading-none tracking-[-0.04em] text-[#4267ff]">
                  {TRUST.map}
                </span>
                <span className="mt-1.5 text-[12px] text-[rgba(12,12,12,0.55)]">使用 Atoms 的国家和地区</span>
                <button
                  onClick={() => onNavigate('/app')}
                  className="mt-3 inline-flex h-8 w-fit items-center rounded-full bg-white px-3.5 text-[11.5px] font-medium text-ink1 shadow-sm"
                >
                  探索 Atoms
                </button>
              </div>
            </div>

            {/* 视频卡 */}
            <div className="relative min-h-[180px] overflow-hidden rounded-[20px] bg-[#efe8e2]">
              <img src="/landing/preview-film.svg" alt="" className="h-full w-full object-cover" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 text-[11px] leading-snug text-white">
                正在创建课程
                <br />
                我如何用 Atoms AI 打造可变现…
              </span>
            </div>

            {/* 社区构建者 */}
            <div className="rounded-[20px] border border-[rgba(12,12,12,0.06)] bg-[#fafafa] p-5">
              <p className="text-[34px] font-semibold tracking-[-0.04em] text-ink1">{TRUST.builders}</p>
              <p className="mt-2 text-[12px] leading-relaxed text-ink2">
                我们社区中的构建者
                <br />
                用 Atoms 让创意落地。
              </p>
            </div>

            {/* 论文 */}
            <div className="rounded-[20px] border border-[rgba(12,12,12,0.06)] bg-[#fafafa] p-5 lg:row-span-2">
              <p className="text-[19px] font-medium text-ink1">{TRUST.papers}论文</p>
              <div className="mt-3 space-y-1.5">
                {[
                  ['AFlow', 'ICLR 2025 口头报告'],
                  ['Atom of Thoughts', 'NeurIPS 2025'],
                  ['Foundation Agents', 'arXiv 2025'],
                ].map(([n, d]) => (
                  <div key={n} className="flex items-center gap-2 rounded-xl bg-white px-2.5 py-2 shadow-sm">
                    <span className="grid h-5 w-5 flex-none place-items-center rounded-[5px] bg-[#eef2ff] text-[8px] font-bold text-primary">
                      A
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-ink1">{n}</span>
                    <span className="flex-none text-[9.5px] text-ink3">{d}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[9.5px] leading-relaxed text-ink3">我们开源的智能体框架与研究论文。</p>
            </div>

            {/* GitHub */}
            <div className="rounded-[20px] border border-[rgba(12,12,12,0.06)] bg-white p-4 shadow-sm">
              <div className="flex items-center gap-1.5 text-[11px] text-ink2">
                <span className="grid h-4 w-4 place-items-center rounded-full bg-[#111] text-[7px] text-white">G</span>
                GitHub
              </div>
              <p className="mt-1.5 text-[26px] font-semibold leading-none tracking-[-0.03em] text-ink1">
                {TRUST.stars}
              </p>
              <p className="text-[11px] text-ink2">GitHub Star</p>
              <svg viewBox="0 0 120 40" className="mt-1 h-10 w-full" fill="none">
                <path d="M2 38c10-2 18-6 26-11 8-5 16-12 24-15 8-3 18-3 26-1 8 2 18 5 30 6" stroke="#e2603f" strokeWidth="1.6" />
                <path d="M2 39c14 0 24-1 34-3 10-3 20-8 28-12 8-4 18-6 26-7 8-1 18-1 30 0" stroke="#4b7bec" strokeWidth="1.6" />
              </svg>
              <p className="mt-1 text-[9px] leading-snug text-ink3">我们团队开源项目累计获得的 GitHub Star。</p>
            </div>

            {/* Product Hunt */}
            <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#ffb37a] via-[#ff7d8a] to-[#ff9a5a] p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-white">
                <span className="grid h-4 w-4 place-items-center rounded-full bg-white text-[7px] font-bold text-[#ff6154]">P</span>
                Product Hunt
              </div>
              <div className="mt-6 text-right">
                <p className="text-[38px] font-semibold leading-none tracking-[-0.04em] text-white">#1</p>
                <p className="mt-1 text-[12px] font-medium text-white/90">每周精选产品</p>
              </div>
            </div>
          </div>
        </div>

        {/* Logo 墙 */}
        <div className="mx-auto max-w-[1506px] px-4 py-10 lg:px-6">
          <p className="text-center text-[12.5px] text-ink3">受到这些公司的创作者信赖：</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-5 opacity-35">
            {[
              { t: 'T E S L A', cls: 'tracking-[0.3em] text-[15px] font-semibold' },
              { t: 'SAMSUNG', cls: 'tracking-[0.02em] text-[16px] font-bold' },
              { t: 'OpenAI', cls: 'text-[17px] font-semibold' },
              { t: 'NVIDIA', cls: 'text-[16px] font-semibold' },
              { t: 'Stanford', cls: 'text-[17px] font-serif' },
              { t: 'Google', cls: 'text-[17px] font-medium' },
            ].map((l) => (
              <span key={l.t} className={`text-ink1 grayscale ${l.cls}`}>
                {l.t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* AI 团队 */}
      <section id="team" className="scroll-mt-28 bg-[#f6f6f6] py-16">
        <div className="mx-auto max-w-[1506px] px-4 lg:px-6">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="max-w-[560px] text-[34px] font-medium leading-[1.1] tracking-[-0.035em] text-ink1 sm:text-[46px]">
              你的 AI 团队，帮助你更快构建并赢得客户
            </h2>
            <div className="max-w-[320px]">
              <p className="text-[12.5px] leading-relaxed text-ink2">
                一个完整的 AI 团队，帮助你以更低成本更快发布。你做决策，智能体负责研究、规划、构建、测试和增长。
              </p>
              <button
                onClick={() => onNavigate('/app')}
                className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-medium text-ink1 hover:underline"
              >
                立即尝试
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="scroll-thin -mx-4 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 lg:-mx-6 lg:px-6">
            {TEAM.map((a) => (
              <div
                key={a.id}
                className="w-[264px] flex-none snap-start rounded-[20px] border border-[rgba(12,12,12,0.06)] bg-white p-2.5 shadow-[0_8px_24px_-14px_rgba(12,12,12,0.2)]"
              >
                <div
                  className="relative flex h-[112px] items-center justify-center overflow-hidden rounded-[14px]"
                  style={{
                    background: `radial-gradient(120% 120% at 30% 20%, ${a.from}55, ${a.to}33 55%, #fff 100%)`,
                  }}
                >
                  <span
                    className="grid h-14 w-14 place-items-center rounded-full text-[26px] shadow-[0_10px_20px_-8px_rgba(0,0,0,0.25)]"
                    style={{ background: `linear-gradient(140deg, ${a.from}, ${a.to})` }}
                  >
                    {a.emoji}
                  </span>
                </div>
                <div className="px-1.5 pb-1 pt-3">
                  <p className="text-[13.5px] font-semibold text-ink1">{a.name}</p>
                  <p className="mt-0.5 text-[10px] text-ink3">{a.role}</p>
                  <p className="mt-2 min-h-[66px] text-[11px] leading-relaxed text-ink2">{a.blurb}</p>
                  <div className="mt-2 flex justify-end">
                    <button
                      onClick={() => onNavigate('/app')}
                      className="grid h-7 w-7 place-items-center rounded-full bg-[#111] text-white transition-transform hover:scale-105"
                      aria-label={`和 ${a.name} 一起开始`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 团队实时演练 */}
      <TeamDemo onStart={start} />

      {/* 社区作品 */}
      <section id="works" className="scroll-mt-28 overflow-hidden bg-[#f6f6f6] py-16">
        <div className="mx-auto max-w-[1506px] px-4 lg:px-6">
          <div className="reveal flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10.5px] font-medium tracking-[0.2em] text-ink3">COMMUNITY</p>
              <h2 className="mt-1.5 max-w-[560px] text-[34px] font-medium leading-[1.1] tracking-[-0.035em] text-ink1 sm:text-[46px]">
                从社区获得灵感
              </h2>
              <p className="mt-2 text-[12px] text-ink2">
                {workTab} · {TAB_DESC[workTab]}
              </p>
            </div>
            <div className="max-w-[330px]">
              <p className="text-[12.5px] leading-relaxed text-ink2">
                按分类浏览社区公开的项目：热门短视频、应用、3D 渲染、广告与营销、Business 专区、Claude Fable、社区项目、Atoms Office Studio、数据分析。
              </p>
              <button
                onClick={() => onNavigate('/discover')}
                className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-medium text-ink1 hover:underline"
              >
                去发现页逛逛
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* 自动跑马灯 */}
          <div className="reveal mt-8 space-y-3">
            {[WORKS.slice(0, 9), WORKS.slice(9, 18)].map((row, ri) => (
              <div key={ri} className="-mx-4 overflow-hidden lg:-mx-6">
                <div
                  className="works-marquee flex w-max gap-3 px-4 lg:px-6"
                  style={ri === 1 ? { animationDirection: 'reverse', animationDuration: '70s' } : undefined}
                >
                  {[...row, ...row].map((w, i) => (
                    <WorkCard key={`${w.title}-${i}`} work={w} fixed onClick={() => onNavigate(workPath(w))} />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* 分类 */}
          <div className="reveal mt-9 flex flex-wrap gap-1.5">
            {WORK_TABS.map((t) => (
              <button
                key={t}
                onClick={() => setWorkTab(t)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] transition-colors ${
                  workTab === t ? 'bg-[#111] text-white' : 'bg-white text-ink2 hover:bg-[#ededed]'
                }`}
              >
                {t}
                <span className={workTab === t ? 'text-white/45' : 'text-ink3'}>
                  {WORKS.filter((w) => w.tags.includes(t)).length}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((w) => (
              <WorkCard key={w.title} work={w} onClick={() => onNavigate(workPath(w))} />
            ))}
          </div>

          {/* Business 专区 */}
          <div className="reveal mt-12 overflow-hidden rounded-[26px] border border-[rgba(12,12,12,0.06)] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="rounded-full bg-primaryTint px-2.5 py-1 text-[10.5px] font-medium text-primary">
                  Business 专区
                </span>
                <h3 className="mt-2 text-[22px] font-medium tracking-[-0.02em] text-ink1">可以直接商用的行业模板</h3>
              </div>
              <button
                onClick={() => onNavigate('/templates')}
                className="inline-flex items-center gap-1 text-[12px] text-ink2 transition-colors hover:text-ink1"
              >
                全部模板
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {BUSINESS_TEMPLATES.map((t) => (
                <div
                  key={t.name}
                  className="group overflow-hidden rounded-[18px] border border-[rgba(12,12,12,0.06)] transition-transform duration-300 hover:-translate-y-0.5"
                >
                  <div className="relative aspect-[16/9] overflow-hidden">
                    <WorkArt art={{ from: '#151024', to: '#3d2b52', accent: '#c9a8f0', pattern: t.art }} />
                  </div>
                  <div className="bg-white p-3">
                    <p className="text-[12.5px] font-medium text-ink1">{t.name}</p>
                    <p className="mt-0.5 text-[10.5px] text-ink3">{t.desc}</p>
                    <button
                      onClick={() => start(t.prompt)}
                      className="mt-2 inline-flex h-7 items-center gap-1 rounded-full bg-[#111] px-3 text-[10.5px] font-medium text-white transition-transform hover:scale-[1.03]"
                    >
                      使用模板
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 创作者 */}
          <div className="reveal mt-12">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10.5px] font-medium tracking-[0.2em] text-ink3">CREATORS</p>
                <h3 className="mt-1.5 text-[26px] font-medium tracking-[-0.03em] text-ink1 sm:text-[32px]">
                  在 Atoms 上创作的人
                </h3>
              </div>
              <button
                onClick={() => onNavigate('/discover')}
                className="inline-flex items-center gap-1 text-[12px] text-ink2 transition-colors hover:text-ink1"
              >
                浏览全部创作者
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {CREATORS.map((c) => (
                <div
                  key={c.name}
                  className="group rounded-[18px] border border-[rgba(12,12,12,0.06)] bg-white p-3.5 transition-transform duration-300 hover:-translate-y-0.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="grid h-10 w-10 flex-none place-items-center rounded-full text-[13px] font-semibold text-white"
                      style={{ background: `linear-gradient(140deg,${c.from},${c.to})` }}
                    >
                      {c.glyph}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-medium text-ink1">{c.name}</p>
                      <p className="text-[10px] text-ink3">
                        {c.handle} · {c.works} 件作品
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => start(`参考 ${c.name} 的作品风格，做一个作品集落地页。`)}
                    className="mt-3 h-7 w-full rounded-full border border-[rgba(12,12,12,0.12)] text-[10.5px] text-ink2 transition-colors group-hover:border-transparent group-hover:bg-[#111] group-hover:text-white"
                  >
                    创作同款
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 调研 / 设计 / 编程 / 增长 */}
      <section id="capabilities" className="scroll-mt-28 bg-white py-16">
        <div className="mx-auto max-w-[1506px] px-4 lg:px-6">
          <h2 className="max-w-[560px] text-[34px] font-medium leading-[1.1] tracking-[-0.035em] text-ink1 sm:text-[46px]">
            调研、设计、编程、增长，尽在一处
          </h2>

          <div className="mt-8 grid gap-3 lg:grid-cols-[1.05fr_1fr]">
            <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#dfeee4] via-[#eef3e4] to-[#f7f1e2] p-6">
              <div className="rounded-[14px] border border-[rgba(12,12,12,0.06)] bg-white/80 p-4 backdrop-blur">
                <div className="mb-3 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[rgba(12,12,12,0.12)]" />
                  <span className="h-2 w-2 rounded-full bg-[rgba(12,12,12,0.12)]" />
                  <span className="h-2 w-2 rounded-full bg-[rgba(12,12,12,0.12)]" />
                  <span className="ml-2 rounded-full bg-[#f2f2f2] px-2 py-[2px] text-[9px] text-ink3">Preview</span>
                </div>
                <p className="text-[9px] tracking-[0.18em] text-ink3">ATOMS SUPPLY CO.</p>
                <p className="mt-1.5 max-w-[320px] text-[15px] font-medium leading-snug text-ink1">
                  Discover premium print-on-demand apparel and accessories that celebrate individuality.
                </p>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {['#e9e4dc', '#d9e2ea', '#f0e6e2', '#dfe6f2'].map((c, i) => (
                    <div key={i} className="h-16 rounded-[8px]" style={{ background: c }} />
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <span className="rounded-full bg-[#111] px-2.5 py-1 text-[9px] text-white">发布</span>
                  <span className="rounded-full border border-black/10 px-2.5 py-1 text-[9px] text-ink2">导出源码</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {CAPABILITIES.map((c) => (
                <div key={c.title} className="rounded-[20px] border border-[rgba(12,12,12,0.06)] bg-[#fafafa] p-4">
                  <div className="mb-3 grid h-8 w-8 place-items-center rounded-full bg-white shadow-sm">
                    <c.icon className="h-4 w-4 text-ink1" />
                  </div>
                  <p className="text-[14px] font-medium text-ink1">{c.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-ink2">{c.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 真实应用 / 商业工具包 */}
      <section className="bg-[#f6f6f6] py-16">
        <div className="mx-auto grid max-w-[1506px] gap-3 px-4 lg:grid-cols-[0.85fr_1.15fr] lg:px-6">
          <div className="flex flex-col items-start justify-center gap-2 rounded-[24px] bg-white p-6">
            {PILL_FEATURES.map((f) => (
              <span key={f} className="rounded-full bg-[#f4f4f4] px-4 py-2.5 text-[13px] font-medium text-ink1">
                {f}
              </span>
            ))}
            <BluePill className="mt-3 h-10 px-5" onClick={() => onNavigate('/app')}>
              免费试用
            </BluePill>
          </div>

          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#dfeae1] via-[#eef1df] to-[#f6f0e2] p-8">
            <div className="mx-auto max-w-[420px] rounded-[16px] border border-[rgba(12,12,12,0.08)] bg-white p-3 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.3)]">
              <p className="px-1 text-[11.5px] text-ink2">Build an AI-powered weather website that p</p>
              <div className="mt-8 flex justify-end">
                <span className="grid h-6 w-6 place-items-center rounded-md bg-primary text-white">
                  <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </div>
            <div className="pointer-events-none absolute -bottom-10 left-1/2 h-32 w-[120%] -translate-x-1/2 rounded-[50%] bg-white/40 blur-2xl" />
          </div>
        </div>
      </section>

      {/* 你所需的一切 */}
      <section className="bg-[#f6f6f6] pb-6">
        <div className="mx-auto max-w-[1506px] px-4 lg:px-6">
          <h2 className="max-w-[520px] text-[34px] font-medium leading-[1.15] tracking-[-0.035em] text-ink1 sm:text-[46px]">
            你所需的一切
            <br />
            构建、发布与变现
            <br />
            收入集中展示
          </h2>
        </div>
      </section>

      {/* 功能 sticky 列表 */}
      <section id="features" className="scroll-mt-28 bg-[#f6f6f6] py-12">
        <div className="mx-auto grid max-w-[1506px] gap-8 px-4 lg:grid-cols-[0.62fr_1.38fr] lg:px-6">
          <div>
            {FEATURES.map((f, i) => (
              <button
                key={f.id}
                onMouseEnter={() => setActiveFeature(i)}
                onClick={() => setActiveFeature(i)}
                className="block w-full border-t border-[rgba(12,12,12,0.08)] py-3.5 text-left"
              >
                <span
                  className={`block text-[17px] font-medium transition-colors ${
                    activeFeature === i ? 'text-ink1' : 'text-ink1/55'
                  }`}
                >
                  {f.title}
                </span>
                <span
                  className="grid overflow-hidden transition-all duration-200"
                  style={{ gridTemplateRows: activeFeature === i ? '1fr' : '0fr' }}
                >
                  <span className="min-h-0">
                    <span className="mt-1.5 block max-w-[300px] text-[11.5px] leading-relaxed text-ink2">
                      {f.desc}
                    </span>
                    <span className="mt-2 inline-flex items-center gap-1 text-[11.5px] text-ink2">
                      立即尝试
                      <ArrowRight className="h-3 w-3" />
                    </span>
                  </span>
                </span>
              </button>
            ))}
          </div>

          {/* 产品窗口 mock */}
          <div className="overflow-hidden rounded-[20px] border border-[rgba(12,12,12,0.08)] bg-white shadow-[0_24px_60px_-30px_rgba(12,12,12,0.3)]">
            <div className="flex items-center gap-2 border-b border-[rgba(12,12,12,0.06)] px-3 py-2">
              <span className="flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-full bg-[#f0f0f0]" />
                <i className="h-2.5 w-2.5 rounded-full bg-[#f0f0f0]" />
                <i className="h-2.5 w-2.5 rounded-full bg-[#f0f0f0]" />
              </span>
              <span className="mx-auto rounded-full bg-[#f4f4f4] px-2.5 py-[3px] text-[9.5px] text-ink3">
                {FEATURES[activeFeature].id === 'editor' ? 'Visual Editor' : 'atoms.dev/app'}
              </span>
              <span className="rounded-full border border-[rgba(12,12,12,0.1)] px-2 py-[2px] text-[9px] text-ink2">
                Publish
              </span>
            </div>

            <div className="relative h-[420px] bg-[#fbfbfb] p-4">
              {activeFeature === 0 && (
                <div className="relative h-full rounded-[10px] border border-[rgba(12,12,12,0.06)] bg-white p-5">
                  <p className="text-[9px] tracking-[0.2em] text-ink3">ATOMS SUPPLY CO.</p>
                  <p className="mt-2 max-w-[360px] text-[24px] font-medium leading-tight text-[#8fa8ff]">
                    Discover premium print-on-demand apparel and accessories that celebrate individuality.
                  </p>
                  <div className="mt-4 grid grid-cols-4 gap-2">
                    {['#e7e2d9', '#cfd9e6', '#ede4df', '#d9e4f4'].map((c, i) => (
                      <div key={i} className="h-24 rounded-[8px]" style={{ background: c }} />
                    ))}
                  </div>
                  <div className="absolute left-4 top-16 w-[170px] rounded-[10px] border border-[rgba(12,12,12,0.1)] bg-white p-2.5 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.3)]">
                    <p className="text-[9px] font-medium text-ink1">Visual Editor</p>
                    {['Content', 'Layout', 'Style'].map((s) => (
                      <div key={s} className="mt-1.5">
                        <p className="text-[8px] text-ink3">{s}</p>
                        <div className="mt-1 h-[3px] w-full rounded-full bg-[#eee]" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeFeature === 1 && (
                <div className="grid h-full grid-cols-2 gap-3">
                  {['Database', 'Users', 'Storage', 'AI Capabilities'].map((t) => (
                    <div key={t} className="rounded-[12px] border border-[rgba(12,12,12,0.06)] bg-white p-3">
                      <p className="text-[11px] font-medium text-ink1">{t}</p>
                      <div className="mt-2 space-y-1.5">
                        <div className="h-2 w-2/3 rounded-full bg-[#ededed]" />
                        <div className="h-2 w-1/2 rounded-full bg-[#f2f2f2]" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeFeature === 2 && (
                <div className="grid h-full grid-cols-2 gap-2">
                  {['#cfd8ff', '#ffe0c9', '#c9e8ff', '#e6d6ff'].map((c, i) => (
                    <div key={i} className="overflow-hidden rounded-[10px] border border-[rgba(12,12,12,0.06)] bg-white">
                      <div className="flex items-center justify-between px-2 py-1.5 text-[8.5px] text-ink3">
                        <span>{['DeepSeek', 'Claude', 'Qwen', 'ChatGPT'][i]}</span>
                        <span className="rounded-full bg-[#f3f3f3] px-1.5 py-[1px]"># {i + 1}</span>
                      </div>
                      <div className="h-[calc(100%-28px)]" style={{ background: c }} />
                    </div>
                  ))}
                </div>
              )}

              {activeFeature === 3 && (
                <div className="flex h-full flex-col justify-between rounded-[12px] border border-[rgba(12,12,12,0.06)] bg-white p-4">
                  <div className="flex items-center gap-2">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-white">
                      <Sparkles className="h-3 w-3" />
                    </span>
                    <p className="text-[12px] font-medium text-ink1">AI 能力已接入</p>
                  </div>
                  <div className="rounded-[10px] bg-[#f7f7f7] p-3 font-mono text-[10px] leading-relaxed text-ink2">
                    POST /api/chat
                    <br />
                    {`{ "model": "auto", "stream": true }`}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['摘要', '生成文案', '分类', '翻译'].map((t) => (
                      <span key={t} className="rounded-full bg-primaryTint px-2 py-1 text-[10px] text-primary">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {activeFeature === 4 && (
                <div className="h-full rounded-[12px] border border-[rgba(12,12,12,0.06)] bg-white p-4">
                  <p className="text-[12px] font-medium text-ink1">页面 SEO 检查</p>
                  {[
                    ['标题与描述', '已优化'],
                    ['结构化数据', '已生成'],
                    ['内链建议', '3 条'],
                    ['关键词覆盖', '12 个'],
                  ].map(([k, v]) => (
                    <div key={k} className="mt-2 flex items-center justify-between border-b border-black/5 pb-1.5 text-[10.5px]">
                      <span className="text-ink2">{k}</span>
                      <span className="rounded-full bg-emerald-50 px-1.5 py-[1px] text-[9.5px] text-emerald-700">{v}</span>
                    </div>
                  ))}
                </div>
              )}

              {activeFeature === 5 && (
                <div className="h-full rounded-[12px] border border-[rgba(12,12,12,0.06)] bg-white p-4">
                  <p className="text-[12px] font-medium text-ink1">广告系列</p>
                  <div className="mt-3 space-y-2">
                    {[
                      ['Google Ads', '投放中', '#e8f7ee'],
                      ['Meta', '草稿', '#f4f4f4'],
                    ].map(([n, s, c]) => (
                      <div key={n} className="flex items-center gap-2 rounded-[8px] border border-black/5 p-2">
                        <span className="grid h-6 w-6 place-items-center rounded-full bg-[#f6f6f6] text-[9px] font-semibold text-ink2">
                          {n.slice(0, 1)}
                        </span>
                        <span className="text-[11px] text-ink1">{n}</span>
                        <span className="ml-auto rounded-full px-2 py-[2px] text-[9px]" style={{ background: c }}>
                          {s}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeFeature === 6 && (
                <div className="grid h-full grid-cols-2 gap-2">
                  {['版本回滚', '团队协作', '自定义域名', '一键发布'].map((t) => (
                    <div key={t} className="grid place-items-center rounded-[12px] border border-[rgba(12,12,12,0.06)] bg-white text-[11.5px] text-ink1">
                      {t}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 定价 */}
      <section id="pricing" className="scroll-mt-28 bg-white py-16">
        <div className="mx-auto max-w-[1506px] px-4 lg:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-[34px] font-medium leading-[1.1] tracking-[-0.035em] text-ink1 sm:text-[44px]">
                简单透明的定价
              </h2>
              <p className="mt-2 max-w-[440px] text-[12.5px] text-ink2">
                从免费开始。需要更多产出时再升级，随时可以取消。
              </p>
            </div>
            <div className="inline-flex items-center rounded-full bg-[#f3f3f3] p-1">
              <button
                onClick={() => setYearly(false)}
                className={`rounded-full px-3.5 py-1.5 text-[12px] transition-colors ${
                  !yearly ? 'bg-white text-ink1 shadow-sm' : 'text-ink2'
                }`}
              >
                按月付费
              </button>
              <button
                onClick={() => setYearly(true)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] transition-colors ${
                  yearly ? 'bg-white text-ink1 shadow-sm' : 'text-ink2'
                }`}
              >
                按年付费
                <span className="rounded-full bg-[#ffe3ea] px-1.5 py-[1px] text-[9.5px] text-[#a8113a]">
                  省 {yearSaving}%
                </span>
              </button>
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-3">
            {PLANS.map((plan) => {
              const price = yearly ? plan.yearly : plan.monthly
              return (
                <div
                  key={plan.name}
                  className={`relative overflow-hidden rounded-[24px] border p-6 ${
                    plan.dark
                      ? 'border-[#2a0b13] bg-[#1a0509] text-white'
                      : 'border-[rgba(12,12,12,0.07)] bg-[#fafafa]'
                  }`}
                >
                  {plan.dark && (
                    <div
                      className="pointer-events-none absolute -right-16 -top-16 h-[220px] w-[220px] rounded-full opacity-70 blur-[60px]"
                      style={{ background: 'radial-gradient(circle, rgba(236,72,153,0.5), transparent 65%)' }}
                    />
                  )}
                  <div className="relative">
                    <div className="flex items-center gap-2">
                      <p className={`text-[15px] font-semibold ${plan.dark ? 'text-white' : 'text-ink1'}`}>{plan.name}</p>
                      {plan.dark && (
                        <span className="rounded-full bg-[#ffd7e2] px-2 py-[2px] text-[9.5px] font-medium text-[#a8113a]">
                          推荐
                        </span>
                      )}
                    </div>
                    <p className={`mt-0.5 text-[11.5px] ${plan.dark ? 'text-white/50' : 'text-ink3'}`}>{plan.tagline}</p>

                    <div className="mt-5 flex items-end gap-1.5">
                      <span className="text-[15px] opacity-50">$</span>
                      <span className="text-[38px] font-semibold leading-none tracking-[-0.04em]">{price}</span>
                      <span className={`pb-1 text-[11.5px] ${plan.dark ? 'text-white/45' : 'text-ink3'}`}>/ 月</span>
                      {yearly && (
                        <span className={`pb-1 text-[11.5px] line-through ${plan.dark ? 'text-white/30' : 'text-ink3'}`}>
                          ${plan.monthly}
                        </span>
                      )}
                    </div>
                    <p className={`mt-1 text-[10.5px] ${plan.dark ? 'text-white/35' : 'text-ink3'}`}>
                      {yearly ? `按年计费 · 每年 $${Math.round(price * 12)}` : '按月计费 · 随时取消'}
                    </p>

                    <p className="mt-4 inline-flex rounded-full bg-primaryTint px-2.5 py-1 text-[11px] font-medium text-primary">
                      {plan.credits} 积分 / 月
                    </p>

                    <button
                      onClick={() => onNavigate('/app')}
                      className={`mt-4 h-9 w-full rounded-full text-[12.5px] font-medium transition-all ${
                        plan.dark ? 'bg-white text-[#1a0509] hover:brightness-95' : 'bg-[#111] text-white hover:brightness-125'
                      }`}
                    >
                      开始使用
                    </button>

                    <ul className="mt-4 space-y-2">
                      {plan.features.map((f) => (
                        <li
                          key={f}
                          className={`flex items-start gap-1.5 text-[11.5px] ${plan.dark ? 'text-white/65' : 'text-ink2'}`}
                        >
                          <span className={`mt-[5px] h-1 w-1 flex-none rounded-full ${plan.dark ? 'bg-white/40' : 'bg-ink3'}`} />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-28 bg-[#f6f6f6] py-16">
        <div className="mx-auto max-w-[880px] px-4">
          <h2 className="mb-6 text-[28px] font-medium tracking-[-0.03em] text-ink1 sm:text-[34px]">常见问题</h2>
          <div className="divide-y divide-[rgba(12,12,12,0.07)] overflow-hidden rounded-[20px] border border-[rgba(12,12,12,0.06)] bg-white">
            {FAQS.map((f, i) => {
              const open = faqOpen === i
              return (
                <div key={f.q}>
                  <button
                    onClick={() => setFaqOpen(open ? null : i)}
                    className="flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-[#fafafa]"
                  >
                    <span className="flex-1 text-[13px] font-medium text-ink1">{f.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 flex-none text-ink3 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                    />
                  </button>
                  <div
                    className="grid overflow-hidden transition-all duration-200"
                    style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
                  >
                    <p className="min-h-0 px-5 pb-4 pr-10 text-[12px] leading-relaxed text-ink2">{f.a}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 底部 CTA */}
      <section
        className="relative overflow-hidden bg-[#861329] py-16"
        style={{ backgroundImage: 'url(/landing/red-wall.webp)', backgroundSize: 'cover', backgroundPosition: 'center' }}
      >
        <Snow />
        <div className="relative mx-auto max-w-[760px] px-5 text-center">
          <h2 className="text-[30px] font-medium leading-[1.15] tracking-[-0.03em] text-white sm:text-[42px]">
            把想法变成可销售的产品
          </h2>
          <p className="mx-auto mt-3 max-w-[420px] text-[12.5px] leading-relaxed text-white/60">
            从一个提示词开始，把你的想法交给一支 AI 团队。
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={() => onNavigate('/app')}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-5 text-[12.5px] font-medium text-[#861329]"
            >
              免费开始
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => scrollTo('pricing')}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/25 px-5 text-[12.5px] text-white/90 hover:bg-white/10"
            >
              查看定价
            </button>
          </div>
        </div>
      </section>

      {/* 页脚 */}
      <footer ref={footerRef} className="bg-[#f6f6f6]">
        <div className="mx-auto max-w-[1506px] px-4 py-12 lg:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.6fr_repeat(3,1fr)]">
            <div>
              <Logo />
              <p className="mt-3 max-w-[220px] text-[11.5px] leading-relaxed text-ink3">
                一个完整的 AI 团队，帮助你以更低成本更快发布。
              </p>
            </div>
            {FOOTER.map((col) => (
              <div key={col.title}>
                <p className="text-[11.5px] font-semibold text-ink1">{col.title}</p>
                <ul className="mt-2.5 space-y-1.5">
                  {col.links.map((l) => (
                    <li key={l}>
                      <button
                        onClick={() => scrollTo('pricing')}
                        className="text-[11.5px] text-ink3 transition-colors hover:text-ink1"
                      >
                        {l}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-[rgba(12,12,12,0.07)] pt-5">
            <p className="text-[10.5px] text-ink3">© 2026 Atoms. 保留所有权利。</p>
            <span className="ml-auto flex items-center gap-1 rounded-full border border-[rgba(12,12,12,0.1)] px-2.5 py-1 text-[10.5px] text-ink2">
              中文
              <ChevronDown className="h-3 w-3" />
            </span>
          </div>
        </div>
      </footer>

      <TemplateGuide onStart={start} hidden={guideHidden} />
    </div>
  )
}
