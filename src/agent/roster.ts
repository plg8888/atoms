import type { AgentId } from '../types'

export type AgentMeta = {
  id: AgentId
  name: string
  role: string
  title: string
  emoji: string
  from: string
  to: string
  blurb: string
  specialties: string[]
}

export const AGENTS: Record<AgentId, AgentMeta> = {
  mike: {
    id: 'mike',
    name: 'Mike',
    role: 'Team Leader',
    title: '团队负责人',
    emoji: '🧭',
    from: '#6366f1',
    to: '#8b5cf6',
    blurb: '端到端运行计划，协调 agents，并请求你的批准。',
    specialties: ['需求拆解', '任务分派', '验收'],
  },
  emma: {
    id: 'emma',
    name: 'Emma',
    role: 'Product Manager',
    title: '产品经理',
    emoji: '📋',
    from: '#0ea5e9',
    to: '#22d3ee',
    blurb: '将你的想法转化为明确的规格和范围，以便构建保持简单且可用。',
    specialties: ['规格定义', '范围控制', '用户旅程'],
  },
  bob: {
    id: 'bob',
    name: 'Bob',
    role: 'Architect',
    title: '架构师',
    emoji: '🏛️',
    from: '#f59e0b',
    to: '#f97316',
    blurb: '设计系统蓝图，选择合适的结构，使你的应用可扩展且可靠。',
    specialties: ['信息架构', '技术选型', '数据结构'],
  },
  alex: {
    id: 'alex',
    name: 'Alex',
    role: 'Engineer',
    title: '工程师',
    emoji: '⚙️',
    from: '#10b981',
    to: '#34d399',
    blurb: '通过连接前端、后端、集成和部署，构建一个可投入生产的全栈应用。',
    specialties: ['前端实现', '交互逻辑', '数据持久化'],
  },
  iris: {
    id: 'iris',
    name: 'Iris',
    role: 'Deep Researcher',
    title: '深度研究员',
    emoji: '🔍',
    from: '#8b5cf6',
    to: '#c084fc',
    blurb: '通过 Deep Research 发现真实需求和细分市场，然后将信号转化为聚焦的机会。',
    specialties: ['市场调研', '竞品分析', '需求发现'],
  },
  sarah: {
    id: 'sarah',
    name: 'Sarah',
    role: 'SEO Specialist',
    title: 'SEO 专家',
    emoji: '📈',
    from: '#ec4899',
    to: '#f472b6',
    blurb: '快速推出 SEO 页面并自动化优化，以更低的成本快速带来自然流量。',
    specialties: ['关键词', '元信息', '结构化数据'],
  },
  david: {
    id: 'david',
    name: 'David',
    role: 'Data Analyst',
    title: '数据分析师',
    emoji: '📊',
    from: '#3b82f6',
    to: '#60a5fa',
    blurb: '通过分析海量数据发现增长机会，并呈现清晰洞察。',
    specialties: ['指标设计', '数据洞察', '可视化'],
  },
  adrian: {
    id: 'adrian',
    name: 'Adrian',
    role: 'Ads Specialist',
    title: '广告专家',
    emoji: '🎯',
    from: '#ef4444',
    to: '#f87171',
    blurb: '自动运行广告投放，管理广告系列创建、跟踪和优化。',
    specialties: ['投放策略', '受众定向', '转化优化'],
  },
}

export const AGENT_ORDER: AgentId[] = [
  'mike',
  'emma',
  'bob',
  'alex',
  'iris',
  'sarah',
  'david',
  'adrian',
]
