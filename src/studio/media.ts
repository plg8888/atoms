/**
 * 创作台的媒体能力：
 * - 文生图：优先调用「兼容 OpenAI / 火山方舟」的图片接口，未配置时用 Canvas 程序化生成
 * - 分镜脚本：按主题生成 6 个镜头（标题、画面提示、字幕、时长）
 * - 短视频 / 剪辑：把图片序列 + 运镜 + 字幕渲染到 Canvas，供 MediaRecorder 导出
 */

export type MediaSettings = {
  baseUrl: string
  apiKey: string
  imageModel: string
}

export type ImageSource = 'model' | 'free' | 'photo' | 'local'

export type ImageAsset = {
  src: string
  remote: boolean
  source: ImageSource
  engine?: string
  note?: string
  /** 直接使用在线图片地址（未转 dataURL，不能用于 Canvas 合成） */
  direct?: boolean
}

export type Scene = {
  id: string
  title: string
  prompt: string
  caption: string
  seconds: number
}

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function isLocal(baseUrl: string) {
  return /^(https?:\/\/)?(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?/i.test(baseUrl.trim())
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 1_000_000_000)
}

/** 在线图片直链：交给 <img> 加载，避免浏览器 fetch 触发人机校验 */
export function directImageUrl(prompt: string, w: number, h: number, seed: number): string {
  return (
    `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}` +
    `?width=${w}&height=${h}&seed=${seed}&model=flux&nologo=true&enhance=true`
  )
}

async function fetchWithTimeout(url: string, ms: number): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  try {
    return await fetch(url, { signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

/* ------------------------------------------------------------------ */
/* 在线实景素材（Wikimedia Commons，可用于 Canvas 合成与导出）          */
/* ------------------------------------------------------------------ */

const PHOTO_TERMS: Array<[RegExp, string]> = [
  [/雪山|冰川|雪景/, 'snow mountain'],
  [/山|峰|峡谷/, 'mountain landscape'],
  [/日出|朝霞|清晨/, 'sunrise'],
  [/日落|黄昏|晚霞/, 'sunset'],
  [/海|浪|海岸|沙滩/, 'ocean waves'],
  [/湖|倒影/, 'lake reflection'],
  [/森林|树林|林间/, 'forest'],
  [/城市|都市|街道|街头/, 'city street'],
  [/夜|霓虹|灯光/, 'night city'],
  [/赛博/, 'cyberpunk'],
  [/太空|宇宙|星|银河/, 'galaxy space'],
  [/极光/, 'aurora'],
  [/沙漠|沙丘|戈壁/, 'desert dunes'],
  [/圣诞/, 'christmas'],
  [/咖啡/, 'coffee'],
  [/美食|餐厅|甜点|食物/, 'food'],
  [/花|樱|植物/, 'flowers'],
  [/人像|人物|肖像|女孩|男孩/, 'portrait'],
  [/产品|手机|数码|科技/, 'product'],
  [/建筑|大楼|城市天际线/, 'architecture'],
  [/秋|枫叶/, 'autumn'],
  [/雨/, 'rain'],
]

function photoQuery(prompt: string): string {
  const terms: string[] = []
  for (const [re, en] of PHOTO_TERMS) {
    if (re.test(prompt) && !terms.includes(en)) terms.push(en)
  }
  if (terms.length === 0) return 'cinematic landscape'
  return terms.slice(0, 3).join(' ')
}

type CommonsSearch = { pages?: Array<{ title?: string }> }
type CommonsInfo = {
  query?: {
    pages?: Record<string, { imageinfo?: Array<{ mime?: string; thumburl?: string }> }>
  }
}

export async function generatePhotoAsset(
  prompt: string,
  w: number,
  seed: number,
): Promise<ImageAsset | null> {
  try {
    const q = photoQuery(prompt)
    const searchRes = await fetchWithTimeout(
      `https://commons.wikimedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(q)}&limit=20`,
      15_000,
    )
    if (!searchRes.ok) return null
    const search = (await searchRes.json()) as CommonsSearch
    const titles = (search.pages ?? [])
      .map((p) => p.title ?? '')
      .filter((t) => /\.(jpe?g|png)$/i.test(t))
    if (titles.length === 0) return null

    const r = rng(seed)
    const shuffled = [...titles].sort(() => r() - 0.5).slice(0, 6)
    const api =
      `https://commons.wikimedia.org/w/api.php?action=query` +
      `&titles=${encodeURIComponent(shuffled.join('|'))}` +
      `&prop=imageinfo&iiprop=url|mime&iiurlwidth=${Math.min(1600, Math.max(1024, w))}` +
      `&format=json&origin=*`
    const infoRes = await fetchWithTimeout(api, 15_000)
    if (!infoRes.ok) return null
    const info = (await infoRes.json()) as CommonsInfo
    const images = Object.values(info.query?.pages ?? {})
      .map((p) => p.imageinfo?.[0])
      .filter((ii): ii is { mime?: string; thumburl?: string } => {
        return Boolean(ii && ii.thumburl && /^image\/(jpeg|png|webp)$/.test(ii.mime ?? ''))
      })
    if (images.length === 0) return null

    const chosen = images[Math.floor(r() * images.length)]
    const url = String(chosen.thumburl).replace('https://thumb.wikimedia.org/', 'https://upload.wikimedia.org/')
    const imgRes = await fetchWithTimeout(url, 25_000)
    if (!imgRes.ok) return null
    const blob = await imgRes.blob()
    if (!blob.type.startsWith('image/')) return null
    return {
      src: await blobToDataUrl(blob),
      remote: true,
      source: 'photo',
      engine: 'Wikimedia Commons',
    }
  } catch {
    return null
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('图片读取失败'))
    reader.readAsDataURL(blob)
  })
}

/**
 * 免费在线文生图（Pollinations，无需 Key）。
 * 每次传入不同 seed 就会得到不同构图；失败时抛错，由调用方回退本地生成。
 */
export async function generateFreeImage(
  prompt: string,
  w: number,
  h: number,
  seed: number,
): Promise<ImageAsset> {
  const attempts = [
    { model: 'flux', timeout: 50_000 },
    { model: 'turbo', timeout: 40_000 },
  ]
  let last: unknown = null
  for (const attempt of attempts) {
    const url =
      `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}` +
      `?width=${w}&height=${h}&seed=${seed}&model=${attempt.model}&nologo=true&enhance=true`
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), attempt.timeout)
    try {
      const res = await fetch(url, { signal: controller.signal })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const blob = await res.blob()
      if (!blob.type.startsWith('image/')) throw new Error('返回内容不是图片')
      return {
        src: await blobToDataUrl(blob),
        remote: true,
        source: 'free',
        engine: `Pollinations · ${attempt.model}`,
      }
    } catch (e) {
      last = e
    } finally {
      clearTimeout(timer)
    }
  }
  throw last instanceof Error ? last : new Error('免费图片接口不可用')
}

type Kind =
  | 'mountain'
  | 'ocean'
  | 'city'
  | 'forest'
  | 'space'
  | 'desert'
  | 'aurora'
  | 'ink'
  | 'abstract'

type Theme = {
  sky: [string, string, string]
  glow: string
  land: [string, string, string]
  accent: string
  mist: string
}

const THEMES: Theme[] = [
  { sky: ['#070b1a', '#1c2340', '#463552'], glow: '#ffcf9e', land: ['#232338', '#171727', '#0d0d18'], accent: '#ffb27a', mist: '#8fa6d8' },
  { sky: ['#04121f', '#0d344d', '#1c5a70'], glow: '#d9f4ff', land: ['#0f2c3f', '#0a2131', '#06141f'], accent: '#7fd8ff', mist: '#b7e9ff' },
  { sky: ['#2a0f0c', '#6e2a20', '#d97a43'], glow: '#ffd39a', land: ['#5a241b', '#3d1712', '#240c09'], accent: '#ffb070', mist: '#ffc9a0' },
  { sky: ['#06130f', '#123326', '#245741'], glow: '#e6ffcf', land: ['#143024', '#0e241b', '#08170f'], accent: '#9ff0b6', mist: '#c8f7d8' },
  { sky: ['#060415', '#1a1040', '#3b1f63'], glow: '#c9b8ff', land: ['#14102b', '#0b0a1d', '#060510'], accent: '#a78bfa', mist: '#8f7ce0' },
  { sky: ['#2b1b2f', '#7d4356', '#e89a7a'], glow: '#fff0d6', land: ['#4a2c36', '#331e26', '#1f1218'], accent: '#ffc0a0', mist: '#ffd9c0' },
  { sky: ['#070711', '#1b0b2e', '#2d0f4a'], glow: '#ff5ecb', land: ['#150f24', '#0e0a18', '#08060f'], accent: '#57f0ff', mist: '#ff7ad9' },
  { sky: ['#021018', '#06364a', '#0d6b7a'], glow: '#d6fff7', land: ['#0b2e42', '#082333', '#051822'], accent: '#5eead4', mist: '#a7f3e8' },
  { sky: ['#1a1208', '#553018', '#b06a2c'], glow: '#ffe6b0', land: ['#3a2412', '#28180c', '#170e06'], accent: '#ffbf6b', mist: '#ffd9a0' },
  { sky: ['#1a0a18', '#5b1f3a', '#c25a6a'], glow: '#ffd6de', land: ['#3a1826', '#28101a', '#170910'], accent: '#ff9ab0', mist: '#ffc2cf' },
  { sky: ['#04110f', '#0a2a2a', '#124a4a'], glow: '#b9ffe8', land: ['#0d2422', '#081816', '#040e0d'], accent: '#7cf0c8', mist: '#b9ffe8' },
  { sky: ['#0a1424', '#243a5e', '#5b6f8f'], glow: '#ffe2b8', land: ['#1b2740', '#121b2e', '#090e19'], accent: '#8fb8ff', mist: '#c4d6f2' },
]

const INK: Theme = {
  sky: ['#f6f1e5', '#ece3d2', '#dccfb6'],
  glow: '#fffaf0',
  land: ['#2f2f2d', '#1d1d1c', '#101010'],
  accent: '#b23a2e',
  mist: '#fff8ea',
}

function kindOf(prompt: string): Kind {
  if (/水墨|国风|山水|宣纸|禅意|墨|ink/i.test(prompt)) return 'ink'
  if (/极光|北极|冰岛|aurora/i.test(prompt)) return 'aurora'
  if (/沙漠|戈壁|敦煌|沙丘|desert/i.test(prompt)) return 'desert'
  if (/太空|宇宙|星|银河|space/i.test(prompt)) return 'space'
  if (/海|湖|水|浪|深海|ocean/i.test(prompt)) return 'ocean'
  if (/城市|街|霓虹|都市|赛博|city/i.test(prompt)) return 'city'
  if (/森林|树|绿|草原|雾|forest/i.test(prompt)) return 'forest'
  if (/山|雪|日出|日落|黄昏|mountain|sunset/i.test(prompt)) return 'mountain'
  return 'abstract'
}

function pick<T>(list: T[], r: () => number): T {
  return list[Math.min(list.length - 1, Math.floor(r() * list.length))]
}

function starField(ctx: CanvasRenderingContext2D, w: number, h: number, r: () => number, count: number) {
  for (let i = 0; i < count; i++) {
    const x = r() * w
    const y = r() * h * 0.78
    const s = 0.4 + r() * 1.9
    ctx.fillStyle = `rgba(255,255,255,${(0.12 + r() * 0.82).toFixed(2)})`
    ctx.fillRect(x, y, s, s)
    if (r() > 0.985) {
      ctx.strokeStyle = 'rgba(255,255,255,.5)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(x - 6, y)
      ctx.lineTo(x + 6, y)
      ctx.moveTo(x, y - 6)
      ctx.lineTo(x, y + 6)
      ctx.stroke()
    }
  }
}

function ridge(ctx: CanvasRenderingContext2D, r: () => number, w: number, h: number, baseY: number, amp: number, color: string) {
  ctx.beginPath()
  ctx.moveTo(0, baseY + (r() - 0.5) * amp * 0.6)
  const steps = 6 + Math.floor(r() * 3)
  for (let i = 1; i <= steps; i++) {
    const x = (w / steps) * i
    const y = baseY + (r() - 0.5) * amp - Math.sin((i / steps) * Math.PI) * amp * 0.7
    ctx.lineTo(x, y)
  }
  ctx.lineTo(w, h)
  ctx.lineTo(0, h)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

/**
 * 程序化艺术图：同一个提示词也会因为 seed 不同而产生完全不同的配色与构图。
 * 用作免费在线模型不可用时的离线兜底。
 */
export function paintLocalArt(
  canvas: HTMLCanvasElement,
  prompt: string,
  opts: { variant?: number; seed?: number; w?: number; h?: number } = {},
) {
  const w = opts.w ?? canvas.width
  const h = opts.h ?? canvas.height
  if (canvas.width !== w) canvas.width = w
  if (canvas.height !== h) canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const seed = (opts.seed ?? hash(prompt)) + (opts.variant ?? 0) * 977
  const r = rng(seed)
  const kind = kindOf(prompt)
  const theme = kind === 'ink' ? INK : pick(THEMES, r)
  const lightX = w * (0.16 + r() * 0.68)
  const lightY = h * (0.14 + r() * 0.22)
  const lightR = Math.min(w, h) * (0.04 + r() * 0.06)
  const hasSun = kind !== 'ink' && r() > 0.14

  ctx.clearRect(0, 0, w, h)
  const sky = ctx.createLinearGradient(0, 0, w * (0.15 + r() * 0.8), h)
  sky.addColorStop(0, theme.sky[0])
  sky.addColorStop(0.52, theme.sky[1])
  sky.addColorStop(1, theme.sky[2])
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)

  if (hasSun) {
    const halo = ctx.createRadialGradient(lightX, lightY, 0, lightX, lightY, lightR * 7)
    halo.addColorStop(0, theme.glow)
    halo.addColorStop(0.12, `${theme.glow}aa`)
    halo.addColorStop(0.45, `${theme.glow}22`)
    halo.addColorStop(1, 'transparent')
    ctx.fillStyle = halo
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fff8ec'
    ctx.beginPath()
    ctx.arc(lightX, lightY, lightR, 0, Math.PI * 2)
    ctx.fill()
  } else if (kind !== 'ink') {
    const mg = ctx.createRadialGradient(lightX, lightY, 0, lightX, lightY, lightR * 5)
    mg.addColorStop(0, 'rgba(255,255,255,.8)')
    mg.addColorStop(1, 'transparent')
    ctx.fillStyle = mg
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(255,255,255,.92)'
    ctx.beginPath()
    ctx.arc(lightX, lightY, lightR * 0.55, 0, Math.PI * 2)
    ctx.fill()
  }

  if (kind === 'space' || kind === 'aurora' || (!hasSun && kind !== 'ink')) {
    starField(ctx, w, h, r, kind === 'space' ? 280 : 160)
  }

  if (kind === 'space') {
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    for (let i = 0; i < 4; i++) {
      const nx = w * (0.15 + r() * 0.7)
      const ny = h * (0.12 + r() * 0.6)
      const nr = Math.min(w, h) * (0.16 + r() * 0.28)
      const ng = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr)
      ng.addColorStop(0, `${i % 2 ? theme.accent : theme.glow}44`)
      ng.addColorStop(0.55, `${theme.accent}18`)
      ng.addColorStop(1, 'transparent')
      ctx.fillStyle = ng
      ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2)
    }
    ctx.restore()
    const px = w * (r() > 0.5 ? 0.7 : 0.28)
    const py = h * (0.45 + r() * 0.2)
    const pr = Math.min(w, h) * (0.12 + r() * 0.12)
    const pg = ctx.createRadialGradient(px - pr * 0.45, py - pr * 0.45, pr * 0.08, px, py, pr)
    pg.addColorStop(0, theme.glow)
    pg.addColorStop(0.55, `${theme.accent}dd`)
    pg.addColorStop(1, theme.land[2])
    ctx.fillStyle = pg
    ctx.beginPath()
    ctx.arc(px, py, pr, 0, Math.PI * 2)
    ctx.fill()
    if (r() > 0.35) {
      ctx.strokeStyle = `${theme.accent}88`
      ctx.lineWidth = Math.max(2, pr * 0.05)
      ctx.beginPath()
      ctx.ellipse(px, py, pr * (1.5 + r() * 0.5), pr * (0.3 + r() * 0.2), -0.4 + r() * 0.8, 0, Math.PI * 2)
      ctx.stroke()
    }
    const sx = w * r()
    const sy = h * (0.1 + r() * 0.3)
    const sg = ctx.createLinearGradient(sx, sy, sx + w * 0.16, sy + h * 0.1)
    sg.addColorStop(0, 'rgba(255,255,255,.9)')
    sg.addColorStop(1, 'transparent')
    ctx.strokeStyle = sg
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(sx, sy)
    ctx.lineTo(sx + w * 0.16, sy + h * 0.1)
    ctx.stroke()
  } else if (kind === 'city') {
    const base = h * (0.74 + r() * 0.08)
    for (let layer = 0; layer < 4; layer++) {
      ctx.globalAlpha = 0.5 + layer * 0.16
      let x = -w * 0.05
      while (x < w * 1.05) {
        const bw = w * (0.035 + r() * 0.07)
        const bh = h * (0.1 + r() * (0.28 - layer * 0.035))
        const top = base - bh + layer * h * 0.04
        ctx.fillStyle = theme.land[Math.min(2, layer)]
        ctx.fillRect(x, top, bw, bh + h)
        if (r() > 0.8) {
          ctx.fillRect(x + bw * 0.5, top - h * 0.035, Math.max(1.5, w * 0.002), h * 0.035)
        }
        if (layer >= 2) {
          for (let wy = top + 10; wy < base - 8; wy += 15) {
            for (let wx = x + 5; wx < x + bw - 7; wx += 10) {
              if (r() > 0.58) {
                ctx.fillStyle = r() > 0.4 ? `${theme.accent}dd` : 'rgba(255,255,255,.5)'
                ctx.fillRect(wx, wy, 2.5, 4)
              }
            }
            ctx.fillStyle = theme.land[Math.min(2, layer)]
          }
        }
        x += bw + w * 0.004
      }
    }
    ctx.globalAlpha = 1
    for (let i = 0; i < 5; i++) {
      const nx = w * r()
      const ny = base - h * (0.05 + r() * 0.25)
      const nw = w * (0.02 + r() * 0.05)
      ctx.fillStyle = i % 2 ? `${theme.accent}cc` : `${theme.glow}cc`
      ctx.fillRect(nx, ny, nw, h * 0.006)
    }
    const gy = base + h * 0.05
    const wet = ctx.createLinearGradient(0, gy, 0, h)
    wet.addColorStop(0, `${theme.accent}2e`)
    wet.addColorStop(1, 'transparent')
    ctx.fillStyle = wet
    ctx.fillRect(0, gy, w, h - gy)
    for (let i = 0; i < 16; i++) {
      const rx = w * r()
      ctx.fillStyle = `${theme.accent}${r() > 0.5 ? '33' : '22'}`
      ctx.fillRect(rx, gy + r() * (h - gy), 2 + r() * 3, h * (0.03 + r() * 0.1))
    }
  } else if (kind === 'ocean') {
    const horizon = h * (0.5 + r() * 0.12)
    const water = ctx.createLinearGradient(0, horizon, 0, h)
    water.addColorStop(0, theme.sky[2])
    water.addColorStop(0.35, theme.land[0])
    water.addColorStop(1, theme.land[2])
    ctx.fillStyle = water
    ctx.fillRect(0, horizon, w, h - horizon)
    if (r() > 0.45) {
      ctx.globalAlpha = 0.5
      ridge(ctx, r, w, h, horizon + h * 0.02, h * 0.07, theme.land[2])
      ctx.globalAlpha = 1
    }
    for (let i = 0; i < 26; i++) {
      const y = horizon + Math.pow(i / 26, 1.7) * (h - horizon)
      const spread = (i / 26) * w * 0.16 + w * 0.015
      const len = spread * (0.4 + r() * 0.9)
      ctx.strokeStyle = `${theme.glow}${i < 14 ? 'aa' : '55'}`
      ctx.lineWidth = 1 + (i / 26) * 3
      ctx.beginPath()
      ctx.moveTo(lightX - len / 2, y)
      ctx.lineTo(lightX + len / 2, y)
      ctx.stroke()
    }
    for (let i = 0; i < 50; i++) {
      const y = horizon + r() * (h - horizon)
      const len = w * (0.03 + r() * 0.18)
      const x = r() * w
      ctx.strokeStyle = `rgba(255,255,255,${(0.04 + r() * 0.14).toFixed(2)})`
      ctx.lineWidth = 0.8 + r() * 1.8
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + len * 0.5, y + (r() - 0.5) * 6, x + len, y)
      ctx.stroke()
    }
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = `rgba(255,255,255,${(0.08 + r() * 0.16).toFixed(2)})`
      ctx.beginPath()
      ctx.arc(w * r(), h * (0.9 + r() * 0.09), 1 + r() * 3, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (kind === 'forest') {
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    for (let i = 0; i < 5; i++) {
      const spread = w * (0.02 + r() * 0.05)
      ctx.fillStyle = `${theme.glow}14`
      ctx.beginPath()
      ctx.moveTo(lightX, lightY)
      ctx.lineTo(lightX + spread + w * 0.12, h)
      ctx.lineTo(lightX + spread + w * 0.2, h)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
    for (let layer = 0; layer < 4; layer++) {
      const base = h * (0.68 + layer * 0.07)
      const count = 30 - layer * 4
      for (let i = 0; i < count; i++) {
        const x = r() * w
        const th = h * (0.12 + r() * (0.34 - layer * 0.045))
        ctx.fillStyle = theme.land[Math.min(2, layer)]
        ctx.beginPath()
        ctx.moveTo(x, base - th)
        ctx.lineTo(x + th * 0.26, base)
        ctx.lineTo(x - th * 0.26, base)
        ctx.closePath()
        ctx.fill()
        ctx.fillRect(x - Math.max(1, w * 0.002), base - th * 0.05, Math.max(1.5, w * 0.004), th * 0.05)
      }
    }
    for (let i = 0; i < 4; i++) {
      const fy = h * (0.42 + i * 0.11 + r() * 0.04)
      const fg = ctx.createLinearGradient(0, fy - h * 0.05, 0, fy + h * 0.07)
      fg.addColorStop(0, 'transparent')
      fg.addColorStop(0.5, `${theme.mist}22`)
      fg.addColorStop(1, 'transparent')
      ctx.fillStyle = fg
      ctx.fillRect(0, fy - h * 0.05, w, h * 0.12)
    }
    for (let i = 0; i < 24; i++) {
      const fx = w * r()
      const fy = h * (0.45 + r() * 0.45)
      const fr = 0.8 + r() * 2.4
      const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr * 4)
      fg.addColorStop(0, `${theme.glow}dd`)
      fg.addColorStop(1, 'transparent')
      ctx.fillStyle = fg
      ctx.beginPath()
      ctx.arc(fx, fy, fr * 4, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (kind === 'mountain') {
    const shore = h * (0.62 + r() * 0.12)
    ctx.globalAlpha = 0.5
    ridge(ctx, r, w, h, shore - h * 0.1, h * 0.2, theme.land[2])
    ctx.globalAlpha = 1
    ridge(ctx, r, w, h, shore, h * 0.3, theme.land[0])
    ridge(ctx, r, w, h, shore + h * 0.08, h * 0.18, theme.land[1])
    if (r() > 0.45) {
      const waterLine = h * (0.76 + r() * 0.08)
      const water = ctx.createLinearGradient(0, waterLine, 0, h)
      water.addColorStop(0, `${theme.sky[2]}dd`)
      water.addColorStop(1, theme.land[2])
      ctx.fillStyle = water
      ctx.fillRect(0, waterLine, w, h - waterLine)
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, waterLine, w, h - waterLine)
      ctx.clip()
      ctx.translate(0, waterLine * 2)
      ctx.scale(1, -1)
      ctx.globalAlpha = 0.2
      ridge(ctx, r, w, h, shore, h * 0.3, theme.land[0])
      ctx.restore()
      for (let i = 0; i < 22; i++) {
        const y = waterLine + Math.pow(r(), 1.4) * (h - waterLine)
        ctx.strokeStyle = `rgba(255,255,255,${(0.04 + r() * 0.12).toFixed(2)})`
        ctx.lineWidth = 0.8 + r() * 1.6
        ctx.beginPath()
        ctx.moveTo(w * r(), y)
        ctx.lineTo(w * (r() * 0.4) + w * 0.1, y)
        ctx.stroke()
      }
    }
    for (let i = 0; i < 3; i++) {
      const fy = shore - h * 0.02 + i * h * 0.06
      const fg = ctx.createLinearGradient(0, fy - h * 0.04, 0, fy + h * 0.06)
      fg.addColorStop(0, 'transparent')
      fg.addColorStop(0.5, `${theme.mist}26`)
      fg.addColorStop(1, 'transparent')
      ctx.fillStyle = fg
      ctx.fillRect(0, fy - h * 0.04, w, h * 0.1)
    }
    if (r() > 0.45) {
      ctx.strokeStyle = 'rgba(255,255,255,.5)'
      ctx.lineWidth = 1.2
      for (let i = 0; i < 5; i++) {
        const bx = w * (0.3 + r() * 0.4)
        const by = h * (0.18 + r() * 0.2)
        const bs = Math.min(w, h) * (0.008 + r() * 0.01)
        ctx.beginPath()
        ctx.moveTo(bx - bs, by)
        ctx.quadraticCurveTo(bx - bs * 0.4, by - bs * 0.7, bx, by)
        ctx.quadraticCurveTo(bx + bs * 0.4, by - bs * 0.7, bx + bs, by)
        ctx.stroke()
      }
    }
  } else if (kind === 'desert') {
    for (let layer = 0; layer < 4; layer++) {
      const base = h * (0.58 + layer * 0.09)
      ctx.fillStyle = theme.land[Math.min(2, layer)]
      ctx.beginPath()
      ctx.moveTo(0, base)
      ctx.bezierCurveTo(w * 0.22, base - h * (0.1 - layer * 0.012), w * 0.48, base + h * 0.07, w, base - h * (0.04 + r() * 0.05))
      ctx.lineTo(w, h)
      ctx.lineTo(0, h)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = `${theme.glow}${layer === 3 ? '44' : '22'}`
      ctx.lineWidth = 1.5 + r() * 1.5
      ctx.beginPath()
      ctx.moveTo(0, base)
      ctx.bezierCurveTo(w * 0.22, base - h * (0.1 - layer * 0.012), w * 0.48, base + h * 0.07, w, base - h * (0.04 + r() * 0.05))
      ctx.stroke()
    }
    for (let i = 0; i < 30; i++) {
      const y = h * (0.68 + r() * 0.3)
      ctx.strokeStyle = `rgba(255,255,255,${(0.03 + r() * 0.08).toFixed(2)})`
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(w * r(), y)
      ctx.lineTo(w * r(), y)
      ctx.stroke()
    }
    if (r() > 0.4) {
      const cy = h * (0.68 + r() * 0.12)
      const start = w * (0.2 + r() * 0.5)
      ctx.fillStyle = 'rgba(10,8,6,.75)'
      for (let i = 0; i < 4; i++) {
        const cx = start + i * w * 0.035
        ctx.beginPath()
        ctx.ellipse(cx, cy, w * 0.008, h * 0.006, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillRect(cx - w * 0.002, cy, Math.max(1, w * 0.0015), h * 0.018)
      }
    }
  } else if (kind === 'aurora') {
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    for (let i = 0; i < 5; i++) {
      const x0 = w * (0.08 + r() * 0.84)
      const ribbon = ctx.createLinearGradient(x0, h * 0.02, x0 + w * 0.08, h * 0.68)
      ribbon.addColorStop(0, `${theme.glow}00`)
      ribbon.addColorStop(0.25, `${theme.glow}88`)
      ribbon.addColorStop(0.6, `${theme.accent}66`)
      ribbon.addColorStop(1, `${theme.accent}00`)
      ctx.strokeStyle = ribbon
      ctx.lineWidth = w * (0.015 + r() * 0.045)
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(x0, h * 0.03)
      ctx.bezierCurveTo(x0 + w * 0.09, h * 0.22, x0 - w * 0.07, h * 0.38, x0 + w * 0.05, h * 0.62)
      ctx.stroke()
    }
    ctx.restore()
    ridge(ctx, r, w, h, h * 0.72, h * 0.16, theme.land[1])
    ridge(ctx, r, w, h, h * 0.82, h * 0.1, theme.land[0])
    const snow = ctx.createLinearGradient(0, h * 0.78, 0, h)
    snow.addColorStop(0, `${theme.mist}33`)
    snow.addColorStop(1, `${theme.land[2]}ee`)
    ctx.fillStyle = snow
    ctx.fillRect(0, h * 0.8, w, h * 0.2)
  } else if (kind === 'ink') {
    for (let i = 0; i < 320; i++) {
      ctx.strokeStyle = `rgba(90,80,64,${(0.015 + r() * 0.03).toFixed(3)})`
      ctx.lineWidth = 0.6
      const x = w * r()
      const y = h * r()
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + (r() - 0.5) * w * 0.05, y + (r() - 0.5) * h * 0.01)
      ctx.stroke()
    }
    ctx.globalAlpha = 0.22
    ridge(ctx, r, w, h, h * 0.52, h * 0.2, INK.land[2])
    ctx.globalAlpha = 0.38
    ridge(ctx, r, w, h, h * 0.62, h * 0.16, INK.land[1])
    ctx.globalAlpha = 0.85
    ridge(ctx, r, w, h, h * 0.74, h * 0.2, INK.land[0])
    ctx.globalAlpha = 1
    for (let i = 0; i < 90; i++) {
      const x = w * r()
      const y = h * (0.62 + r() * 0.3)
      ctx.strokeStyle = `rgba(20,20,19,${(0.05 + r() * 0.12).toFixed(2)})`
      ctx.lineWidth = 0.7 + r() * 1.4
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + (r() - 0.5) * w * 0.05, y + h * (0.01 + r() * 0.05))
      ctx.stroke()
    }
    for (let i = 0; i < 4; i++) {
      const fy = h * (0.55 + i * 0.09)
      const fg = ctx.createLinearGradient(0, fy - h * 0.04, 0, fy + h * 0.06)
      fg.addColorStop(0, 'transparent')
      fg.addColorStop(0.5, 'rgba(255,250,240,.75)')
      fg.addColorStop(1, 'transparent')
      ctx.fillStyle = fg
      ctx.fillRect(0, fy - h * 0.04, w, h * 0.1)
    }
    const seal = Math.min(w, h) * 0.075
    const sx = w - seal * 2.1
    const sy = h - seal * 2.1
    ctx.fillStyle = INK.accent
    ctx.fillRect(sx, sy, seal, seal)
    ctx.strokeStyle = 'rgba(255,248,236,.9)'
    ctx.lineWidth = Math.max(1, seal * 0.07)
    ctx.strokeRect(sx + seal * 0.16, sy + seal * 0.16, seal * 0.68, seal * 0.68)
    ctx.strokeStyle = 'rgba(30,30,28,.65)'
    ctx.lineWidth = Math.max(1, w * 0.0018)
    for (let i = 0; i < 4; i++) {
      const bx = w * (0.6 + r() * 0.3)
      const by = h * (0.12 + r() * 0.2)
      const bs = Math.min(w, h) * (0.012 + r() * 0.012)
      ctx.beginPath()
      ctx.moveTo(bx - bs, by)
      ctx.quadraticCurveTo(bx - bs * 0.4, by - bs * 0.6, bx, by)
      ctx.quadraticCurveTo(bx + bs * 0.4, by - bs * 0.6, bx + bs, by)
      ctx.stroke()
    }
  } else {
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    for (let i = 0; i < 6; i++) {
      const cx = w * r()
      const cy = h * r()
      const rad = Math.min(w, h) * (0.1 + r() * 0.3)
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad)
      const color = i % 3 === 0 ? theme.glow : i % 3 === 1 ? theme.accent : theme.mist
      g.addColorStop(0, `${color}77`)
      g.addColorStop(1, 'transparent')
      ctx.fillStyle = g
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2)
    }
    ctx.restore()
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = i % 2 ? `${theme.accent}55` : `${theme.glow}44`
      ctx.lineWidth = Math.min(w, h) * (0.004 + r() * 0.012)
      ctx.lineCap = 'round'
      ctx.beginPath()
      const y0 = h * r()
      ctx.moveTo(-w * 0.05, y0)
      ctx.bezierCurveTo(w * 0.3, y0 - h * (0.1 + r() * 0.3), w * 0.6, y0 + h * (0.1 + r() * 0.3), w * 1.05, h * (0.2 + r() * 0.6))
      ctx.stroke()
    }
    for (let i = 0; i < 18; i++) {
      const bx = w * r()
      const by = h * r()
      const br = Math.min(w, h) * (0.01 + r() * 0.08)
      const bg = ctx.createRadialGradient(bx, by, 0, bx, by, br)
      bg.addColorStop(0, `${theme.glow}55`)
      bg.addColorStop(1, 'transparent')
      ctx.fillStyle = bg
      ctx.beginPath()
      ctx.arc(bx, by, br, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // 颗粒 + 暗角 + 轻微漏光，避免画面太“平”
  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  const gr = rng(seed + 31)
  for (let i = 0; i < d.length; i += 4) {
    const n = (gr() - 0.5) * 14
    d[i] += n
    d[i + 1] += n
    d[i + 2] += n
  }
  ctx.putImageData(img, 0, 0)
  const strength = 0.32 + r() * 0.18
  const vg = ctx.createRadialGradient(w / 2, h * 0.46, h * 0.3, w / 2, h * 0.5, h * 1.1)
  vg.addColorStop(0, 'rgba(0,0,0,0)')
  vg.addColorStop(1, `rgba(0,0,0,${strength.toFixed(2)})`)
  ctx.fillStyle = vg
  ctx.fillRect(0, 0, w, h)
  if (r() > 0.45) {
    const lx = w * (r() > 0.5 ? 0.95 : 0.05)
    const ly = h * (0.05 + r() * 0.2)
    const leak = ctx.createRadialGradient(lx, ly, 0, lx, ly, w * 0.45)
    leak.addColorStop(0, `${theme.accent}1f`)
    leak.addColorStop(1, 'transparent')
    ctx.fillStyle = leak
    ctx.fillRect(0, 0, w, h)
  }
}

export function localArtUrl(prompt: string, w = 1024, h = 1024, seed?: number): string {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paintLocalArt(canvas, prompt, { w, h, seed: seed ?? randomSeed() })
  return canvas.toDataURL('image/png')
}

async function urlToDataUrl(url: string): Promise<string> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return blobToDataUrl(await res.blob())
}

/**
 * 图片生成三级降级：已配置图片模型 → 免费在线模型（Pollinations）→ 本地程序化。
 * 每次调用使用新的随机 seed，所以同一提示词也能得到不同画面。
 */
let lastFreeDirectAt = 0
const FREE_DIRECT_INTERVAL = 45_000

export async function generateImageAsset(
  prompt: string,
  settings: MediaSettings | null,
  w = 1024,
  h = 1024,
  opts: { seed?: number; online?: boolean; direct?: boolean; photo?: boolean } = {},
): Promise<ImageAsset> {
  const seed = opts.seed ?? randomSeed()
  const model = settings?.imageModel?.trim()
  const base = settings?.baseUrl?.trim().replace(/\/+$/, '') ?? ''
  const key = settings?.apiKey?.trim() ?? ''
  const usable = Boolean(model && base && (key || isLocal(base)))

  if (!usable) {
    if (opts.online !== false && opts.direct) {
      const now = Date.now()
      if (now - lastFreeDirectAt < FREE_DIRECT_INTERVAL) {
        const wait = Math.ceil((FREE_DIRECT_INTERVAL - (now - lastFreeDirectAt)) / 1000)
        return {
          src: localArtUrl(prompt, w, h, seed),
          remote: false,
          source: 'local',
          note: `免费在线模型每 45 秒 1 张，还需等待 ${wait} 秒，已先用本地生成`,
        }
      }
      lastFreeDirectAt = now
      return {
        src: directImageUrl(prompt, w, h, seed),
        remote: true,
        source: 'free',
        engine: 'Pollinations · flux',
        direct: true,
      }
    }
    let note = ''
    if (opts.online !== false) {
      try {
        return await generateFreeImage(prompt, w, h, seed)
      } catch (e) {
        note = e instanceof Error ? `免费在线模型暂不可用（${e.message}），已回退本地生成` : '免费在线模型暂不可用，已回退本地生成'
      }
    }
    if (opts.photo) {
      const photo = await generatePhotoAsset(prompt, w, seed)
      if (photo) return photo
    }
    return {
      src: localArtUrl(prompt, w, h, seed),
      remote: false,
      source: 'local',
      note: note || undefined,
    }
  }

  const res = await fetch(`${base}/images/generations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(key ? { Authorization: `Bearer ${key}` } : {}),
    },
    body: JSON.stringify({
      model,
      prompt,
      size: `${w}x${h}`,
      response_format: 'b64_json',
      watermark: false,
    }),
  })

  if (!res.ok) {
    let detail = ''
    try {
      detail = (await res.text()).slice(0, 200)
    } catch {
      /* ignore */
    }
    throw new Error(`图片接口失败（HTTP ${res.status}）${detail ? '：' + detail : ''}`)
  }

  const json = (await res.json()) as {
    data?: Array<{ b64_json?: string; url?: string }>
  }
  const item = json.data?.[0]
  if (item?.b64_json) {
    return { src: `data:image/png;base64,${item.b64_json}`, remote: true, source: 'model', engine: model }
  }
  if (item?.url) {
    try {
      return { src: await urlToDataUrl(item.url), remote: true, source: 'model', engine: model }
    } catch {
      return { src: item.url, remote: true, source: 'model', engine: model }
    }
  }
  throw new Error('图片接口没有返回图片')
}

/* ------------------------------------------------------------------ */
/* 分镜脚本                                                            */
/* ------------------------------------------------------------------ */

const SHOT_SETS: Record<string, Array<[string, string]>> = {
  product: [
    ['开场悬念', '产品局部特写，暗调背景，一束侧光扫过'],
    ['使用场景', '人物在真实场景中使用产品，环境虚化'],
    ['产品登场', '产品居中英雄镜头，慢速推近'],
    ['核心卖点', '微距细节，材质与工艺清晰可见'],
    ['体验反馈', '人物表情与动作，暖色氛围'],
    ['品牌落版', '品牌标识居中，留白干净'],
  ],
  travel: [
    ['远景开场', '广角空镜，天地留白，晨雾'],
    ['推进', '镜头缓慢推近主体，层次展开'],
    ['细节', '局部特写，光影与纹理'],
    ['人文', '人物背影或侧脸，环境交代'],
    ['转场', '大范围移动镜头，速度感'],
    ['收尾', '回到全景，光线落下'],
  ],
  food: [
    ['食材', '新鲜食材铺陈，俯拍'],
    ['制作', '手部动作特写，热气升腾'],
    ['出锅', '成品入镜，慢动作'],
    ['细节', '拉丝 / 流心 / 特写质感'],
    ['品尝', '第一口反应，真实表情'],
    ['店铺', '门头与招牌，暖光收尾'],
  ],
  event: [
    ['开场', '场馆空镜，灯光亮起'],
    ['人群', '观众入场，气氛热起来'],
    ['主舞台', '主体内容登场，追光'],
    ['互动', '参与者反应与互动细节'],
    ['高潮', '全场情绪最高点，快切'],
    ['收尾', '品牌露出，时间地点落版'],
  ],
  portrait: [
    ['初见', '人物侧脸，柔光，背景干净'],
    ['细节', '眼睛与手部特写，浅景深'],
    ['环境', '人物置身场景之中，交代身份'],
    ['情绪', '自然表情变化，抓拍感'],
    ['动作', '人物转身或前行，跟随镜头'],
    ['留白', '背影远去，画面安静下来'],
  ],
  tech: [
    ['启动', '暗场中设备亮起，冷光'],
    ['界面', '屏幕细节与交互特写'],
    ['场景', '真实环境中的使用状态'],
    ['性能', '抽象数据流与光效叠加'],
    ['对比', '前后差异，节奏加快'],
    ['落版', '产品与标识，干净收尾'],
  ],
  fitness: [
    ['热身', '呼吸与肌肉特写，晨光'],
    ['发力', '动作爆发瞬间，低角度'],
    ['汗水', '汗珠与纹理微距'],
    ['环境', '训练空间全景，节奏推进'],
    ['坚持', '表情与意志力特写'],
    ['放松', '拉伸与呼吸，画面慢下来'],
  ],
  fashion: [
    ['氛围', '布料与光影的特写'],
    ['轮廓', '模特剪影走入画面'],
    ['细节', '材质、缝线与配饰微距'],
    ['走位', '移动镜头跟随，节奏感'],
    ['情绪', '眼神与姿态，定格'],
    ['落版', '全身造型与留白'],
  ],
  story: [
    ['开场', '极简空镜，光线缓慢移动'],
    ['靠近', '镜头推进主体，层次展开'],
    ['细节', '局部特写，纹理清晰'],
    ['情绪', '人物或主体的状态变化'],
    ['转折', '运镜加快，画面产生张力'],
    ['收尾', '回到全景，光线收束'],
  ],
}

function shotSetOf(prompt: string): Array<[string, string]> {
  if (/产品|发布|上新|卖点|品牌|推广|广告/.test(prompt)) return SHOT_SETS.product
  if (/旅行|风景|山|海|湖|城市|日出|日落|露营/.test(prompt)) return SHOT_SETS.travel
  if (/美食|餐厅|咖啡|甜品|菜|吃/.test(prompt)) return SHOT_SETS.food
  if (/活动|发布会|展会|音乐节|开业|周年/.test(prompt)) return SHOT_SETS.event
  if (/人像|人物|肖像|写真|女孩|男孩/.test(prompt)) return SHOT_SETS.portrait
  if (/科技|数码|手机|电脑|软件|AI|智能/.test(prompt)) return SHOT_SETS.tech
  if (/健身|运动|跑步|训练|瑜伽/.test(prompt)) return SHOT_SETS.fitness
  if (/服装|时尚|穿搭|秀场|美妆/.test(prompt)) return SHOT_SETS.fashion
  return SHOT_SETS.story
}

const CAPTION_SETS: Array<Array<(topic: string) => string>> = [
  [
    (t) => `如果「${t}」有画面，应该从这一束光开始。`,
    () => '慢慢靠近，看清那些容易被忽略的细节。',
    (t) => `${t}，正在发生。`,
    () => '把节奏提起来，让情绪往前走。',
    () => '这一刻，值得被记住。',
    (t) => `${t} · 现在出发。`,
  ],
  [
    (t) => `关于「${t}」，故事从一个瞬间开始。`,
    () => '光落下来，画面有了呼吸。',
    (t) => `这就是「${t}」本来的样子。`,
    () => '不用解释，让镜头自己说话。',
    () => '有些瞬间，只发生一次。',
    (t) => `${t}，未完待续。`,
  ],
  [
    (t) => `把「${t}」放慢一点。`,
    () => '你会看见平时忽略的纹理与光。',
    (t) => `${t}，不止一种打开方式。`,
    () => '节奏往前走，情绪留在原地。',
    () => '记住这个画面。',
    (t) => `${t} · 下次见。`,
  ],
]

const LENSES = ['35mm 电影镜头', '50mm 标准镜头', '85mm 浅景深', '24mm 广角', '微距镜头']
const LIGHTS = ['柔和侧光', '逆光轮廓', '霓虹冷光', '自然窗光', '黄金时刻暖光']

export function buildStoryboard(prompt: string, seed = randomSeed()): Scene[] {
  const r = rng(seed)
  const set = shotSetOf(prompt)
  const topic =
    prompt
      .replace(/^(帮我|请|我想|我要|需要|做一?[个支张]|生成|制作)+/g, '')
      .replace(/[，。,.！!？?；;：:]/g, ' ')
      .trim()
      .slice(0, 14) || '这支短片'
  const captions = CAPTION_SETS[Math.floor(r() * CAPTION_SETS.length)]
  const lens = pick(LENSES, r)
  const light = pick(LIGHTS, r)
  return set.map(([title, shot], i) => ({
    id: `s${i + 1}`,
    title,
    prompt: `${prompt}，${shot}，${lens}，${light}`,
    caption: captions[i](topic),
    seconds: 4 + Math.floor(r() * 3),
  }))
}

export type FilmClip = { img: HTMLImageElement | null; seconds: number; caption: string }

/** 图片序列成片的单帧绘制：运镜 + 交叉溶解 + 字幕 */
export function drawFilmFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  clips: FilmClip[],
  t: number,
) {
  const total = clips.reduce((a, c) => a + c.seconds, 0)
  const time = Math.max(0, Math.min(total - 0.001, t))
  let acc = 0
  let idx = 0
  for (let i = 0; i < clips.length; i++) {
    if (time < acc + clips[i].seconds) {
      idx = i
      break
    }
    acc += clips[i].seconds
    idx = i
  }
  const clip = clips[idx]
  const localP = (time - acc) / clip.seconds

  const paint = (i: number, p: number) => {
    const img = clips[i].img
    if (!img) {
      ctx.fillStyle = '#0d0e14'
      ctx.fillRect(0, 0, w, h)
      return
    }
    const scale = 1.06 + p * 0.08
    const cover = Math.max(w / img.width, h / img.height) * scale
    const dw = img.width * cover
    const dh = img.height * cover
    const dx = (w - dw) / 2 + Math.sin(p * Math.PI) * 12
    const dy = (h - dh) / 2 - p * 10
    ctx.drawImage(img, dx, dy, dw, dh)
  }

  ctx.clearRect(0, 0, w, h)
  const prev = idx > 0 ? idx - 1 : null
  const fade = 0.6
  const sinceStart = time - acc
  if (prev != null && sinceStart < fade) {
    const k = sinceStart / fade
    ctx.save()
    ctx.globalAlpha = 1 - k
    paint(prev, 1)
    ctx.restore()
    ctx.save()
    ctx.globalAlpha = k
    paint(idx, localP)
    ctx.restore()
  } else {
    paint(idx, localP)
  }

  // 上下黑边
  const bar = Math.round(h * 0.055)
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, bar)
  ctx.fillRect(0, h - bar, w, bar)

  // 字幕
  if (clip.caption) {
    const fs = Math.round(h * 0.042)
    ctx.font = `500 ${fs}px -apple-system,"PingFang SC",sans-serif`
    ctx.textAlign = 'center'
    const text = clip.caption
    const maxW = w * 0.8
    // 简单逐字换行
    const lines: string[] = []
    let line = ''
    for (const ch of text) {
      if (ctx.measureText(line + ch).width > maxW && line) {
        lines.push(line)
        line = ch
      } else line += ch
    }
    if (line) lines.push(line)
    const lh = fs * 1.45
    const baseY = h - bar - fs * 0.9 - (lines.length - 1) * lh
    ctx.fillStyle = 'rgba(0,0,0,.42)'
    const padX = fs * 0.7
    const boxW = Math.min(maxW, Math.max(...lines.map((l) => ctx.measureText(l).width))) + padX * 2
    const boxH = lines.length * lh + fs * 0.6
    const bx = (w - boxW) / 2
    const by = baseY - fs * 1.05
    if (ctx.roundRect) {
      ctx.beginPath()
      ctx.roundRect(bx, by, boxW, boxH, 10)
      ctx.fill()
    } else {
      ctx.fillRect(bx, by, boxW, boxH)
    }
    ctx.fillStyle = '#fff'
    lines.forEach((l, i) => ctx.fillText(l, w / 2, baseY + i * lh))
    ctx.textAlign = 'left'
  }

  // 片尾淡出
  const tail = total - time
  if (tail < 0.8) {
    ctx.fillStyle = `rgba(0,0,0,${(0.8 - tail) / 0.8})`
    ctx.fillRect(0, 0, w, h)
  }
}
