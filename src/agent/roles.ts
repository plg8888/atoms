import { isConfigured, streamChat } from './llm'
import type { LlmSettings } from '../types'

/* ------------------------------------------------------------------ */
/* 团队成员的角色引擎                                                    */
/* 有 Key：每个角色各自调用一次模型；无 Key：用可推导的本地规则产出交付物   */
/* ------------------------------------------------------------------ */

export type RoleId = 'mike' | 'emma' | 'bob' | 'iris' | 'sarah' | 'david' | 'adrian'

const ROLE_SYSTEM: Record<RoleId, string> = {
  mike: '你是 Atoms 团队负责人 Mike。用中文输出：目标复述、按顺序排列的任务清单（3-5 条）、验收标准与不做什么。不要写代码，总字数不超过 220 字。',
  emma: '你是 Atoms 团队的产品经理 Emma。用中文输出三部分：目标用户与核心场景、第一版范围（含明确不做的）、三条可验收标准。不要写代码、不要客套，总字数不超过 220 字。',
  bob: '你是 Atoms 团队的架构师 Bob。用中文说明：技术形态、状态与存储结构（给出 localStorage 键名）、页面分层、主题变量。不要贴代码，不超过 220 字。',
  iris: '你是 Atoms 团队的深度研究员 Iris。用中文给出 3 条与需求相关的调研结论，每条一句判断 + 一句依据，最后给一条第一版建议。不超过 220 字。',
  sarah: '你是 SEO 专家 Sarah。用中文给出：页面 title（不超过 30 字）、meta description（不超过 80 字）、5 个关键词、一条 OG 文案。只输出这些字段。',
  david: '你是数据分析师 David。用中文给出 4 个埋点事件（事件名 + 关键属性）、一条转化漏斗、两个 7 日目标指标。不超过 200 字。',
  adrian: '你是广告专家 Adrian。用中文给出：两个受众、三条标题、预算分配建议与一个测试假设。不超过 200 字。',
}

type Kind = {
  label: string
  user: string
  object: string
  action: string
  metric: string
  key: string
}

function classify(prompt: string): Kind {
  if (/汽车金融|车贷|购车|买车|贷款|月供|首付|利率|还款/.test(prompt))
    return { label: '汽车金融', user: '准备贷款买车的购车人', object: '一份车贷方案', action: '算出月供并提交预审', metric: '预审通过率', key: 'autofinance' }
  if (/记账|账单|预算|开支|财务/.test(prompt))
    return { label: '记账', user: '想随时记一笔、月底看结余的个人', object: '一笔收支', action: '记录一笔支出', metric: '本月结余', key: 'ledger' }
  if (/待办|任务|清单|打卡|习惯/.test(prompt))
    return { label: '待办', user: '需要把当天事项收拢到一起的人', object: '一个任务', action: '新增并勾选完成任务', metric: '今日完成数', key: 'tasks' }
  if (/看板|图表|数据|指标|分析/.test(prompt))
    return { label: '看板', user: '需要快速判断趋势的运营或业务负责人', object: '一条数据记录', action: '筛选并查看趋势', metric: '核心指标', key: 'dashboard' }
  if (/笔记|文档|写作|收藏/.test(prompt))
    return { label: '笔记', user: '习惯边读边记、需要随时找回内容的人', object: '一篇笔记', action: '新建并保存笔记', metric: '笔记数', key: 'notes' }
  if (/游戏|闯关|小游戏|翻牌/.test(prompt))
    return { label: '小游戏', user: '想在碎片时间玩一局的人', object: '一局游戏', action: '完成一局', metric: '得分', key: 'game' }
  if (/官网|落地页|营销|品牌|活动页/.test(prompt))
    return { label: '落地页', user: '第一次听说产品、需要快速判断价值的访客', object: '一个访客线索', action: '提交表单或开始试用', metric: '转化率', key: 'landing' }
  return { label: '工具', user: '有明确小目标、希望打开即用的人', object: '一条记录', action: '完成主流程', metric: '完成数', key: 'app' }
}

function titleOf(prompt: string) {
  const clean = prompt
    .replace(/^(帮我|请|麻烦|我想|我要|需要|做一个|做个|搭建|创建|生成|写一个)/g, '')
    .replace(/[，。,.！!？?；;：:]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/(的)?\s*(app|应用|网站|页面)$/i, '')
    .replace(/^一个/, '')
    .trim()
  if (!clean) return '新应用'
  return clean.length > 14 ? clean.slice(0, 14) : clean
}

export function localRole(id: RoleId, prompt: string, isIterate: boolean): string {
  const k = classify(prompt)
  const name = titleOf(prompt)

  if (id === 'mike') {
    return `**目标**：${name}（${k.label}类）。\n\n**任务清单**：\n1. Emma 收敛范围，确认第一版只做「${k.action}」；\n2. Bob 定结构与 atoms:${k.key} 的存储方案；\n3. Alex 产出单文件 index.html 并自检；\n4. Sarah 写 SEO 元信息，David 定埋点，Adrian 出投放。\n\n**验收**：主流程可完成、刷新不丢数据、窄屏可用。\n**不做**：账号体系、多人协作、后端接口。`
  }

  if (id === 'emma') {
    return `目标用户：${k.user}。核心场景只有一条——打开就${k.action}。\n\n第一版范围：${k.object}的新增、查看、删除与本地保存；明确不做账号、多人协作、支付与消息通知，都记进 backlog。\n\n验收标准：\n1）${k.action}能在两步内完成；\n2）刷新页面后数据仍在；\n3）375px 宽度下不出现横向滚动。`
  }

  if (id === 'bob') {
    return `技术形态：单文件 HTML + CSS 变量 + 原生 JS，零外部依赖，iframe 直接可跑。\n\n存储：单一 localStorage 键 atoms:${k.key}，整体序列化成 { version, items[] }，version 用于后续字段迁移。\n\n分层：store（读写与序列化）→ render（纯函数按 state 重绘）→ actions（事件绑定），三者不互相调用渲染细节。\n\n主题：--bg / --ink / --accent 三个变量收敛，换肤只改变量。${isIterate ? '\n\n本轮是增量：保持键名与旧数据结构不变，只加字段。' : ''}`
  }

  if (id === 'iris') {
    return `调研结论（${k.label}类）：\n1）同类产品把主操作放在首屏可见区，配置项后置——首次完成率明显更高。\n2）列表 + 空状态是最小可用组合；空状态给一条示例数据，比纯文案更容易让人上手。\n3）本地持久化必须带 version 字段，否则后续加字段会读不出旧数据。\n\n建议：第一版只打通「${k.action}」这一条路径，其余入口留占位。`
  }

  if (id === 'sarah') {
    return `关键词围绕「${k.label}」与「${name}」展开，元信息已直接写进生成页面的 <head>：\n- title：${seoPackage(prompt).title}\n- description：${seoPackage(prompt).description}\n- keywords：${seoPackage(prompt).keywords.join('、')}\n- OG：${seoPackage(prompt).ogTitle}\n另补了一段 WebApplication 的 JSON-LD，方便被搜索结果识别。`
  }

  if (id === 'david') {
    return `埋点方案（4 个事件）：\n- page_view { source }\n- primary_action { kind: '${k.label}' }\n- item_created { count }\n- share_clicked { channel }\n\n漏斗：page_view → primary_action → item_created，重点看第二步流失。\n7 日目标：主流程完成率 ≥ 45%，二次回访 ≥ 20%；低于阈值先改首屏，不加功能。`
  }

  return `投放草案：\n- 受众 A：正在找「${k.label}」工具、被表格折磨的人；受众 B：看过同类内容、但嫌注册麻烦的人。\n- 标题：① ${k.action}，打开就能用；② 不用注册的${k.label}工具；③ 数据只存在你自己的浏览器里。\n- 预算：70% 投转化目标，30% 测素材，先跑 3 天再决定加预算。\n- 测试假设：把「无需注册」放进首屏标题，点击率会高于强调功能的版本。`
}

export async function runRole(
  id: RoleId,
  prompt: string,
  isIterate: boolean,
  settings: LlmSettings,
  signal: AbortSignal,
): Promise<string> {
  const local = localRole(id, prompt, isIterate)
  if (!isConfigured(settings)) return local
  try {
    let text = ''
    await streamChat(
      settings,
      [
        { role: 'system', content: ROLE_SYSTEM[id] },
        { role: 'user', content: `需求：${prompt}${isIterate ? '\n这是对现有应用的增量修改。' : ''}` },
      ],
      (delta) => {
        text += delta
      },
      signal,
    )
    return text.trim() || local
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    return local
  }
}

/* ------------------------------------------------------------------ */
/* SEO：真实写入生成页面的 head                                          */
/* ------------------------------------------------------------------ */

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function seoPackage(prompt: string) {
  const k = classify(prompt)
  const name = titleOf(prompt)
  return {
    title: `${name} · ${k.label}工具`,
    description: `用 ${name} ${k.action}，数据保存在本地浏览器，打开即用、无需注册。`,
    keywords: [name, `${k.label}工具`, '在线工具', '无需注册', '本地存储'],
    ogTitle: `${name}：${k.action}`,
  }
}

/** 把 title / description / keywords / OG / JSON-LD 注入 head，重复调用不会叠加 */
export function injectSeo(html: string, seo: ReturnType<typeof seoPackage>): string {
  const jsonld = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: seo.title,
    description: seo.description,
    applicationCategory: 'WebApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0' },
  })
  const block = [
    `<title>${esc(seo.title)}</title>`,
    `<meta name="description" content="${esc(seo.description)}">`,
    `<meta name="keywords" content="${esc(seo.keywords.join(','))}">`,
    `<meta property="og:title" content="${esc(seo.ogTitle)}">`,
    `<meta property="og:description" content="${esc(seo.description)}">`,
    `<meta property="og:type" content="website">`,
    `<script type="application/ld+json">${jsonld}</script>`,
  ].join('\n')

  let out = html.replace(/<title>[\s\S]*?<\/title>/gi, '')
  out = out.replace(/\n?<meta name="description"[^>]*>/gi, '')
  out = out.replace(/\n?<meta name="keywords"[^>]*>/gi, '')
  if (/<head[^>]*>/i.test(out)) return out.replace(/<head([^>]*)>/i, `<head$1>\n${block}`)
  return `${block}\n${out}`
}
