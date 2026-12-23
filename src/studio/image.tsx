import {
  Brush,
  Download,
  Eraser,
  ImagePlus,
  Loader2,
  RotateCcw,
  Sparkles,
  Undo2,
  Upload,
  Wand2,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import StudioShell from './shell'

/* ------------------------------------------------------------------ */
/* Nano Banana 3：选择并修改图片的任意部分                               */
/* ------------------------------------------------------------------ */

const IW = 1200
const IH = 800

type PresetId = 'sunset' | 'neon' | 'still'

const PRESETS: { id: PresetId; label: string }[] = [
  { id: 'sunset', label: '日落湖山' },
  { id: 'neon', label: '霓虹街景' },
  { id: 'still', label: '静物暖光' },
]

function rand(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function grain(ctx: CanvasRenderingContext2D, w: number, h: number, alpha = 0.045) {
  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  const r = rand(7)
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * 46
    d[i] += n
    d[i + 1] += n
    d[i + 2] += n
  }
  ctx.putImageData(img, 0, 0)
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, h)
  ctx.restore()
}

function vignette(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createRadialGradient(w / 2, h * 0.45, h * 0.3, w / 2, h * 0.5, h * 1.05)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(1, 'rgba(0,0,0,0.5)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

function paintSunset(ctx: CanvasRenderingContext2D) {
  const sky = ctx.createLinearGradient(0, 0, 0, IH * 0.62)
  sky.addColorStop(0, '#2a1738')
  sky.addColorStop(0.35, '#66304f')
  sky.addColorStop(0.68, '#c9614b')
  sky.addColorStop(1, '#f6b070')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, IW, IH * 0.62)

  const sx = 838
  const sy = 336
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 300)
  glow.addColorStop(0, 'rgba(255,236,190,1)')
  glow.addColorStop(0.25, 'rgba(255,190,120,0.75)')
  glow.addColorStop(1, 'rgba(255,170,90,0)')
  ctx.fillStyle = glow
  ctx.fillRect(sx - 320, sy - 320, 640, 640)
  ctx.fillStyle = '#fff4d6'
  ctx.beginPath()
  ctx.arc(sx, sy, 46, 0, Math.PI * 2)
  ctx.fill()

  // 云
  const rc = rand(21)
  for (let i = 0; i < 16; i++) {
    const x = rc() * IW
    const y = 120 + rc() * 260
    const w = 180 + rc() * 320
    const h = 12 + rc() * 22
    const g = ctx.createLinearGradient(x, y, x, y + h)
    g.addColorStop(0, `rgba(255,210,190,${0.16 + rc() * 0.16})`)
    g.addColorStop(1, 'rgba(255,170,140,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  // 山
  const ridge = (base: number, amp: number, color: string, seed: number) => {
    const r = rand(seed)
    ctx.beginPath()
    ctx.moveTo(0, IH)
    let x = -40
    ctx.lineTo(0, base - amp * (0.3 + r() * 0.4))
    while (x < IW + 80) {
      x += 90 + r() * 130
      ctx.lineTo(x, base - amp * (0.15 + r() * 0.9))
    }
    ctx.lineTo(IW, IH)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
  }
  ridge(IH * 0.66, 190, '#5b3348', 5)
  ridge(IH * 0.72, 150, '#3d2233', 9)
  ridge(IH * 0.78, 105, '#241322', 13)

  // 水面
  const water = ctx.createLinearGradient(0, IH * 0.66, 0, IH)
  water.addColorStop(0, '#8d4a45')
  water.addColorStop(0.35, '#3e2233')
  water.addColorStop(1, '#160d18')
  ctx.fillStyle = water
  ctx.fillRect(0, IH * 0.66, IW, IH * 0.34)

  // 倒影光柱
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  const refl = ctx.createLinearGradient(sx - 60, IH * 0.66, sx + 60, IH)
  refl.addColorStop(0, 'rgba(255,190,120,0.55)')
  refl.addColorStop(1, 'rgba(255,150,90,0)')
  ctx.fillStyle = refl
  ctx.beginPath()
  ctx.moveTo(sx - 40, IH * 0.66)
  ctx.lineTo(sx + 40, IH * 0.66)
  ctx.lineTo(sx + 120, IH)
  ctx.lineTo(sx - 120, IH)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  // 波纹
  const rw = rand(31)
  for (let i = 0; i < 70; i++) {
    const y = IH * 0.67 + rw() * IH * 0.33
    const x = rw() * IW
    const len = 40 + rw() * 180
    ctx.globalAlpha = 0.06 + rw() * 0.14
    ctx.fillStyle = '#ffd7b0'
    ctx.fillRect(x, y, len, 1.6)
  }
  ctx.globalAlpha = 1

  // 飞鸟
  ctx.strokeStyle = 'rgba(35,18,32,0.7)'
  ctx.lineWidth = 2.4
  ;[[300, 190], [340, 210], [380, 182], [420, 205]].forEach(([x, y], i) => {
    const s = 9 + i
    ctx.beginPath()
    ctx.moveTo(x - s, y)
    ctx.quadraticCurveTo(x - s / 2, y - s * 0.8, x, y)
    ctx.quadraticCurveTo(x + s / 2, y - s * 0.8, x + s, y)
    ctx.stroke()
  })

  grain(ctx, IW, IH)
  vignette(ctx, IW, IH)
}

function paintNeon(ctx: CanvasRenderingContext2D) {
  const sky = ctx.createLinearGradient(0, 0, 0, IH)
  sky.addColorStop(0, '#06060f')
  sky.addColorStop(0.5, '#141028')
  sky.addColorStop(1, '#1d0f22')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, IW, IH)

  const horizon = IH * 0.66
  const glow = ctx.createRadialGradient(IW * 0.5, horizon, 0, IW * 0.5, horizon, 520)
  glow.addColorStop(0, 'rgba(255,80,180,0.28)')
  glow.addColorStop(1, 'rgba(255,80,180,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, IW, IH)

  const r = rand(77)
  // 楼
  let x = -30
  const neon = ['#ff4fa3', '#51e8ff', '#ffd166', '#a06bff']
  while (x < IW + 60) {
    const w = 70 + r() * 130
    const h = 130 + r() * 340
    const top = horizon - h
    ctx.fillStyle = '#0b0b18'
    ctx.fillRect(x, top, w, h)
    // 窗
    for (let k = 0; k < 90; k++) {
      const wx = x + 8 + r() * (w - 18)
      const wy = top + 8 + r() * (h - 20)
      if (r() > 0.45) {
        ctx.fillStyle = r() > 0.8 ? 'rgba(255,214,150,0.9)' : 'rgba(120,170,255,0.28)'
        ctx.fillRect(wx, wy, 3, 4.5)
      }
    }
    // 霓虹招牌
    if (r() > 0.45) {
      const c = neon[Math.floor(r() * neon.length)]
      const sy = top + 20 + r() * 80
      ctx.save()
      ctx.shadowColor = c
      ctx.shadowBlur = 26
      ctx.fillStyle = c
      ctx.fillRect(x + w * 0.2, sy, w * 0.6, 7)
      ctx.fillRect(x + w * 0.32, sy + 16, w * 0.36, 5)
      ctx.restore()
    }
    x += w + 6
  }

  // 街面
  const street = ctx.createLinearGradient(0, horizon, 0, IH)
  street.addColorStop(0, '#1a1220')
  street.addColorStop(1, '#07060c')
  ctx.fillStyle = street
  ctx.fillRect(0, horizon, IW, IH - horizon)

  // 反光
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  for (let i = 0; i < 26; i++) {
    const c = neon[i % neon.length]
    const rx = r() * IW
    const g = ctx.createLinearGradient(0, horizon, 0, IH)
    g.addColorStop(0, `${c}55`)
    g.addColorStop(1, `${c}00`)
    ctx.fillStyle = g
    ctx.fillRect(rx, horizon, 6 + r() * 26, IH - horizon)
  }
  ctx.restore()

  // 车灯
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 8; i++) {
    const y = horizon + 20 + i * 14
    const cx = r() * IW
    const g = ctx.createLinearGradient(cx, y, cx + 140, y)
    g.addColorStop(0, 'rgba(255,70,70,0)')
    g.addColorStop(1, 'rgba(255,70,70,0.85)')
    ctx.fillStyle = g
    ctx.fillRect(cx, y, 140, 2.4)
  }
  ctx.restore()

  grain(ctx, IW, IH, 0.06)
  vignette(ctx, IW, IH)
}

function paintStill(ctx: CanvasRenderingContext2D) {
  const wall = ctx.createLinearGradient(0, 0, IW, IH)
  wall.addColorStop(0, '#efdfcd')
  wall.addColorStop(0.55, '#e2cbb2')
  wall.addColorStop(1, '#c9ab8d')
  ctx.fillStyle = wall
  ctx.fillRect(0, 0, IW, IH)

  const light = ctx.createRadialGradient(IW * 0.28, IH * 0.18, 0, IW * 0.3, IH * 0.2, 640)
  light.addColorStop(0, 'rgba(255,248,230,0.85)')
  light.addColorStop(1, 'rgba(255,240,215,0)')
  ctx.fillStyle = light
  ctx.fillRect(0, 0, IW, IH)

  const tableY = IH * 0.68
  const table = ctx.createLinearGradient(0, tableY, 0, IH)
  table.addColorStop(0, '#c79a6d')
  table.addColorStop(1, '#8d6742')
  ctx.fillStyle = table
  ctx.fillRect(0, tableY, IW, IH - tableY)
  ctx.fillStyle = 'rgba(255,235,200,0.25)'
  ctx.fillRect(0, tableY, IW, 4)

  // 阴影
  ctx.save()
  ctx.filter = 'blur(26px)'
  ctx.fillStyle = 'rgba(80,50,30,0.35)'
  ctx.beginPath()
  ctx.ellipse(600, tableY + 34, 300, 26, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 花瓶
  const vx = 520
  const vy = tableY - 30
  const vase = ctx.createLinearGradient(vx - 90, 0, vx + 90, 0)
  vase.addColorStop(0, '#8fa08c')
  vase.addColorStop(0.42, '#c3d0b8')
  vase.addColorStop(1, '#6d7f6c')
  ctx.fillStyle = vase
  ctx.beginPath()
  ctx.moveTo(vx - 46, vy)
  ctx.bezierCurveTo(vx - 96, vy - 60, vx - 72, vy - 190, vx - 34, vy - 210)
  ctx.lineTo(vx + 34, vy - 210)
  ctx.bezierCurveTo(vx + 72, vy - 190, vx + 96, vy - 60, vx + 46, vy)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.22)'
  ctx.beginPath()
  ctx.ellipse(vx - 34, vy - 120, 12, 66, 0.18, 0, Math.PI * 2)
  ctx.fill()

  // 枝叶
  ctx.strokeStyle = '#4b5a3c'
  ctx.lineWidth = 4
  const branches: [number, number, number, number][] = [
    [vx - 10, vy - 208, vx - 120, vy - 400],
    [vx + 6, vy - 208, vx + 120, vy - 430],
    [vx, vy - 208, vx + 20, vy - 470],
    [vx - 40, vy - 300, vx - 170, vy - 350],
  ]
  branches.forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.quadraticCurveTo((x1 + x2) / 2 + 20, (y1 + y2) / 2, x2, y2)
    ctx.stroke()
  })
  const r = rand(19)
  for (let i = 0; i < 26; i++) {
    const bx = vx - 160 + r() * 330
    const by = vy - 470 + r() * 240
    ctx.fillStyle = `rgba(${120 + r() * 40},${140 + r() * 40},${95 + r() * 30},0.85)`
    ctx.beginPath()
    ctx.ellipse(bx, by, 11 + r() * 9, 6 + r() * 4, r() * 3, 0, Math.PI * 2)
    ctx.fill()
  }

  // 水果
  const fx = 860
  const fy = tableY - 6
  ctx.fillStyle = '#c96a3f'
  ctx.beginPath()
  ctx.arc(fx, fy - 44, 46, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,220,180,0.4)'
  ctx.beginPath()
  ctx.arc(fx - 14, fy - 60, 16, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#d8b34a'
  ctx.beginPath()
  ctx.arc(fx + 78, fy - 28, 29, 0, Math.PI * 2)
  ctx.fill()

  // 布
  const cloth = ctx.createLinearGradient(660, tableY, 1060, IH)
  cloth.addColorStop(0, '#e6d8c4')
  cloth.addColorStop(1, '#b9a084')
  ctx.fillStyle = cloth
  ctx.beginPath()
  ctx.moveTo(660, tableY - 6)
  ctx.lineTo(1010, tableY - 10)
  ctx.lineTo(1080, IH)
  ctx.lineTo(620, IH)
  ctx.closePath()
  ctx.fill()

  grain(ctx, IW, IH, 0.03)
  vignette(ctx, IW, IH)
}

function paintPreset(id: PresetId, canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, IW, IH)
  if (id === 'sunset') paintSunset(ctx)
  else if (id === 'neon') paintNeon(ctx)
  else paintStill(ctx)
}

/* ------------------------------------------------------------------ */

type Instruction = { id: string; label: string }

const INSTRUCTIONS: Instruction[] = [
  { id: 'warm', label: '把选区变成黄昏' },
  { id: 'cool', label: '把选区变成冷调' },
  { id: 'blur', label: '让选区背景虚化' },
  { id: 'remove', label: '移除选中的物体' },
  { id: 'glow', label: '给选区加一层星光' },
]

export default function ImageStudio({ onExit }: { onExit: () => void }) {
  const [preset, setPreset] = useState<PresetId>('sunset')
  const [mode, setMode] = useState<'view' | 'brush'>('brush')
  const [brush, setBrush] = useState(64)
  const [erase, setErase] = useState(false)
  const [split, setSplit] = useState(50)
  const [coverage, setCoverage] = useState(0)
  const [baseUrl, setBaseUrl] = useState('')
  const [viewUrl, setViewUrl] = useState('')
  const [history, setHistory] = useState(0)
  const [busy, setBusy] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [exportUrl, setExportUrl] = useState<string | null>(null)
  const [hint, setHint] = useState('先用画笔涂抹要修改的区域，再从右侧选择处理方式。')

  const baseRef = useRef<HTMLCanvasElement | null>(null)
  const workRef = useRef<HTMLCanvasElement | null>(null)
  const maskRef = useRef<HTMLCanvasElement | null>(null)
  const previewRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const stackRef = useRef<HTMLCanvasElement[]>([])
  const painting = useRef(false)
  const lastPt = useRef<{ x: number; y: number } | null>(null)
  const splitDrag = useRef(false)

  /* 初始化画布 */
  useEffect(() => {
    const mk = () => {
      const c = document.createElement('canvas')
      c.width = IW
      c.height = IH
      return c
    }
    baseRef.current = mk()
    workRef.current = mk()
    maskRef.current = mk()
  }, [])

  const syncUrls = useCallback(() => {
    if (!baseRef.current || !workRef.current) return
    setBaseUrl(baseRef.current.toDataURL('image/jpeg', 0.9))
    setViewUrl(workRef.current.toDataURL('image/jpeg', 0.9))
  }, [])

  const resetMask = useCallback(() => {
    const m = maskRef.current
    const p = previewRef.current
    if (!m) return
    m.getContext('2d')?.clearRect(0, 0, IW, IH)
    p?.getContext('2d')?.clearRect(0, 0, IW, IH)
    setCoverage(0)
  }, [])

  /* 载入预设 */
  useEffect(() => {
    if (!baseRef.current || !workRef.current) return
    paintPreset(preset, baseRef.current)
    const wc = workRef.current.getContext('2d')
    if (!wc) return
    wc.clearRect(0, 0, IW, IH)
    wc.drawImage(baseRef.current, 0, 0)
    resetMask()
    stackRef.current = []
    setHistory(0)
    setDirty(false)
    setExportUrl(null)
    syncUrls()
    setHint('先用画笔涂抹要修改的区域，再从右侧选择处理方式。')
  }, [preset, resetMask, syncUrls])

  const pushHistory = () => {
    const work = workRef.current
    if (!work) return
    const snap = document.createElement('canvas')
    snap.width = IW
    snap.height = IH
    snap.getContext('2d')?.drawImage(work, 0, 0)
    stackRef.current.push(snap)
    if (stackRef.current.length > 10) stackRef.current.shift()
    setHistory(stackRef.current.length)
  }

  const undo = () => {
    const prev = stackRef.current.pop()
    const work = workRef.current
    if (!prev || !work) return
    const ctx = work.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, IW, IH)
    ctx.drawImage(prev, 0, 0)
    setHistory(stackRef.current.length)
    setDirty(true)
    syncUrls()
  }

  /* 画笔 */
  const paintAt = (x: number, y: number) => {
    const m = maskRef.current
    if (!m) return
    const ctx = m.getContext('2d')
    if (!ctx) return
    ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over'
    ctx.fillStyle = '#fff'
    const last = lastPt.current
    if (last) {
      ctx.lineWidth = brush
      ctx.lineCap = 'round'
      ctx.strokeStyle = '#fff'
      ctx.beginPath()
      ctx.moveTo(last.x, last.y)
      ctx.lineTo(x, y)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.arc(x, y, brush / 2, 0, Math.PI * 2)
    ctx.fill()
    lastPt.current = { x, y }
    renderPreview()
  }

  const renderPreview = () => {
    const m = maskRef.current
    const p = previewRef.current
    if (!m || !p) return
    const ctx = p.getContext('2d')
    if (!ctx) return
    ctx.globalCompositeOperation = 'source-over'
    ctx.clearRect(0, 0, IW, IH)
    ctx.drawImage(m, 0, 0)
    ctx.globalCompositeOperation = 'source-in'
    ctx.fillStyle = 'rgba(255,70,110,0.55)'
    ctx.fillRect(0, 0, IW, IH)
    ctx.globalCompositeOperation = 'source-over'
  }

  const toImage = (e: React.PointerEvent) => {
    const el = wrapRef.current
    if (!el) return null
    const rect = el.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * IW,
      y: ((e.clientY - rect.top) / rect.height) * IH,
    }
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (mode === 'brush') {
      const pt = toImage(e)
      if (!pt) return
      painting.current = true
      lastPt.current = null
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      paintAt(pt.x, pt.y)
    } else {
      splitDrag.current = true
    }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (mode === 'brush' && painting.current) {
      const pt = toImage(e)
      if (pt) paintAt(pt.x, pt.y)
    } else if (splitDrag.current) {
      const el = wrapRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      setSplit(Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)))
    }
  }
  const onPointerUp = () => {
    if (painting.current) {
      painting.current = false
      lastPt.current = null
      updateCoverage()
    }
    splitDrag.current = false
  }

  const updateCoverage = () => {
    const m = maskRef.current
    if (!m) return
    const s = document.createElement('canvas')
    s.width = 160
    s.height = 107
    const sctx = s.getContext('2d')
    if (!sctx) return
    sctx.drawImage(m, 0, 0, 160, 107)
    const d = sctx.getImageData(0, 0, 160, 107).data
    let count = 0
    for (let i = 3; i < d.length; i += 4) if (d[i] > 120) count++
    setCoverage(count / (160 * 107))
  }

  /* 应用局部编辑 */
  const applyLayer = (draw: (ctx: CanvasRenderingContext2D) => void, label: string) => {
    const work = workRef.current
    const mask = maskRef.current
    if (!work || !mask) return
    if (coverage <= 0.0005) {
      setHint('还没有选区：先用画笔涂抹要修改的区域。')
      return
    }
    setBusy(true)
    const layer = document.createElement('canvas')
    layer.width = IW
    layer.height = IH
    const lctx = layer.getContext('2d')
    const wctx = work.getContext('2d')
    if (!lctx || !wctx) return
    draw(lctx)
    lctx.globalCompositeOperation = 'destination-in'
    lctx.drawImage(mask, 0, 0)

    pushHistory()
    wctx.drawImage(layer, 0, 0)
    syncUrls()
    setDirty(true)
    setExportUrl(null)
    setHint(label)
    setBusy(false)
  }

  const opWarm = () =>
    applyLayer((ctx) => {
      ctx.filter = 'sepia(0.55) saturate(1.45) brightness(1.08)'
      ctx.drawImage(workRef.current!, 0, 0)
      ctx.filter = 'none'
      ctx.globalCompositeOperation = 'overlay'
      ctx.fillStyle = 'rgba(255,150,60,0.35)'
      ctx.fillRect(0, 0, IW, IH)
    }, '已把选区的色调推向黄昏：降低冷色、提高暖色与饱和。')

  const opCool = () =>
    applyLayer((ctx) => {
      ctx.filter = 'hue-rotate(190deg) saturate(1.25) brightness(1.02)'
      ctx.drawImage(workRef.current!, 0, 0)
      ctx.filter = 'none'
      ctx.globalCompositeOperation = 'soft-light'
      ctx.fillStyle = 'rgba(90,170,255,0.4)'
      ctx.fillRect(0, 0, IW, IH)
    }, '已把选区推向冷调：色相旋转 + 蓝色柔光叠加。')

  const opBlur = () =>
    applyLayer((ctx) => {
      ctx.filter = 'blur(14px)'
      ctx.drawImage(workRef.current!, 0, 0)
      ctx.filter = 'none'
    }, '选区已虚化：使用 14px 高斯模糊，边缘保留原图采样。')

  const opRemove = () =>
    applyLayer((ctx) => {
      ctx.filter = 'blur(28px) saturate(1.05)'
      ctx.drawImage(workRef.current!, 0, 0)
      ctx.filter = 'none'
      ctx.globalCompositeOperation = 'source-over'
      const g = ctx.createLinearGradient(0, 0, 0, IH)
      g.addColorStop(0, 'rgba(255,255,255,0.06)')
      g.addColorStop(1, 'rgba(0,0,0,0.08)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, IW, IH)
    }, '已用周边像素重绘选区：取邻近颜色做大幅度模糊填充，模拟移除物体。')

  const opGlow = () =>
    applyLayer((ctx) => {
      ctx.drawImage(workRef.current!, 0, 0)
      const r = rand(Date.now() % 9999)
      for (let i = 0; i < 120; i++) {
        const x = r() * IW
        const y = r() * IH
        const size = 2 + r() * 6
        const rg = ctx.createRadialGradient(x, y, 0, x, y, size * 4)
        rg.addColorStop(0, 'rgba(255,246,220,1)')
        rg.addColorStop(0.4, 'rgba(255,214,150,0.65)')
        rg.addColorStop(1, 'rgba(255,200,120,0)')
        ctx.fillStyle = rg
        ctx.beginPath()
        ctx.arc(x, y, size * 4, 0, Math.PI * 2)
        ctx.fill()
      }
    }, '已在选区叠加 120 个星光粒子（径向渐变 + 加性亮度）。')

  const runInstruction = (id: string) => {
    if (id === 'warm') opWarm()
    else if (id === 'cool') opCool()
    else if (id === 'blur') opBlur()
    else if (id === 'remove') opRemove()
    else opGlow()
  }

  const autoEnhance = () => {
    const work = workRef.current
    const wctx = work?.getContext('2d')
    if (!work || !wctx) return
    pushHistory()
    const tmp = document.createElement('canvas')
    tmp.width = IW
    tmp.height = IH
    const tctx = tmp.getContext('2d')
    if (!tctx) return
    tctx.filter = 'brightness(1.06) contrast(1.12) saturate(1.18)'
    tctx.drawImage(work, 0, 0)
    wctx.clearRect(0, 0, IW, IH)
    wctx.drawImage(tmp, 0, 0)
    syncUrls()
    setDirty(true)
    setHint('已对整张图做自动增强：亮度 +6%、对比 +12%、饱和 +18%。')
  }

  const restore = () => {
    const base = baseRef.current
    const work = workRef.current
    if (!base || !work) return
    pushHistory()
    const wctx = work.getContext('2d')
    if (!wctx) return
    wctx.clearRect(0, 0, IW, IH)
    wctx.drawImage(base, 0, 0)
    syncUrls()
    setDirty(false)
    setHint('已恢复到原始图片，历史记录仍可撤销。')
  }

  const exportImage = () => {
    const work = workRef.current
    if (!work) return
    setBusy(true)
    work.toBlob((blob) => {
      if (!blob) return
      setExportUrl(URL.createObjectURL(blob))
      setBusy(false)
      setHint('已导出 PNG，可在下方下载。')
    }, 'image/png')
  }

  const onUpload = (file: File | undefined) => {
    if (!file) return
    const img = new Image()
    img.onload = () => {
      const base = baseRef.current
      const work = workRef.current
      if (!base || !work) return
      const bctx = base.getContext('2d')
      const wctx = work.getContext('2d')
      if (!bctx || !wctx) return
      // cover 裁切
      const scale = Math.max(IW / img.width, IH / img.height)
      const w = img.width * scale
      const h = img.height * scale
      bctx.clearRect(0, 0, IW, IH)
      bctx.drawImage(img, (IW - w) / 2, (IH - h) / 2, w, h)
      wctx.clearRect(0, 0, IW, IH)
      wctx.drawImage(base, 0, 0)
      resetMask()
      stackRef.current = []
      setHistory(0)
      setDirty(false)
      setExportUrl(null)
      syncUrls()
      setHint(`已载入 ${file.name}（${img.width}×${img.height}），可以开始涂抹选区。`)
    }
    img.src = URL.createObjectURL(file)
  }

  return (
    <StudioShell
      badge="Nano Banana 3"
      accent="#ff8a5c"
      title="选择并修改图片的任意部分"
      subtitle="画笔涂抹出任意选区，然后只对这块区域做换色、虚化、内容填充或加星光；用前后对比滑杆检查结果，最终导出 PNG。所有处理都在 Canvas 里完成。"
      onExit={onExit}
      aside={
        <span className="flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-white/60">
          <Brush className="h-3.5 w-3.5" />
          选区 {(coverage * 100).toFixed(1)}%
        </span>
      }
    >
      {/* 工具条 */}
      <div className="flex flex-wrap items-center gap-2 rounded-[18px] border border-white/10 bg-white/[0.04] p-2.5">
        <button
          onClick={() => setMode('brush')}
          className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12px] ${
            mode === 'brush' ? 'bg-white text-[#111]' : 'bg-white/10 text-white/65 hover:bg-white/15'
          }`}
        >
          <Brush className="h-3.5 w-3.5" />
          涂抹选区
        </button>
        <button
          onClick={() => setMode('view')}
          className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12px] ${
            mode === 'view' ? 'bg-white text-[#111]' : 'bg-white/10 text-white/65 hover:bg-white/15'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          对比
        </button>
        <button
          onClick={() => setErase((v) => !v)}
          className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12px] ${
            erase ? 'bg-[#ff5c7a]/20 text-[#ff9db0]' : 'bg-white/10 text-white/60 hover:bg-white/15'
          }`}
        >
          <Eraser className="h-3.5 w-3.5" />
          橡皮
        </button>
        <label className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11px] text-white/50">
          笔刷
          <input
            type="range"
            min={12}
            max={200}
            value={brush}
            onChange={(e) => setBrush(Number(e.target.value))}
            className="h-1 w-24 accent-white"
          />
          <span className="w-8 font-mono text-[10px] text-white/70">{brush}</span>
        </label>
        <button
          onClick={resetMask}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[12px] text-white/60 hover:bg-white/15"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          清空选区
        </button>
        <div className="ml-auto flex items-center gap-1.5">
          <button
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-[12px] text-white/70 hover:bg-white/10"
          >
            <Upload className="h-3.5 w-3.5" />
            上传图片
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => onUpload(e.target.files?.[0])}
          />
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        {/* 画布 */}
        <div>
          <div
            ref={wrapRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
            className={`relative aspect-[3/2] w-full touch-none select-none overflow-hidden rounded-[18px] border border-white/10 bg-black ${
              mode === 'brush' ? 'cursor-crosshair' : 'cursor-ew-resize'
            }`}
          >
            {baseUrl && <img src={baseUrl} alt="原图" draggable={false} className="absolute inset-0 h-full w-full object-cover" />}
            {viewUrl && (
              <img
                src={viewUrl}
                alt="编辑结果"
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover"
                style={{ clipPath: `inset(0 0 0 ${split}%)` }}
              />
            )}
            <canvas
              ref={previewRef}
              width={IW}
              height={IH}
              className="pointer-events-none absolute inset-0 h-full w-full"
              style={{ opacity: mode === 'brush' ? 1 : 0.35 }}
            />

            {/* 对比手柄 */}
            <div
              className="pointer-events-none absolute inset-y-0 z-10 w-[2px] bg-white/90 shadow-[0_0_12px_rgba(0,0,0,0.6)]"
              style={{ left: `${split}%` }}
            >
              <span className="absolute left-1/2 top-1/2 grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[10px] font-medium text-[#111]">
                ↔
              </span>
            </div>

            <div className="pointer-events-none absolute left-3 top-3 flex gap-1.5">
              <span className="rounded-full bg-black/50 px-2 py-1 text-[10px] text-white/70 backdrop-blur">原图</span>
              <span className="rounded-full bg-black/50 px-2 py-1 text-[10px] text-white/70 backdrop-blur">编辑后</span>
            </div>

            {busy && (
              <div className="absolute inset-0 grid place-items-center bg-black/40">
                <span className="flex items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 text-[11.5px] text-white/80">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  处理中…
                </span>
              </div>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <p className="text-[11px] text-white/45">{hint}</p>
            <div className="ml-auto flex items-center gap-1.5">
              <button
                onClick={undo}
                disabled={!history}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[11.5px] text-white/65 disabled:opacity-35"
              >
                <Undo2 className="h-3.5 w-3.5" />
                撤销 {history ? `(${history})` : ''}
              </button>
              <button
                onClick={restore}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[11.5px] text-white/65"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                还原原图
              </button>
              <button
                onClick={exportImage}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 text-[11.5px] font-medium text-[#111]"
              >
                <Download className="h-3.5 w-3.5" />
                导出 PNG
              </button>
            </div>
          </div>

          {exportUrl && (
            <div className="mt-2 flex items-center gap-3 rounded-[14px] border border-white/10 bg-white/[0.04] p-2.5">
              <img src={exportUrl} alt="导出预览" className="h-14 w-20 rounded-[6px] object-cover" />
              <p className="text-[11px] text-white/55">已生成 1200×800 PNG。</p>
              <a
                href={exportUrl}
                download="nano-banana-edit.png"
                className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 text-[11.5px] font-medium text-[#111]"
              >
                <Download className="h-3.5 w-3.5" />
                下载
              </a>
            </div>
          )}
        </div>

        {/* 右侧面板 */}
        <div className="space-y-3">
          <div className="rounded-[18px] border border-white/10 bg-white/[0.03] p-4">
            <p className="flex items-center gap-1.5 text-[12px] font-medium text-white/80">
              <Wand2 className="h-3.5 w-3.5" />
              一句话修改选区
            </p>
            <div className="mt-2.5 space-y-1.5">
              {INSTRUCTIONS.map((ins) => (
                <button
                  key={ins.id}
                  onClick={() => runInstruction(ins.id)}
                  className="flex w-full items-center justify-between rounded-[10px] bg-white/[0.05] px-3 py-2 text-left text-[11.5px] text-white/70 transition-colors hover:bg-white/[0.1] hover:text-white"
                >
                  {ins.label}
                  <span className="text-[10px] text-white/25">→</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-white/30">
              每条指令都只作用于涂抹出的选区，未选中的像素保持不变。
            </p>
          </div>

          <div className="rounded-[18px] border border-white/10 bg-white/[0.03] p-4">
            <p className="text-[12px] font-medium text-white/80">整图</p>
            <div className="mt-2 flex gap-2">
              <button
                onClick={autoEnhance}
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-white/10 text-[11.5px] text-white/70 hover:bg-white/15"
              >
                <Sparkles className="h-3.5 w-3.5" />
                自动增强
              </button>
              <button
                onClick={restore}
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-white/10 text-[11.5px] text-white/70 hover:bg-white/15"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                复原
              </button>
            </div>
          </div>

          <div className="rounded-[18px] border border-white/10 bg-white/[0.03] p-4">
            <p className="flex items-center gap-1.5 text-[12px] font-medium text-white/80">
              <ImagePlus className="h-3.5 w-3.5" />
              内置样图
            </p>
            <div className="mt-2 flex gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPreset(p.id)}
                  className={`flex-1 rounded-full px-2 py-1.5 text-[11px] ${
                    preset === p.id ? 'bg-white text-[#111]' : 'bg-white/10 text-white/60 hover:bg-white/15'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-white/30">
              样图由 Canvas 程序化绘制（渐变、山体、窗户、静物），不加载任何外部图片；也可以上传自己的照片。
            </p>
          </div>

          <div className="rounded-[18px] border border-white/10 bg-white/[0.03] p-4">
            <p className="text-[12px] font-medium text-white/80">选区状态</p>
            <div className="mt-2 flex items-center gap-2">
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                <span
                  className="block h-full rounded-full bg-[#ff8a5c]"
                  style={{ width: `${Math.min(100, coverage * 100)}%` }}
                />
              </span>
              <span className="font-mono text-[10.5px] text-white/50">{(coverage * 100).toFixed(1)}%</span>
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-white/30">
              {dirty ? '已有编辑，可继续叠加或撤销。' : '还没有编辑，先在左侧涂抹一块区域。'}
            </p>
          </div>
        </div>
      </div>
    </StudioShell>
  )
}
