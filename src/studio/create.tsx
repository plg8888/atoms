import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Download, Film, Image as ImageIcon, Layers, Loader2, Pause, Play, Scissors, Sparkles, Upload, X } from 'lucide-react'
import { DEFAULT_SETTINGS, type AppSettings } from '../types'
import { settingsRepo } from '../lib/db'
import {
  buildStoryboard,
  drawFilmFrame,
  generateImageAsset,
  localArtUrl,
  randomSeed,
  type MediaSettings,
  type Scene,
} from './media'

type Tab = 'image' | 'video' | 'editor'

type EditorClip = {
  id: string
  name: string
  src: string
  img: HTMLImageElement | null
  seconds: number
  caption: string
}

const TABS: Array<{ id: Tab; label: string; icon: typeof ImageIcon }> = [
  { id: 'image', label: '文生图', icon: ImageIcon },
  { id: 'video', label: '短视频', icon: Film },
  { id: 'editor', label: '剪辑台', icon: Scissors },
]

const STYLES = ['自动', '电影感', '插画', '3D 渲染', '极简']
const SIZES = [
  { label: '1:1', w: 1024, h: 1024 },
  { label: '3:4', w: 896, h: 1152 },
  { label: '16:9', w: 1280, h: 720 },
]

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片加载失败'))
    img.src = src
  })
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}

function saveDataUrl(src: string, name: string) {
  const a = document.createElement('a')
  a.href = src
  a.download = name
  a.click()
}

function mediaSettingsOf(settings: AppSettings): MediaSettings {
  return {
    baseUrl: settings.llm.baseUrl,
    apiKey: settings.llm.apiKey,
    imageModel: settings.imageModel ?? '',
  }
}

/* ------------------------------------------------------------------ */
/* 播放器 / 导出                                                        */
/* ------------------------------------------------------------------ */

function FilmStage({
  clips,
  name,
  disabled,
}: {
  clips: EditorClip[]
  name: string
  disabled?: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [exporting, setExporting] = useState(false)
  const [progress, setProgress] = useState(0)
  const rafRef = useRef<number>(0)
  const startRef = useRef(0)
  const baseRef = useRef(0)
  const clipsRef = useRef(clips)
  clipsRef.current = clips

  const total = useMemo(() => Math.max(0.1, clips.reduce((a, c) => a + c.seconds, 0)), [clips])

  const draw = useCallback((t: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    drawFilmFrame(
      ctx,
      canvas.width,
      canvas.height,
      clipsRef.current.map((c) => ({ img: c.img, seconds: c.seconds, caption: c.caption })),
      t,
    )
  }, [])

  useEffect(() => {
    draw(0)
    setTime(0)
  }, [clips, draw])

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    setPlaying(false)
  }, [])

  useEffect(() => stop, [stop])

  const play = () => {
    if (!clips.length || playing || exporting) return
    setPlaying(true)
    baseRef.current = time >= total - 0.05 ? 0 : time
    startRef.current = performance.now()
    const tick = () => {
      const t = baseRef.current + (performance.now() - startRef.current) / 1000
      if (t >= total) {
        draw(total - 0.01)
        setTime(total)
        setPlaying(false)
        return
      }
      draw(t)
      setTime(t)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }

  const exportVideo = async () => {
    if (!clips.length || exporting) return
    stop()
    const canvas = canvasRef.current
    if (!canvas) return
    const stream = canvas.captureStream(30)
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm'
    let rec: MediaRecorder
    try {
      rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5_000_000 })
    } catch {
      rec = new MediaRecorder(stream)
    }
    const chunks: Blob[] = []
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      download(new Blob(chunks, { type: 'video/webm' }), `${name}.webm`)
      setExporting(false)
      setProgress(0)
    }
    setExporting(true)
    setProgress(0)
    rec.start(200)
    const start = performance.now()
    const tick = () => {
      const t = (performance.now() - start) / 1000
      draw(Math.min(t, total - 0.01))
      setProgress(Math.min(1, t / total))
      if (t < total) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        setTimeout(() => rec.stop(), 180)
      }
    }
    rafRef.current = requestAnimationFrame(tick)
  }

  return (
    <div>
      <div className="overflow-hidden rounded-[18px] border border-white/10 bg-black shadow-[0_30px_80px_-40px_rgba(0,0,0,.9)]">
        <canvas ref={canvasRef} width={960} height={540} className="block w-full" />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          onClick={playing ? stop : play}
          disabled={disabled || exporting || !clips.length}
          className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[12px] font-medium text-[#0a0b10] transition hover:bg-white/90 disabled:opacity-40"
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {playing ? '暂停' : '播放预览'}
        </button>
        <button
          onClick={exportVideo}
          disabled={disabled || exporting || !clips.length}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-[12px] text-white/80 transition hover:bg-white/10 disabled:opacity-40"
        >
          {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
          {exporting ? `导出中 ${Math.round(progress * 100)}%` : '导出 WebM'}
        </button>
        <span className="text-[11.5px] text-white/50">
          {time.toFixed(1)}s / {total.toFixed(1)}s · 960×540 · 无音轨
        </span>
      </div>
      {exporting && (
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-white/70 transition-[width]" style={{ width: `${progress * 100}%` }} />
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 主页面                                                              */
/* ------------------------------------------------------------------ */

export default function CreateStudio({
  onExit,
  embedded = false,
}: {
  onExit?: () => void
  embedded?: boolean
}) {
  const [tab, setTab] = useState<Tab>('image')
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)

  useEffect(() => {
    settingsRepo.get().then((saved) => {
      if (saved) setSettings({ ...DEFAULT_SETTINGS, ...saved, llm: { ...DEFAULT_SETTINGS.llm, ...saved.llm } })
    })
  }, [])

  const media = mediaSettingsOf(settings)
  const apiReady = Boolean(media.imageModel && media.baseUrl && (media.apiKey || /localhost|127\.0\.0\.1/.test(media.baseUrl)))

  /* -------------------------- 图片 -------------------------- */
  const [imgPrompt, setImgPrompt] = useState('雪山日出，云海翻涌，电影感，冷暖对比')
  const [imgStyle, setImgStyle] = useState('自动')
  const [imgSize, setImgSize] = useState(0)
  const [imgSrc, setImgSrc] = useState('')
  const [imgInfo, setImgInfo] = useState('')
  const [imgBusy, setImgBusy] = useState(false)
  const [imgError, setImgError] = useState('')
  const [onlineImages, setOnlineImages] = useState(true)

  const genImage = async () => {
    if (!imgPrompt.trim() || imgBusy) return
    setImgBusy(true)
    setImgError('')
    setImgInfo('')
    const size = SIZES[imgSize]
    const prompt = imgStyle === '自动' ? imgPrompt : `${imgPrompt}，${imgStyle}风格`
    try {
      const asset = await generateImageAsset(prompt, media, size.w, size.h, {
        seed: randomSeed(),
        online: onlineImages,
        direct: onlineImages,
      })
      setImgSrc(asset.src)
      setImgInfo(
        asset.source === 'model'
          ? `已调用图片模型 · ${asset.engine ?? media.imageModel}`
          : asset.source === 'free'
            ? `免费在线模型 · ${asset.engine ?? 'Pollinations'} · 每次构图都不同`
            : asset.source === 'photo'
              ? `在线实景素材 · ${asset.engine ?? 'Wikimedia Commons'}`
              : '本地程序化生成 · 每次配色与构图都不同',
      )
      if (asset.note) setImgError(asset.note)
    } catch (e) {
      const local = localArtUrl(prompt, size.w, size.h, randomSeed())
      setImgSrc(local)
      setImgInfo('本地程序化生成')
      setImgError(e instanceof Error ? e.message : '图片接口调用失败，已使用本地生成')
    } finally {
      setImgBusy(false)
    }
  }

  /* -------------------------- 短视频 -------------------------- */
  const [videoPrompt, setVideoPrompt] = useState('大悦城圣诞夜，城市灯光与飘雪，温暖治愈的节日短片')
  const [scenes, setScenes] = useState<Scene[]>(() => buildStoryboard('大悦城圣诞夜，城市灯光与飘雪，温暖治愈的节日短片'))
  const [videoClips, setVideoClips] = useState<EditorClip[]>([])
  const [videoBusy, setVideoBusy] = useState('')
  const [videoError, setVideoError] = useState('')
  const [useApiFrames, setUseApiFrames] = useState(true)

  const rebuildStoryboard = () => {
    setScenes(buildStoryboard(videoPrompt, randomSeed()))
    setVideoClips([])
    setVideoError('')
  }

  const makeVideo = async () => {
    if (videoBusy) return
    setVideoError('')
    const list = scenes.length ? scenes : buildStoryboard(videoPrompt, randomSeed())
    setVideoBusy('正在生成分镜画面…')
    const out: EditorClip[] = []
    try {
      for (let i = 0; i < list.length; i++) {
        const scene = list[i]
        let src = ''
        if (useApiFrames) {
          try {
            const asset = await generateImageAsset(
              `${scene.prompt}，电影感构图，画面中不要出现文字`,
              media,
              960,
              540,
              { seed: randomSeed(), online: false, photo: true },
            )
            src = asset.src
            if (asset.note) setVideoError(asset.note)
          } catch (e) {
            setVideoError(e instanceof Error ? e.message : '分镜图接口失败，已回退本地画面')
          }
        }
        if (!src) src = localArtUrl(scene.prompt, 960, 540, randomSeed())
        setVideoBusy(`正在生成分镜画面 ${i + 1}/${list.length}`)
        const img = await loadImage(src)
        out.push({
          id: scene.id,
          name: `镜头 ${i + 1} · ${scene.title}`,
          src,
          img,
          seconds: scene.seconds,
          caption: scene.caption,
        })
      }
      setVideoClips(out)
      setVideoBusy('')
    } catch (e) {
      setVideoBusy('')
      setVideoError(e instanceof Error ? e.message : '生成失败')
    }
  }

  const updateScene = (id: string, caption: string) => {
    setScenes((prev) => prev.map((s) => (s.id === id ? { ...s, caption } : s)))
    setVideoClips((prev) => prev.map((c) => (c.id === id ? { ...c, caption } : c)))
  }

  /* -------------------------- 剪辑 -------------------------- */
  const [editorClips, setEditorClips] = useState<EditorClip[]>([])
  const fileRef = useRef<HTMLInputElement>(null)

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return
    const added: EditorClip[] = []
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue
      const src = URL.createObjectURL(file)
      const img = await loadImage(src)
      added.push({
        id: `c${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        src,
        img,
        seconds: 3,
        caption: '',
      })
    }
    setEditorClips((prev) => [...prev, ...added])
  }

  const addSampleClips = async () => {
    const prompts = ['雪山日出，云海翻涌', '深夜城市，霓虹与雨', '海边日落，长曝光', '森林晨雾，光束']
    const added: EditorClip[] = []
    for (let i = 0; i < prompts.length; i++) {
      const src = localArtUrl(prompts[i], 960, 540, i)
      const img = await loadImage(src)
      added.push({
        id: `demo-${i}`,
        name: `示例镜头 ${i + 1}`,
        src,
        img,
        seconds: 3,
        caption: ['开场：一束光', '城市开始醒过来', '把时间放慢一点', '收尾：留白'][i],
      })
    }
    setEditorClips(added)
  }

  const moveClip = (index: number, dir: -1 | 1) => {
    setEditorClips((prev) => {
      const next = [...prev]
      const target = index + dir
      if (target < 0 || target >= next.length) return prev
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const patchClip = (id: string, patch: Partial<EditorClip>) => {
    setEditorClips((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)))
  }

  return (
    <div
      className={
        embedded
          ? 'h-full overflow-y-auto bg-[#08090d] text-[#e9ebf3]'
          : 'min-h-screen bg-[#08090d] text-[#e9ebf3]'
      }
    >
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#08090d]/90 backdrop-blur">
        <div
          className={
            embedded
              ? 'flex items-center gap-2 px-3 py-2.5'
              : 'mx-auto flex max-w-[1180px] items-center gap-3 px-5 py-3'
          }
        >
          {!embedded && (
            <>
              <button
                onClick={onExit}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/70 transition hover:bg-white/10 hover:text-white"
                aria-label="返回"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="mr-2">
                <div className="text-[13.5px] font-semibold">创作台</div>
                <div className="text-[10.5px] text-white/50">文生图 · 分镜成片 · 剪辑导出</div>
              </div>
            </>
          )}
          <div className="flex gap-1 rounded-full border border-white/10 bg-white/5 p-1">
            {TABS.map((t) => {
              const Icon = t.icon
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={
                    'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] transition ' +
                    (tab === t.id ? 'bg-white text-[#0a0b10]' : 'text-white/50 hover:text-white')
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              )
            })}
          </div>
          <div className="ml-auto hidden items-center gap-2 text-[11px] text-white/40 sm:flex">
            <span className={'h-1.5 w-1.5 rounded-full ' + (apiReady ? 'bg-emerald-400' : 'bg-amber-400')} />
            {apiReady ? `图片模型：${media.imageModel}` : onlineImages ? '在线素材 · Pollinations / Wikimedia' : '本地程序化生成'}
          </div>
        </div>
      </header>

      <main className={embedded ? 'px-3 py-4 pb-10' : 'mx-auto max-w-[1180px] px-5 py-6'}>
        {tab === 'image' && (
          <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
            <section className="rounded-[18px] border border-white/10 bg-white/[0.03] p-4">
              <h2 className="mb-1 text-[14px] font-semibold">文生图</h2>
              <p className="mb-4 text-[11.5px] leading-relaxed text-white/50">
                配置图片模型后调用真实接口；未配置时文生图使用免费的 Pollinations 在线模型，视频分镜使用在线实景素材，网络不可用时回退本地程序化画面。
              </p>
              <label className="mb-1.5 block text-[11px] text-white/50">画面描述</label>
              <textarea
                value={imgPrompt}
                onChange={(e) => setImgPrompt(e.target.value)}
                rows={5}
                className="w-full resize-none rounded-xl border border-white/10 bg-black/35 px-3 py-2.5 text-[12.5px] leading-relaxed outline-none transition focus:border-white/25"
                placeholder="例如：雪山日出，云海翻涌，电影感，冷暖对比"
              />
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1.5 block text-[11px] text-white/50">风格</label>
                  <select
                    value={imgStyle}
                    onChange={(e) => setImgStyle(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-black/35 px-2.5 py-2 text-[12px] outline-none"
                  >
                    {STYLES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] text-white/50">比例</label>
                  <select
                    value={imgSize}
                    onChange={(e) => setImgSize(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/10 bg-black/35 px-2.5 py-2 text-[12px] outline-none"
                  >
                    {SIZES.map((s, i) => (
                      <option key={s.label} value={i}>
                        {s.label} · {s.w}×{s.h}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <label className="mt-3 flex items-center gap-2 text-[11.5px] text-white/55">
                <input
                  type="checkbox"
                  checked={onlineImages}
                  onChange={(e) => setOnlineImages(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#e7c873]"
                />
                优先使用免费在线模型（Pollinations，无需 Key）
              </label>
              <button
                onClick={genImage}
                disabled={imgBusy}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f6d78a] to-[#c9a45c] px-4 py-2.5 text-[12.5px] font-semibold text-[#201605] transition hover:brightness-105 disabled:opacity-50"
              >
                {imgBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {imgBusy ? '生成中…' : '生成图片'}
              </button>
              {imgInfo && <p className="mt-2 text-[11px] text-white/50">{imgInfo}</p>}
              {imgError && <p className="mt-1 text-[11px] leading-relaxed text-amber-300/80">{imgError}</p>}
              <div className="mt-4 border-t border-white/10 pt-3 text-[10.5px] leading-relaxed text-white/30">
                每次生成都会换随机 seed，同一个描述也能得到不同构图。也可以配置自有图片模型（设置 → 模型 → 图片模型），Base URL 与 Key 复用当前模型配置。
              </div>
            </section>

            <section className="rounded-[18px] border border-white/10 bg-white/[0.02] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-[14px] font-semibold">结果</h2>
                {imgSrc && (
                  <button
                    onClick={() => {
                      if (imgSrc.startsWith('data:')) {
                        saveDataUrl(imgSrc, `atoms-image-${Date.now()}.png`)
                      } else {
                        window.open(imgSrc, '_blank')
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11.5px] text-white/75 hover:bg-white/10"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {imgSrc.startsWith('data:') ? '下载 PNG' : '打开原图'}
                  </button>
                )}
              </div>
              <div className="flex min-h-[360px] items-center justify-center overflow-hidden rounded-[14px] border border-white/10 bg-black/40">
                {imgSrc ? (
                  <img
                    src={imgSrc}
                    alt="生成结果"
                    className="max-h-[62vh] w-auto max-w-full object-contain"
                    onError={() => {
                      if (!imgSrc.startsWith('data:')) {
                        setImgSrc(localArtUrl(imgPrompt, SIZES[imgSize].w, SIZES[imgSize].h))
                        setImgInfo('在线图片加载失败，已回退本地程序化生成')
                      }
                    }}
                  />
                ) : (
                  <div className="px-6 py-16 text-center text-[12px] leading-relaxed text-white/30">
                    输入画面描述，点击「生成图片」
                    <br />
                    默认使用免费在线模型，失败时自动本地生成
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {tab === 'video' && (
          <div className="grid gap-5 lg:grid-cols-[400px_1fr]">
            <section className="rounded-[18px] border border-white/10 bg-white/[0.03] p-4">
              <h2 className="mb-1 text-[14px] font-semibold">短视频</h2>
              <p className="mb-3 text-[11.5px] leading-relaxed text-white/50">
                先出 6 个镜头脚本，再逐镜头生成画面并合成字幕。默认用在线实景素材（Wikimedia）出分镜图，失败自动回退本地。
              </p>
              <textarea
                value={videoPrompt}
                onChange={(e) => setVideoPrompt(e.target.value)}
                rows={3}
                className="w-full resize-none rounded-xl border border-white/10 bg-black/35 px-3 py-2.5 text-[12.5px] leading-relaxed outline-none transition focus:border-white/25"
                placeholder="例如：大悦城圣诞夜，城市灯光与飘雪"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  onClick={rebuildStoryboard}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11.5px] text-white/75 hover:bg-white/10"
                >
                  <Layers className="h-3.5 w-3.5" />
                  生成分镜脚本
                </button>
                <button
                  onClick={makeVideo}
                  disabled={Boolean(videoBusy)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[11.5px] font-medium text-[#0a0b10] hover:bg-white/90 disabled:opacity-50"
                >
                  {videoBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Film className="h-3.5 w-3.5" />}
                  {videoBusy || '生成成片画面'}
                </button>
              </div>
              <label className="mt-3 flex items-center gap-2 text-[11.5px] text-white/50">
                <input
                  type="checkbox"
                  checked={useApiFrames}
                  onChange={(e) => setUseApiFrames(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#e7c873]"
                />
                用在线实景素材生成分镜图（免费，失败自动回退本地）
              </label>
              {videoError && <p className="mt-2 text-[11px] leading-relaxed text-amber-300/80">{videoError}</p>}

              <div className="mt-4 max-h-[44vh] space-y-2 overflow-auto pr-1">
                {scenes.map((s, i) => (
                  <div key={s.id} className="rounded-xl border border-white/10 bg-black/25 p-2.5">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="font-medium text-white/80">
                        {i + 1}. {s.title}
                      </span>
                      <span className="text-white/40">{s.seconds}s</span>
                    </div>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-white/40">{s.prompt}</p>
                    <input
                      value={s.caption}
                      onChange={(e) => updateScene(s.id, e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-white/10 bg-black/35 px-2 py-1.5 text-[11px] text-white/80 outline-none focus:border-white/20"
                      placeholder="字幕文案"
                    />
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-[18px] border border-white/10 bg-white/[0.02] p-4">
              <h2 className="mb-3 text-[14px] font-semibold">成片预览</h2>
              {videoClips.length ? (
                <FilmStage clips={videoClips} name="atoms-short-video" />
              ) : (
                <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-[14px] border border-dashed border-white/10 bg-black/30 text-center text-[12px] text-white/30">
                  <Film className="h-8 w-8 text-white/20" />
                  先点「生成成片画面」
                  <span className="text-[10.5px] text-white/20">会按分镜逐张生成画面，再合成字幕与运镜</span>
                </div>
              )}
              <p className="mt-3 text-[10.5px] leading-relaxed text-white/30">
                导出为 WebM（浏览器原生录制，无需后端）；音乐与配音需要额外音轨，当前版本先保证画面与字幕可交付。
              </p>
            </section>
          </div>
        )}

        {tab === 'editor' && (
          <div className="grid gap-5 lg:grid-cols-[380px_1fr]">
            <section className="rounded-[18px] border border-white/10 bg-white/[0.03] p-4">
              <h2 className="mb-1 text-[14px] font-semibold">剪辑台</h2>
              <p className="mb-3 text-[11.5px] leading-relaxed text-white/50">
                上传图片素材，调整顺序、时长和字幕，直接导出成片。
              </p>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  void addFiles(e.target.files)
                  e.target.value = ''
                }}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11.5px] text-white/75 hover:bg-white/10"
                >
                  <Upload className="h-3.5 w-3.5" />
                  上传图片
                </button>
                <button
                  onClick={() => void addSampleClips()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11.5px] text-white/75 hover:bg-white/10"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  载入示例
                </button>
                {editorClips.length > 0 && (
                  <button
                    onClick={() => setEditorClips([])}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[11.5px] text-white/50 hover:text-white/70"
                  >
                    <X className="h-3.5 w-3.5" />
                    清空
                  </button>
                )}
              </div>

              <div className="mt-4 max-h-[52vh] space-y-2 overflow-auto pr-1">
                {editorClips.length === 0 && (
                  <div className="rounded-xl border border-dashed border-white/10 px-3 py-8 text-center text-[11.5px] leading-relaxed text-white/30">
                    还没有素材
                    <br />
                    上传图片或点「载入示例」
                  </div>
                )}
                {editorClips.map((c, i) => (
                  <div key={c.id} className="rounded-xl border border-white/10 bg-black/25 p-2">
                    <div className="flex items-center gap-2">
                      <img src={c.src} alt="" className="h-11 w-16 rounded-md object-cover" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[11.5px] text-white/80">{c.name}</div>
                        <div className="mt-1 flex items-center gap-1.5 text-[10.5px] text-white/50">
                          <input
                            type="number"
                            min={1}
                            max={15}
                            step={0.5}
                            value={c.seconds}
                            onChange={(e) =>
                              patchClip(c.id, { seconds: Math.max(1, Math.min(15, Number(e.target.value) || 1)) })
                            }
                            className="w-14 rounded-md border border-white/10 bg-black/40 px-1.5 py-0.5 text-white/75 outline-none"
                          />
                          秒
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <button
                          onClick={() => moveClip(i, -1)}
                          className="rounded border border-white/10 px-1.5 text-[10px] text-white/50 hover:text-white"
                          aria-label="上移"
                        >
                          ↑
                        </button>
                        <button
                          onClick={() => moveClip(i, 1)}
                          className="rounded border border-white/10 px-1.5 text-[10px] text-white/50 hover:text-white"
                          aria-label="下移"
                        >
                          ↓
                        </button>
                      </div>
                      <button
                        onClick={() => setEditorClips((prev) => prev.filter((x) => x.id !== c.id))}
                        className="rounded p-1 text-white/30 hover:text-red-300"
                        aria-label="删除"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <input
                      value={c.caption}
                      onChange={(e) => patchClip(c.id, { caption: e.target.value })}
                      placeholder="字幕（可留空）"
                      className="mt-2 w-full rounded-lg border border-white/10 bg-black/35 px-2 py-1.5 text-[11px] text-white/80 outline-none focus:border-white/20"
                    />
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-[18px] border border-white/10 bg-white/[0.02] p-4">
              <h2 className="mb-3 text-[14px] font-semibold">时间线预览</h2>
              {editorClips.length ? (
                <FilmStage clips={editorClips} name="atoms-edited-video" />
              ) : (
                <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-[14px] border border-dashed border-white/10 bg-black/30 text-center text-[12px] text-white/30">
                  <Scissors className="h-8 w-8 text-white/20" />
                  左侧添加素材后，这里会实时预览
                </div>
              )}
            </section>
          </div>
        )}

        <p className="mt-8 text-center text-[10.5px] leading-relaxed text-white/25">
          文生图与分镜图可接入图片模型；短视频与剪辑都在浏览器内完成合成与导出，不上传素材。
        </p>
      </main>
    </div>
  )
}
