import { mulberry32, SHOTS, VIDEO_DURATION } from './scene'

/* ------------------------------------------------------------------ */
/* 45 秒配乐：用 WebAudio 离线合成，不依赖任何素材或密钥                */
/* ------------------------------------------------------------------ */

export async function renderSoundtrack(seed: number, semitoneShift = 0): Promise<AudioBuffer> {
  const sr = 44100
  const length = Math.ceil(sr * VIDEO_DURATION)
  const Ctor: typeof OfflineAudioContext =
    window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext
  const ctx = new Ctor(2, length, sr)
  const rand = mulberry32(seed * 31 + 7)

  const master = ctx.createGain()
  master.gain.value = 0.68
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -16
  comp.knee.value = 18
  comp.ratio.value = 3
  comp.attack.value = 0.01
  comp.release.value = 0.25
  master.connect(comp)
  comp.connect(ctx.destination)

  // 反馈延迟当简易混响
  const delay = ctx.createDelay(1)
  delay.delayTime.value = 0.34
  const fb = ctx.createGain()
  fb.gain.value = 0.3
  const damp = ctx.createBiquadFilter()
  damp.type = 'lowpass'
  damp.frequency.value = 2200
  const wet = ctx.createGain()
  wet.gain.value = 0.3
  delay.connect(damp)
  damp.connect(fb)
  fb.connect(delay)
  delay.connect(wet)
  wet.connect(master)

  const m = Math.pow(2, semitoneShift / 12)
  const chords = [
    [220.0, 261.63, 329.63],
    [174.61, 220.0, 261.63],
    [130.81, 196.0, 261.63],
    [196.0, 246.94, 293.66],
    [146.83, 174.61, 220.0],
    [220.0, 277.18, 329.63],
  ].map((c) => c.map((f) => f * m))

  const envelope = (start: number, dur: number, peak: number, attack: number, holdFrom: number) => {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, start)
    g.gain.exponentialRampToValueAtTime(peak, start + attack)
    g.gain.setValueAtTime(peak, Math.max(start + attack + 0.01, holdFrom))
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
    return g
  }

  SHOTS.forEach((shot, i) => {
    const chord = chords[i % chords.length]
    const dur = shot.to - shot.from
    const start = shot.from

    // 铺底
    chord.forEach((f, k) => {
      const osc = ctx.createOscillator()
      osc.type = k === 0 ? 'sine' : 'triangle'
      osc.frequency.value = f
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.setValueAtTime(680, start)
      lp.frequency.linearRampToValueAtTime(1700, start + dur * 0.6)
      const g = envelope(start, dur, k === 0 ? 0.085 : 0.055, 1.5, start + dur - 1.5)
      osc.connect(lp)
      lp.connect(g)
      g.connect(master)
      g.connect(delay)
      osc.start(start)
      osc.stop(start + dur + 0.1)
    })

    // 琶音
    const pattern = [0, 2, 1, 2, 0, 1, 2, 1]
    let n = 0
    for (let tt = start + 0.22; tt < shot.to - 0.25; tt += 0.42) {
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.value = chord[pattern[n % pattern.length]] * 2 * (rand() > 0.88 ? 1.5 : 1)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, tt)
      g.gain.exponentialRampToValueAtTime(0.042, tt + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.34)
      osc.connect(g)
      g.connect(master)
      g.connect(delay)
      osc.start(tt)
      osc.stop(tt + 0.38)
      n++
    }

    // 低音
    for (let tt = start; tt < shot.to - 0.2; tt += 2) {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = chord[0] / 2
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, tt)
      g.gain.exponentialRampToValueAtTime(0.11, tt + 0.1)
      g.gain.exponentialRampToValueAtTime(0.0001, tt + 1.75)
      osc.connect(g)
      g.connect(master)
      osc.start(tt)
      osc.stop(tt + 1.8)
    }
  })

  // 噪声素材
  const noiseBuf = ctx.createBuffer(1, sr * 2, sr)
  const nd = noiseBuf.getChannelData(0)
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1

  const noiseHit = (at: number, dur: number, f0: number, f1: number, peak: number, q = 1.2) => {
    const src = ctx.createBufferSource()
    src.buffer = noiseBuf
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = q
    bp.frequency.setValueAtTime(f0, at)
    bp.frequency.exponentialRampToValueAtTime(Math.max(60, f1), at + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(peak, at + dur * 0.35)
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
    src.connect(bp)
    bp.connect(g)
    g.connect(master)
    g.connect(delay)
    src.start(at)
    src.stop(at + dur + 0.05)
  }

  SHOTS.slice(1).forEach((s) => noiseHit(s.from - 0.32, 0.95, 260, 2600, 0.085, 0.9))
  ;[37.5, 39.3, 41.1, 42.7].forEach((tt, i) => noiseHit(tt, 0.55, 900 + i * 240, 180, 0.19, 0.7))

  // 收尾长音
  ;[0, 1, 2].forEach((k) => {
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = [220, 277.18, 329.63][k] * m
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, 43.2)
    g.gain.exponentialRampToValueAtTime(0.06, 44.1)
    g.gain.exponentialRampToValueAtTime(0.0001, 45)
    osc.connect(g)
    g.connect(master)
    g.connect(delay)
    osc.start(43.2)
    osc.stop(45)
  })

  return ctx.startRendering()
}
