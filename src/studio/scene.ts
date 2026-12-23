/* ------------------------------------------------------------------ */
/* HappyWan 视频合成：程序化多镜头渲染                                   */
/* ------------------------------------------------------------------ */

export const VIDEO_W = 960
export const VIDEO_H = 540
export const VIDEO_DURATION = 45

export type ShotType = 'peaks' | 'ridge' | 'lake' | 'forest' | 'city' | 'fireworks'

export interface Shot {
  title: string
  caption: string
  type: ShotType
  from: number
  to: number
}

export const SHOTS: Shot[] = [
  { title: '星夜雪峰', caption: '银河压在山脊上，风把雪粒吹成一条细线。', type: 'peaks', from: 0, to: 7.5 },
  { title: '日出山脊', caption: '第一缕光越过垭口，群山依次亮起。', type: 'ridge', from: 7.5, to: 14.5 },
  { title: '湖泊倒影', caption: '湖面像一块被打磨过的金属，把天空翻了过来。', type: 'lake', from: 14.5, to: 22 },
  { title: '森林晨雾', caption: '松林里光柱缓慢移动，尘埃在光里浮起。', type: 'forest', from: 22, to: 29 },
  { title: '城市黄昏', caption: '黄昏把玻璃幕墙烧成橘色，车流开始加速。', type: 'city', from: 29, to: 36.5 },
  { title: '星河烟花', caption: '烟花在河面炸开，最后一帧落回星河。', type: 'fireworks', from: 36.5, to: 45 },
]

export type ThemeId = 'snow' | 'desert' | 'neon' | 'ocean'

export const THEMES: Record<ThemeId, { label: string; tint: string; alpha: number; accent: string; audio: number }> = {
  snow: { label: '雪境', tint: '#bcd8ff', alpha: 0.34, accent: '#8fb6ff', audio: 0 },
  desert: { label: '荒漠', tint: '#ffb072', alpha: 0.38, accent: '#ffb072', audio: -2 },
  neon: { label: '霓虹', tint: '#b06bff', alpha: 0.36, accent: '#c08bff', audio: 3 },
  ocean: { label: '深海', tint: '#4ff0d8', alpha: 0.3, accent: '#4ff0d8', audio: 5 },
}

export function mulberry32(a: number) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shotIndexAt(t: number) {
  for (let i = SHOTS.length - 1; i >= 0; i--) if (t >= SHOTS[i].from) return i
  return 0
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const ease = (v: number) => v * v * (3 - 2 * v)

/* ------------------------------------------------------------------ */
/* 基础绘制                                                             */
/* ------------------------------------------------------------------ */

function sky(ctx: CanvasRenderingContext2D, w: number, h: number, stops: [number, string][]) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  stops.forEach(([p, c]) => g.addColorStop(p, c))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function stars(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, t: number, density = 150) {
  const r = mulberry32(seed)
  for (let i = 0; i < density; i++) {
    const x = r() * w
    const y = r() * h * 0.66
    const size = 0.4 + r() * 1.5
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + r() * 1.4) + i))
    ctx.globalAlpha = tw * 0.9
    ctx.fillStyle = r() > 0.85 ? '#ffe6c8' : '#ffffff'
    ctx.fillRect(x, y, size, size)
  }
  ctx.globalAlpha = 1
}

/** 一层山脊，返回山脊顶部点，方便画雪线和倒影 */
function ridge(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  baseY: number,
  amp: number,
  color: string,
  smooth = true,
) {
  const r = mulberry32(seed)
  const n = 7
  const pts: [number, number][] = []
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * (w + 120) - 60
    const peak = i % 2 === 0 ? 1 : 0.42 + r() * 0.24
    pts.push([x, baseY - amp * (0.32 + r() * 0.68) * peak])
  }
  ctx.beginPath()
  ctx.moveTo(-60, h)
  ctx.lineTo(pts[0][0], pts[0][1])
  if (smooth) {
    for (let i = 1; i < pts.length; i++) {
      const [px, py] = pts[i - 1]
      const [cx, cy] = pts[i]
      const mx = (px + cx) / 2
      ctx.quadraticCurveTo(px, py, mx, (py + cy) / 2)
      ctx.quadraticCurveTo(cx, cy, cx, cy)
    }
  } else {
    pts.slice(1).forEach(([x, y]) => ctx.lineTo(x, y))
  }
  ctx.lineTo(w + 60, h)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  return pts
}

function snowCaps(ctx: CanvasRenderingContext2D, pts: [number, number][], color: string) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 2.2
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  pts.slice(1).forEach(([x, y]) => ctx.lineTo(x, y))
  ctx.stroke()
  ctx.restore()
}

function birds(ctx: CanvasRenderingContext2D, w: number, t: number, color: string, yBase: number) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1.4
  for (let i = 0; i < 5; i++) {
    const x = ((t * (26 + i * 6) + i * 130) % (w + 140)) - 70
    const y = yBase + Math.sin(t * 1.2 + i) * 8 + i * 9
    const s = 4 + i * 0.6
    ctx.beginPath()
    ctx.moveTo(x - s, y)
    ctx.quadraticCurveTo(x - s / 2, y - s * 0.7, x, y)
    ctx.quadraticCurveTo(x + s / 2, y - s * 0.7, x + s, y)
    ctx.stroke()
  }
  ctx.restore()
}

function grain(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  ctx.save()
  ctx.globalAlpha = 0.05
  const g = ctx.createPattern(grainTile(), 'repeat')
  if (g) {
    ctx.translate((t * 37) % 64, (t * 53) % 64)
    ctx.fillStyle = g
    ctx.fillRect(-64, -64, w + 128, h + 128)
  }
  ctx.restore()
}

let grainCanvas: HTMLCanvasElement | null = null
function grainTile() {
  if (grainCanvas) return grainCanvas
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(64, 64)
  const r = mulberry32(99)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = r() * 255
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
    img.data[i + 3] = 40
  }
  ctx.putImageData(img, 0, 0)
  grainCanvas = c
  return c
}

function vignette(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createRadialGradient(w / 2, h * 0.46, h * 0.28, w / 2, h * 0.5, h * 0.95)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(1, 'rgba(0,0,0,0.55)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

/* ------------------------------------------------------------------ */
/* 分镜                                                                 */
/* ------------------------------------------------------------------ */

function peaksShot(ctx: CanvasRenderingContext2D, w: number, h: number, p: number, t: number, seed: number) {
  sky(ctx, w, h, [
    [0, '#04060f'],
    [0.45, '#0b1330'],
    [0.72, '#22305c'],
    [1, '#42537f'],
  ])
  stars(ctx, w, h, seed + 3, t, 190)
  glow(ctx, w * 0.72, h * 0.19, 170, 'rgba(180,205,255,0.5)', 0.9)
  ctx.fillStyle = '#eef3ff'
  ctx.beginPath()
  ctx.arc(w * 0.72, h * 0.19, 16, 0, Math.PI * 2)
  ctx.fill()

  const r = mulberry32(seed)
  const ridges = [
    { base: h * 0.72, amp: 150, color: '#1b2747', seed: seed + 11 },
    { base: h * 0.83, amp: 120, color: '#111a33', seed: seed + 23 },
    { base: h * 0.96, amp: 96, color: '#080d1c', seed: seed + 37 },
  ]
  ridges.forEach((rd, i) => {
    const pts = ridge(ctx, w, h, rd.seed, rd.base, rd.amp, rd.color)
    snowCaps(ctx, pts, `rgba(200,220,255,${0.5 - i * 0.12})`)
  })

  // 飘雪
  const rs = mulberry32(seed + 71)
  for (let i = 0; i < 90; i++) {
    const x = (rs() * w + t * (18 + rs() * 26)) % w
    const y = (rs() * h + t * (16 + rs() * 30)) % h
    ctx.globalAlpha = 0.18 + rs() * 0.5
    ctx.fillStyle = '#fff'
    ctx.fillRect(x, y, 1.6, 1.6)
  }
  ctx.globalAlpha = 1
  void p
  void r
}

function ridgeShot(ctx: CanvasRenderingContext2D, w: number, h: number, p: number, t: number, seed: number) {
  sky(ctx, w, h, [
    [0, '#1d1030'],
    [0.34, '#5b2b52'],
    [0.58, '#c46a4e'],
    [0.76, '#f2a35f'],
    [1, '#ffd9a0'],
  ])
  const sunY = h * (0.72 - ease(clamp01(p * 1.15)) * 0.16)
  glow(ctx, w * 0.5, sunY, 280, 'rgba(255,196,120,0.65)', 0.95)
  glow(ctx, w * 0.5, sunY, 110, 'rgba(255,240,200,0.95)', 1)
  ctx.fillStyle = '#fff7e2'
  ctx.beginPath()
  ctx.arc(w * 0.5, sunY, 30, 0, Math.PI * 2)
  ctx.fill()

  birds(ctx, w, t, 'rgba(40,20,30,0.55)', h * 0.3)

  const pts1 = ridge(ctx, w, h, seed + 5, h * 0.78, 120, '#7a3f52')
  snowCaps(ctx, pts1, 'rgba(255,205,170,0.5)')
  const pts2 = ridge(ctx, w, h, seed + 17, h * 0.88, 90, '#4a2436')
  snowCaps(ctx, pts2, 'rgba(255,180,150,0.35)')
  ridge(ctx, w, h, seed + 29, h * 1.02, 80, '#1d0f1c')
}

function lakeShot(ctx: CanvasRenderingContext2D, w: number, h: number, p: number, t: number, seed: number) {
  const horizon = h * 0.56
  sky(ctx, w, h, [
    [0, '#0a1330'],
    [0.35, '#27406b'],
    [0.56, '#7b9ac4'],
    [1, '#c9d8e8'],
  ])
  glow(ctx, w * 0.3, horizon - 40, 220, 'rgba(255,210,170,0.45)', 0.8)

  const pts = ridge(ctx, w, h, seed + 13, horizon + 6, 130, '#1b2b47')
  snowCaps(ctx, pts, 'rgba(220,235,255,0.55)')

  // 水面
  const wg = ctx.createLinearGradient(0, horizon, 0, h)
  wg.addColorStop(0, 'rgba(150,180,215,0.85)')
  wg.addColorStop(0.4, 'rgba(38,60,95,0.95)')
  wg.addColorStop(1, 'rgba(10,20,38,1)')
  ctx.fillStyle = wg
  ctx.fillRect(0, horizon, w, h - horizon)

  // 倒影
  ctx.save()
  ctx.globalAlpha = 0.22
  ctx.translate(0, horizon * 2)
  ctx.scale(1, -1)
  ridge(ctx, w, h, seed + 13, horizon + 6, 130, '#9fb8dc')
  ctx.restore()

  // 波纹
  ctx.save()
  for (let i = 0; i < 46; i++) {
    const r = mulberry32(seed + i * 7)
    const y = horizon + 4 + i * ((h - horizon) / 46)
    const x = ((r() * w + t * (8 + r() * 16)) % (w + 200)) - 100
    const len = 22 + r() * 90
    ctx.globalAlpha = 0.05 + (1 - i / 46) * 0.18
    ctx.fillStyle = '#dbe9ff'
    ctx.fillRect(x, y, len, 1.2)
  }
  ctx.restore()

  // 水面月光
  glow(ctx, w * 0.3, horizon + 60, 130, 'rgba(255,225,190,0.32)', 0.8)
  void p
}

function forestShot(ctx: CanvasRenderingContext2D, w: number, h: number, p: number, t: number, seed: number) {
  sky(ctx, w, h, [
    [0, '#22301f'],
    [0.36, '#5d7245'],
    [0.66, '#a9b57c'],
    [1, '#dfe3b8'],
  ])
  // 光柱
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  for (let i = 0; i < 4; i++) {
    const x = w * (0.24 + i * 0.19) + Math.sin(t * 0.5 + i) * 12
    const g = ctx.createLinearGradient(x, 0, x + 90, h)
    g.addColorStop(0, 'rgba(255,244,190,0.4)')
    g.addColorStop(1, 'rgba(255,244,190,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(x - 18, 0)
    ctx.lineTo(x + 26, 0)
    ctx.lineTo(x + 150, h)
    ctx.lineTo(x + 40, h)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()

  const layer = (count: number, baseY: number, scale: number, color: string, speed: number, sd: number) => {
    const r = mulberry32(sd)
    ctx.fillStyle = color
    for (let i = 0; i < count; i++) {
      const x = ((r() * w + p * speed * w) % (w + 160)) - 80
      const hh = (110 + r() * 190) * scale
      const tw = (16 + r() * 20) * scale
      ctx.fillRect(x, baseY - hh, tw * 0.16, hh)
      for (let k = 0; k < 4; k++) {
        const yy = baseY - hh * (0.35 + k * 0.16)
        const ww = tw * (1.5 - k * 0.22)
        ctx.beginPath()
        ctx.moveTo(x + tw * 0.08, yy - 26 * scale)
        ctx.lineTo(x + tw * 0.08 - ww, yy + 12 * scale)
        ctx.lineTo(x + tw * 0.08 + ww, yy + 12 * scale)
        ctx.closePath()
        ctx.fill()
      }
    }
  }
  layer(16, h * 0.9, 0.65, 'rgba(52,70,44,0.55)', 0.02, seed + 2)
  layer(12, h * 0.96, 0.95, 'rgba(28,42,26,0.8)', 0.012, seed + 8)
  layer(8, h * 1.04, 1.35, '#101a10', 0.006, seed + 15)

  // 萤火
  const rf = mulberry32(seed + 41)
  for (let i = 0; i < 34; i++) {
    const x = rf() * w
    const y = h * 0.4 + rf() * h * 0.5 + Math.sin(t * 1.5 + i) * 10
    const a = 0.25 + 0.6 * Math.abs(Math.sin(t * 2 + i * 1.7))
    glow(ctx, x, y, 10, 'rgba(255,232,150,0.9)', a * 0.7)
  }
}

function cityShot(ctx: CanvasRenderingContext2D, w: number, h: number, p: number, t: number, seed: number) {
  const horizon = h * 0.74
  sky(ctx, w, h, [
    [0, '#1a1030'],
    [0.32, '#5c2b55'],
    [0.56, '#b35a59'],
    [0.74, '#e8935f'],
    [1, '#f5c68b'],
  ])
  glow(ctx, w * 0.62, horizon - 40, 240, 'rgba(255,180,120,0.55)', 0.85)

  const r = mulberry32(seed + 21)
  // 远景
  ctx.fillStyle = 'rgba(60,42,64,0.75)'
  for (let i = 0; i < 28; i++) {
    const bw = 18 + r() * 40
    const bh = 40 + r() * 150
    const x = i * (w / 28) - 10 + r() * 8
    ctx.fillRect(x, horizon - bh, bw, bh)
  }
  // 近景
  const rb = mulberry32(seed + 44)
  for (let i = 0; i < 16; i++) {
    const bw = 42 + rb() * 58
    const bh = 90 + rb() * 210
    const x = i * (w / 16) - 16
    const y = horizon - bh
    ctx.fillStyle = '#1c1526'
    ctx.fillRect(x, y, bw, bh)
    // 窗
    const rw = mulberry32(seed + i * 13)
    for (let k = 0; k < 60; k++) {
      const wx = x + 5 + rw() * (bw - 12)
      const wy = y + 8 + rw() * (bh - 16)
      const lit = rw()
      if (lit > 0.42) {
        ctx.fillStyle = lit > 0.82 ? 'rgba(255,226,160,0.95)' : 'rgba(160,200,255,0.5)'
        ctx.fillRect(wx, wy, 2.4, 3.4)
      }
    }
    // 天线 + 航空灯
    if (i % 4 === 0) {
      ctx.fillStyle = '#1c1526'
      ctx.fillRect(x + bw / 2, y - 22, 2, 22)
      ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i))
      ctx.fillStyle = '#ff5a5a'
      ctx.fillRect(x + bw / 2 - 1, y - 24, 4, 4)
      ctx.globalAlpha = 1
    }
  }

  // 地面 + 湿反光
  const gg = ctx.createLinearGradient(0, horizon, 0, h)
  gg.addColorStop(0, '#241a2c')
  gg.addColorStop(1, '#0d0a12')
  ctx.fillStyle = gg
  ctx.fillRect(0, horizon, w, h - horizon)
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  glow(ctx, w * 0.62, horizon + 40, 220, 'rgba(255,150,90,0.28)', 0.8)
  ctx.restore()

  // 车轨
  for (let i = 0; i < 9; i++) {
    const y = horizon + 14 + i * 10
    const speed = 120 + i * 34
    const x = ((t * speed + i * 210) % (w + 300)) - 150
    const len = 60 + i * 14
    const g = ctx.createLinearGradient(x, y, x + len, y)
    g.addColorStop(0, i % 2 ? 'rgba(255,90,90,0)' : 'rgba(255,220,150,0)')
    g.addColorStop(1, i % 2 ? 'rgba(255,90,90,0.8)' : 'rgba(255,220,150,0.8)')
    ctx.fillStyle = g
    ctx.fillRect(x, y, len, 2)
  }
  void p
}

function fireworksShot(ctx: CanvasRenderingContext2D, w: number, h: number, p: number, t: number, seed: number) {
  sky(ctx, w, h, [
    [0, '#05060f'],
    [0.5, '#0d1230'],
    [0.78, '#1b2350'],
    [1, '#2c3768'],
  ])
  stars(ctx, w, h, seed + 61, t, 120)

  const horizon = h * 0.8
  // 河面
  const wg = ctx.createLinearGradient(0, horizon, 0, h)
  wg.addColorStop(0, 'rgba(30,40,80,0.9)')
  wg.addColorStop(1, 'rgba(5,8,18,1)')
  ctx.fillStyle = wg
  ctx.fillRect(0, horizon, w, h - horizon)

  // 城市轮廓
  const rc = mulberry32(seed + 9)
  ctx.fillStyle = 'rgba(10,14,28,0.95)'
  for (let i = 0; i < 22; i++) {
    const bw = 26 + rc() * 44
    const bh = 20 + rc() * 54
    ctx.fillRect(i * (w / 22) - 6, horizon - bh, bw, bh)
  }

  const palette = ['#ffd27a', '#ff8a9a', '#9ad8ff', '#c8a4ff', '#8affc8']
  for (let b = 0; b < 6; b++) {
    const start = 0.6 + b * 1.35
    const age = t - start
    if (age < 0 || age > 2.4) continue
    const bx = w * (0.14 + ((b * 0.37 + seed * 0.013) % 0.72))
    const by = h * (0.13 + ((b * 0.21) % 0.38))
    const color = palette[b % palette.length]
    const fade = 1 - age / 2.4
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2 + b
      const speed = 62 + ((i * 37) % 90)
      const rr = speed * age * (0.85 - age * 0.16)
      const x = bx + Math.cos(a) * rr
      const y = by + Math.sin(a) * rr + age * age * 26
      ctx.globalAlpha = fade * (0.35 + (i % 3) * 0.18)
      ctx.fillStyle = color
      ctx.fillRect(x, y, 2, 2)
    }
    ctx.restore()
    glow(ctx, bx, by, 90 * fade + 20, color, fade * 0.6)
    // 水面倒影
    ctx.save()
    ctx.globalAlpha = fade * 0.16
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2
      ctx.fillStyle = color
      ctx.fillRect(bx + Math.cos(a) * 50 * age, horizon + 10 + Math.sin(a) * 12 * age, 2, 3)
    }
    ctx.restore()
  }
  void p
}

const RENDERERS: Record<ShotType, (c: CanvasRenderingContext2D, w: number, h: number, p: number, t: number, seed: number) => void> = {
  peaks: peaksShot,
  ridge: ridgeShot,
  lake: lakeShot,
  forest: forestShot,
  city: cityShot,
  fireworks: fireworksShot,
}

/** 渲染某一镜头的一帧（含镜头内推拉） */
export function drawScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  shot: Shot,
  localP: number,
  t: number,
  seed: number,
  themeId: ThemeId,
) {
  const p = clamp01(localP)
  ctx.save()
  ctx.clearRect(0, 0, w, h)
  // 缓慢推镜
  const zoom = 1.045 + 0.05 * p
  const panX = Math.sin(p * Math.PI * 0.9) * 16
  const panY = -p * 8
  ctx.translate(w / 2, h / 2)
  ctx.scale(zoom, zoom)
  ctx.translate(-w / 2 + panX, -h / 2 + panY)
  RENDERERS[shot.type](ctx, w, h, p, t, seed)
  ctx.restore()

  // 调色
  const theme = THEMES[themeId]
  ctx.save()
  ctx.globalCompositeOperation = 'soft-light'
  ctx.globalAlpha = theme.alpha
  ctx.fillStyle = theme.tint
  ctx.fillRect(0, 0, w, h)
  ctx.restore()

  grain(ctx, w, h, t)
  vignette(ctx, w, h)

  // 电影黑边
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, 18)
  ctx.fillRect(0, h - 18, w, 18)

  // 镜头内淡入淡出（首个镜头不做淡入，保证封面帧可见）
  const fade = 0.25
  let a = 0
  if (p < fade && shot.from > 0) a = 1 - p / fade
  else if (p > 1 - fade) a = (p - (1 - fade)) / fade
  if (a > 0) {
    ctx.fillStyle = `rgba(0,0,0,${a})`
    ctx.fillRect(0, 0, w, h)
  }
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  seed: number,
  themeId: ThemeId,
  offA?: CanvasRenderingContext2D,
  offB?: CanvasRenderingContext2D,
) {
  const idx = shotIndexAt(Math.max(0, Math.min(VIDEO_DURATION - 0.001, t)))
  const shot = SHOTS[idx]
  const local = t - shot.from
  const prev = idx > 0 ? SHOTS[idx - 1] : null
  const FADE = 0.7

  if (prev && local < FADE && offA && offB) {
    const k = ease(local / FADE)
    const prevP = (prev.to - (FADE - local) - prev.from) / (prev.to - prev.from)
    drawScene(offA, w, h, prev, prevP, t, seed, themeId)
    drawScene(offB, w, h, shot, local / (shot.to - shot.from), t, seed, themeId)
    ctx.clearRect(0, 0, w, h)
    ctx.globalAlpha = 1
    ctx.drawImage(offA.canvas, 0, 0)
    ctx.globalAlpha = k
    ctx.drawImage(offB.canvas, 0, 0)
    ctx.globalAlpha = 1
  } else {
    drawScene(ctx, w, h, shot, local / (shot.to - shot.from), t, seed, themeId)
  }
}
