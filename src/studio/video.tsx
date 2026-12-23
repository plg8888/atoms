import { Clapperboard, Download, Loader2, Pause, Play, RotateCcw, Volume2, VolumeX, Wand2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { renderSoundtrack } from './audio'
import StudioShell from './shell'
import {
  drawFrame,
  drawScene,
  mulberry32,
  SHOTS,
  shotIndexAt,
  THEMES,
  VIDEO_DURATION,
  VIDEO_H,
  VIDEO_W,
  type ThemeId,
} from './scene'

const DEFAULT_PROMPT =
  '雪山上的星河，日出翻过山脊，湖泊倒影，森林晨雾，城市黄昏，最后一束烟花落在河面。'

const THEME_KEYS: ThemeId[] = ['snow', 'desert', 'neon', 'ocean']

function hashStr(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

function themeOf(text: string): ThemeId {
  if (/(沙漠|荒原|敦煌|日落|暖)/.test(text)) return 'desert'
  if (/(赛博|霓虹|都市|城市|夜店)/.test(text)) return 'neon'
  if (/(海|湖|水|蓝|深海)/.test(text)) return 'ocean'
  return 'snow'
}

const fmt = (t: number) => `00:${String(Math.floor(t)).padStart(2, '0')}.${String(Math.floor((t % 1) * 10))}`

export default function VideoStudio({ onExit }: { onExit: () => void }) {
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT)
  const [theme, setTheme] = useState<ThemeId>('snow')
  const [seed, setSeed] = useState(() => hashStr(DEFAULT_PROMPT))
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [audioReady, setAudioReady] = useState(false)
  const [thumbs, setThumbs] = useState<string[]>([])
  const [exporting, setExporting] = useState(false)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [notice, setNotice] = useState('')

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const offA = useRef<CanvasRenderingContext2D | null>(null)
  const offB = useRef<CanvasRenderingContext2D | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const gainRef = useRef<GainNode | null>(null)
  const bufferRef = useRef<AudioBuffer | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const destRef = useRef<MediaStreamAudioDestinationNode | null>(null)
  const startedAtRef = useRef(0)
  const timeRef = useRef(0)
  const recRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  /* 离屏画布（交叉溶解用） */
  useEffect(() => {
    const a = document.createElement('canvas')
    const b = document.createElement('canvas')
    a.width = b.width = VIDEO_W
    a.height = b.height = VIDEO_H
    offA.current = a.getContext('2d')
    offB.current = b.getContext('2d')
  }, [])

  const drawAt = useCallback(
    (t: number) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      drawFrame(ctx, VIDEO_W, VIDEO_H, t, seed, theme, offA.current ?? undefined, offB.current ?? undefined)
    },
    [seed, theme],
  )

  /* 首帧 & 重新生成时绘制 + 缩略图 */
  useEffect(() => {
    drawAt(timeRef.current)
    const c = document.createElement('canvas')
    c.width = 208
    c.height = 117
    const cctx = c.getContext('2d')
    if (!cctx) return
    setThumbs(
      SHOTS.map((s) => {
        const mid = (s.from + s.to) / 2
        drawScene(cctx, 208, 117, s, (mid - s.from) / (s.to - s.from), mid, seed, theme)
        return c.toDataURL('image/jpeg', 0.72)
      }),
    )
  }, [drawAt, seed, theme])

  /* 合成 45 秒音轨 */
  useEffect(() => {
    let cancelled = false
    setAudioReady(false)
    bufferRef.current = null
    renderSoundtrack(seed, THEMES[theme].audio)
      .then((buf) => {
        if (!cancelled) {
          bufferRef.current = buf
          setAudioReady(true)
        }
      })
      .catch(() => {
        if (!cancelled) setNotice('音轨合成失败，浏览器可能不支持 WebAudio 离线渲染。')
      })
    return () => {
      cancelled = true
    }
  }, [seed, theme])

  const stopSource = useCallback(() => {
    try {
      sourceRef.current?.stop()
    } catch {
      /* 已停止 */
    }
    sourceRef.current = null
  }, [])

  const ensureCtx = useCallback(async () => {
    if (!audioCtxRef.current) {
      const Ctor: typeof AudioContext =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ctx = new Ctor()
      const gain = ctx.createGain()
      gain.gain.value = 0.85
      gain.connect(ctx.destination)
      audioCtxRef.current = ctx
      gainRef.current = gain
    }
    await audioCtxRef.current.resume()
    return audioCtxRef.current
  }, [])

  const play = useCallback(
    async (from: number) => {
      const ctx = await ensureCtx()
      if (!bufferRef.current) {
        bufferRef.current = await renderSoundtrack(seed, THEMES[theme].audio)
        setAudioReady(true)
      }
      stopSource()
      const src = ctx.createBufferSource()
      src.buffer = bufferRef.current
      src.connect(gainRef.current!)
      const offset = Math.max(0, Math.min(from, VIDEO_DURATION - 0.08))
      src.start(0, offset)
      sourceRef.current = src
      startedAtRef.current = ctx.currentTime - offset
      timeRef.current = offset
      setPlaying(true)
    },
    [ensureCtx, seed, stopSource, theme],
  )

  const stopRecorder = useCallback(() => {
    const rec = recRef.current
    if (rec && rec.state !== 'inactive') rec.stop()
    recRef.current = null
  }, [])

  const pause = useCallback(() => {
    stopSource()
    setPlaying(false)
  }, [stopSource])

  /* 播放循环 */
  useEffect(() => {
    if (!playing) return
    let raf = 0
    let lastUi = 0
    const tick = () => {
      const ctx = audioCtxRef.current
      const t = ctx ? ctx.currentTime - startedAtRef.current : timeRef.current + 1 / 30
      const ct = Math.max(0, Math.min(VIDEO_DURATION, t))
      timeRef.current = ct
      drawAt(ct)
      if (ct >= VIDEO_DURATION - 0.001) {
        stopSource()
        setPlaying(false)
        setTime(VIDEO_DURATION)
        stopRecorder()
        return
      }
      const now = performance.now()
      if (now - lastUi > 90) {
        setTime(ct)
        lastUi = now
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, drawAt, stopSource, stopRecorder])

  const seek = useCallback(
    (t: number) => {
      const ct = Math.max(0, Math.min(VIDEO_DURATION - 0.05, t))
      timeRef.current = ct
      setTime(ct)
      drawAt(ct)
      if (playing) void play(ct)
    },
    [drawAt, play, playing],
  )

  const regenerate = () => {
    if (exporting) return
    pause()
    const nextTheme = themeOf(prompt)
    let nextSeed = hashStr(prompt + Date.now().toString().slice(-4))
    if (nextSeed === seed) nextSeed = seed + 1
    setSeed(nextSeed)
    setTheme(nextTheme)
    timeRef.current = 0
    setTime(0)
    setVideoUrl(null)
    setNotice(`已按提示词重新生成 6 个镜头 · ${THEMES[nextTheme].label}调色`)
    window.setTimeout(() => setNotice(''), 2600)
  }

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    if (gainRef.current) gainRef.current.gain.value = next ? 0 : 0.85
  }

  const canRecord =
    typeof MediaRecorder !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function'

  const exportVideo = async () => {
    if (exporting || !canRecord) {
      if (!canRecord) setNotice('当前浏览器不支持 MediaRecorder，请改用 Chrome / Edge 导出。')
      return
    }
    setNotice('')
    setVideoUrl(null)
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = await ensureCtx()
    const dest = ctx.createMediaStreamDestination()
    gainRef.current?.connect(dest)
    destRef.current = dest
    const stream = canvas.captureStream(30)
    const mixed = new MediaStream([...stream.getVideoTracks(), ...dest.stream.getAudioTracks()])
    const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((m) =>
      MediaRecorder.isTypeSupported(m),
    )
    const rec = new MediaRecorder(mixed, mime ? { mimeType: mime, videoBitsPerSecond: 4_500_000 } : undefined)
    chunksRef.current = []
    rec.ondataavailable = (e) => {
      if (e.data.size) chunksRef.current.push(e.data)
    }
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' })
      setVideoUrl(URL.createObjectURL(blob))
      setExporting(false)
      if (gainRef.current && destRef.current) {
        try {
          gainRef.current.disconnect(destRef.current)
        } catch {
          /* ignore */
        }
      }
    }
    recRef.current = rec
    rec.start(300)
    setExporting(true)
    await play(0)
  }

  const cancelExport = () => {
    stopRecorder()
    pause()
  }

  /* 测试用：暴露种子 */
  void mulberry32

  const idx = shotIndexAt(Math.min(time, VIDEO_DURATION - 0.01))
  const shot = SHOTS[idx]
  const local = time - shot.from
  const captionOpacity = Math.max(
    0,
    Math.min(1, (local - 0.8) / 0.6, (shot.to - time) / 1.1),
  )
  const progress = (time / VIDEO_DURATION) * 100

  return (
    <StudioShell
      badge="HappyWan"
      accent={THEMES[theme].accent}
      title="45 秒多镜头有声视频，只需一个提示词"
      subtitle="画面由 Canvas 逐帧程序化渲染（6 个镜头 · 交叉溶解 · 推镜 · 颗粒 · 暗角），音轨由 WebAudio 离线合成（和弦铺底 + 琶音 + 转场音效）。点播放即可看到完整 45 秒成片，并可导出带声音的 WebM。"
      onExit={onExit}
      aside={
        <span className="flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-white/60">
          <Clapperboard className="h-3.5 w-3.5" />
          {audioReady ? '45s 音轨已就绪' : '合成音轨中…'}
        </span>
      }
    >
      {/* 提示词 */}
      <div className="rounded-[20px] border border-white/10 bg-white/[0.04] p-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={2}
            className="min-h-[58px] flex-1 resize-none rounded-[14px] bg-transparent px-2 py-1 text-[13px] leading-relaxed text-white outline-none placeholder:text-white/30"
            placeholder="描述你想要的镜头：雪夜、日出、湖泊、城市黄昏…"
          />
          <button
            onClick={regenerate}
            disabled={exporting}
            className="inline-flex h-10 flex-none items-center justify-center gap-1.5 rounded-full bg-white px-4 text-[12.5px] font-medium text-[#111] transition-transform hover:scale-[1.02] disabled:opacity-40"
          >
            <Wand2 className="h-3.5 w-3.5" />
            生成视频
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2">
          <span className="text-[10.5px] text-white/35">调色</span>
          {THEME_KEYS.map((k) => (
            <button
              key={k}
              onClick={() => {
                pause()
                setTheme(k)
                timeRef.current = 0
                setTime(0)
              }}
              className={`rounded-full px-2.5 py-1 text-[11px] transition-colors ${
                theme === k ? 'bg-white text-[#111]' : 'bg-white/10 text-white/60 hover:bg-white/15'
              }`}
            >
              {THEMES[k].label}
            </button>
          ))}
          <span className="ml-auto font-mono text-[10.5px] text-white/30">seed {seed}</span>
        </div>
      </div>

      {notice && (
        <div className="mt-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-[11.5px] text-white/60">
          {notice}
        </div>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.62fr_1fr]">
        {/* 播放器 */}
        <div>
          <div className="relative overflow-hidden rounded-[18px] border border-white/10 bg-black shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)]">
            <canvas ref={canvasRef} width={VIDEO_W} height={VIDEO_H} className="block w-full" />

            {/* 画面叠字 */}
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute left-4 top-4 flex items-center gap-2">
                <span className="rounded-full bg-black/45 px-2 py-1 font-mono text-[10px] tracking-widest text-white/70 backdrop-blur">
                  SHOT {String(idx + 1).padStart(2, '0')} / 06
                </span>
                <span className="text-[11.5px] font-medium text-white/85 drop-shadow">{shot.title}</span>
              </div>
              <div className="absolute right-4 top-4 text-right">
                <p className="font-mono text-[10px] tracking-[0.28em] text-white/45">HAPPYWAN</p>
                <p className="font-mono text-[11px] text-white/70">{fmt(time)}</p>
              </div>
              <div
                className="absolute inset-x-6 bottom-8 text-center"
                style={{ opacity: captionOpacity }}
              >
                <p className="mx-auto max-w-[560px] text-[12px] leading-relaxed text-white/85 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
                  {shot.caption}
                </p>
              </div>
              {exporting && (
                <div className="absolute left-4 bottom-4 flex items-center gap-2 rounded-full bg-[#ff3b30]/90 px-2.5 py-1 text-[10.5px] font-medium text-white">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                  REC {progress.toFixed(0)}%
                </div>
              )}
              {!playing && !exporting && (
                <button
                  onClick={() => void play(time >= VIDEO_DURATION - 0.2 ? 0 : time)}
                  className="pointer-events-auto absolute inset-0 grid place-items-center"
                  aria-label="播放"
                >
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-white/90 text-[#111] shadow-xl transition-transform hover:scale-105">
                    <Play className="ml-0.5 h-5 w-5 fill-current" />
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* 控制条 */}
          <div className="mt-2 flex items-center gap-2 rounded-[14px] border border-white/10 bg-white/[0.04] px-2.5 py-2">
            <button
              onClick={() => (playing ? pause() : void play(time >= VIDEO_DURATION - 0.2 ? 0 : time))}
              className="grid h-8 w-8 place-items-center rounded-full bg-white text-[#111]"
              aria-label={playing ? '暂停' : '播放'}
            >
              {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
            </button>
            <button
              onClick={() => {
                pause()
                timeRef.current = 0
                setTime(0)
                drawAt(0)
              }}
              className="btn-icon text-white/60 hover:bg-white/10 hover:text-white"
              aria-label="重播"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              onClick={toggleMute}
              className="btn-icon text-white/60 hover:bg-white/10 hover:text-white"
              aria-label="声音"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <span className="font-mono text-[11px] text-white/60">
              {fmt(time)} <span className="text-white/25">/ 00:45.0</span>
            </span>
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden text-[10.5px] text-white/30 sm:inline">
                {audioReady ? 'AAC' : '…'} · 48kHz · 立体声
              </span>
              {exporting ? (
                <button
                  onClick={cancelExport}
                  className="inline-flex h-8 items-center rounded-full border border-white/20 px-3 text-[11.5px] text-white/70"
                >
                  停止录制
                </button>
              ) : (
                <button
                  onClick={() => void exportVideo()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 text-[11.5px] font-medium text-[#111]"
                >
                  <Download className="h-3.5 w-3.5" />
                  导出 WebM
                </button>
              )}
            </div>
          </div>

          {/* 时间轴 */}
          <div className="mt-3">
            <div className="relative flex h-9 w-full gap-[2px] overflow-hidden rounded-[8px] bg-white/[0.04]">
              {SHOTS.map((s, i) => (
                <button
                  key={s.title}
                  onClick={() => seek(s.from + 0.05)}
                  style={{ flex: s.to - s.from }}
                  className={`group relative overflow-hidden text-left transition-colors ${
                    i === idx ? 'bg-white/[0.12]' : 'hover:bg-white/[0.08]'
                  }`}
                  title={`${s.title} · ${(s.to - s.from).toFixed(1)}s`}
                >
                  <span className="absolute inset-x-2 top-1/2 -translate-y-1/2 truncate text-[9.5px] text-white/45">
                    {String(i + 1).padStart(2, '0')} {s.title}
                  </span>
                </button>
              ))}
              <div
                className="pointer-events-none absolute inset-y-0 left-0 bg-white/10"
                style={{ width: `${progress}%` }}
              />
              <div
                className="pointer-events-none absolute inset-y-0 w-[2px] bg-white"
                style={{ left: `${progress}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between font-mono text-[9.5px] text-white/30">
              <span>0.0s</span>
              <span>7.5</span>
              <span>14.5</span>
              <span>22.0</span>
              <span>29.0</span>
              <span>36.5</span>
              <span>45.0s</span>
            </div>
          </div>
        </div>

        {/* 镜头脚本 */}
        <div className="rounded-[18px] border border-white/10 bg-white/[0.03] p-3">
          <div className="flex items-center justify-between px-1">
            <p className="text-[12px] font-medium text-white/80">镜头脚本</p>
            <span className="text-[10.5px] text-white/30">6 镜头 · 45.0s</span>
          </div>
          <div className="mt-2 space-y-1">
            {SHOTS.map((s, i) => (
              <button
                key={s.title}
                onClick={() => seek(s.from + 0.05)}
                className={`flex w-full items-start gap-2.5 rounded-[10px] p-1.5 text-left transition-colors ${
                  i === idx ? 'bg-white/[0.09]' : 'hover:bg-white/[0.05]'
                }`}
              >
                <span className="relative h-[40px] w-[70px] flex-none overflow-hidden rounded-[6px] bg-white/5">
                  {thumbs[i] && <img src={thumbs[i]} alt="" className="h-full w-full object-cover" />}
                  <span className="absolute bottom-0.5 right-0.5 rounded bg-black/60 px-1 font-mono text-[8px] text-white/70">
                    {(s.to - s.from).toFixed(1)}s
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="font-mono text-[9px] text-white/25">{String(i + 1).padStart(2, '0')}</span>
                    <span className={`truncate text-[11.5px] ${i === idx ? 'text-white' : 'text-white/70'}`}>
                      {s.title}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[10px] leading-snug text-white/35">{s.caption}</span>
                </span>
              </button>
            ))}
          </div>

          <div className="mt-3 border-t border-white/10 pt-2.5">
            <p className="text-[10.5px] leading-relaxed text-white/35">
              音轨：Am–F–C–G–Dm–A 和弦铺底，三角波琶音 + 正弦低音，镜头切换处有带通噪声转场，末镜头叠加烟花爆破与长音收尾。
            </p>
          </div>
        </div>
      </div>

      {/* 导出结果 */}
      <div className="mt-4 rounded-[18px] border border-white/10 bg-white/[0.03] p-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[12px] font-medium text-white/80">导出</p>
          <p className="text-[10.5px] text-white/35">
            使用 canvas.captureStream + MediaRecorder 实时录制 45 秒画面与音轨，录制期间请保持本页在前台。
          </p>
        </div>
        {exporting && (
          <div className="mt-2 flex items-center gap-2 text-[11.5px] text-white/60">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            正在录制 {time.toFixed(1)}s / 45.0s
            <span className="ml-1 h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
              <span className="block h-full bg-white/70" style={{ width: `${progress}%` }} />
            </span>
          </div>
        )}
        {videoUrl && (
          <div className="mt-3 grid gap-3 sm:grid-cols-[1.4fr_1fr]">
            <video src={videoUrl} controls className="w-full rounded-[12px] bg-black" />
            <div className="flex flex-col justify-center gap-2">
              <p className="text-[11.5px] text-white/60">成片已生成，可直接下载或继续播放检查。</p>
              <a
                href={videoUrl}
                download={`happywan-${seed}.webm`}
                className="inline-flex h-9 w-fit items-center gap-1.5 rounded-full bg-white px-4 text-[12px] font-medium text-[#111]"
              >
                <Download className="h-3.5 w-3.5" />
                下载 WebM
              </a>
            </div>
          </div>
        )}
        {!videoUrl && !exporting && (
          <p className="mt-2 text-[10.5px] text-white/30">
            提示：导出为浏览器原生 WebM（VP9 + Opus），无需上传到服务端。
          </p>
        )}
      </div>
    </StudioShell>
  )
}
