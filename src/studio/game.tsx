import * as THREE from 'three'
import { Gamepad2, Loader2, RotateCcw, Sparkles, Target, Timer, Wand2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import StudioShell from './shell'
import { mulberry32 } from './scene'

/* ------------------------------------------------------------------ */
/* GPT6.3 Astra：一句提示词生成可玩的 3D 游戏                            */
/* ------------------------------------------------------------------ */

type Palette = {
  key: string
  world: string
  skyTop: string
  skyBottom: string
  ground: string
  cliff: string
  water: string
  tree: string
  trunk: string
  accent: string
  fog: string
  light: string
}

const PALETTES: Record<string, Palette> = {
  frost: {
    key: 'frost',
    world: '霜语群岛',
    skyTop: '#08122b',
    skyBottom: '#7fa3cc',
    ground: '#dfeaf7',
    cliff: '#9fb4cd',
    water: '#173a5c',
    tree: '#26445c',
    trunk: '#4a6178',
    accent: '#7fe6ff',
    fog: '#a8c2dc',
    light: '#ffe9c8',
  },
  forest: {
    key: 'forest',
    world: '萤火幽林',
    skyTop: '#0b1d18',
    skyBottom: '#7fa77a',
    ground: '#4a7a4e',
    cliff: '#3a5f3f',
    water: '#1d3f3a',
    tree: '#1f4029',
    trunk: '#4b3a26',
    accent: '#b8ff8a',
    fog: '#7fa77f',
    light: '#fff2c4',
  },
  space: {
    key: 'space',
    world: '星屑回廊',
    skyTop: '#05030f',
    skyBottom: '#241543',
    ground: '#211a3d',
    cliff: '#161027',
    water: '#0b0820',
    tree: '#332a5c',
    trunk: '#241c40',
    accent: '#c08bff',
    fog: '#241543',
    light: '#b9a6ff',
  },
  desert: {
    key: 'desert',
    world: '赤沙遗迹',
    skyTop: '#341428',
    skyBottom: '#f0a86a',
    ground: '#d9a066',
    cliff: '#b9803f',
    water: '#5b3a2a',
    tree: '#7a5232',
    trunk: '#5a3b22',
    accent: '#ffd27a',
    fog: '#e3b183',
    light: '#ffd7a0',
  },
}

function paletteOf(prompt: string): Palette {
  if (/(雪|冰|霜|极光|冬)/.test(prompt)) return PALETTES.frost
  if (/(太空|星|宇宙|月|银河)/.test(prompt)) return PALETTES.space
  if (/(沙漠|沙|遗迹|荒)/.test(prompt)) return PALETTES.desert
  if (/(森林|林|草|谷|萤火)/.test(prompt)) return PALETTES.forest
  return PALETTES.frost
}

function hashStr(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

export type GameStats = {
  score: number
  total: number
  time: number
  status: 'playing' | 'won' | 'lost'
  player: { x: number; z: number }
  crystals: { x: number; z: number; collected: boolean }[]
  fps: number
}

const TOTAL = 8

function createGame(
  container: HTMLElement,
  opts: { seed: number; palette: Palette; onStats: (s: GameStats) => void },
) {
  const p = opts.palette
  const rnd = mulberry32(opts.seed)

  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.domElement.style.width = '100%'
  renderer.domElement.style.height = '100%'
  renderer.domElement.style.display = 'block'
  renderer.domElement.style.touchAction = 'none'
  renderer.domElement.style.cursor = 'grab'
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog(p.fog, 40, 105)

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400)
  camera.position.set(0, 9, 15)

  /* 渐变天空 */
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(180, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color(p.skyTop) },
        bottom: { value: new THREE.Color(p.skyBottom) },
      },
      vertexShader: `varying vec3 vWorld;
        void main(){ vWorld = (modelMatrix * vec4(position,1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 top; uniform vec3 bottom; varying vec3 vWorld;
        void main(){ float h = normalize(vWorld).y * 0.5 + 0.5;
        vec3 c = mix(bottom, top, pow(clamp(h,0.0,1.0), 0.75));
        gl_FragColor = vec4(c, 1.0); }`,
    }),
  )
  scene.add(sky)

  /* 星点 */
  const starCount = 420
  const starPos = new Float32Array(starCount * 3)
  for (let i = 0; i < starCount; i++) {
    const theta = rnd() * Math.PI * 2
    const y = 12 + rnd() * 110
    const r = Math.sqrt(Math.max(0, 160 * 160 - y * y))
    starPos[i * 3] = Math.cos(theta) * r
    starPos[i * 3 + 1] = y
    starPos[i * 3 + 2] = Math.sin(theta) * r
  }
  const starGeo = new THREE.BufferGeometry()
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.75, sizeAttenuation: true, transparent: true, opacity: 0.85, fog: false })))

  /* 光 */
  const hemi = new THREE.HemisphereLight(new THREE.Color(p.skyBottom), new THREE.Color(p.ground), 0.85)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight(new THREE.Color(p.light), 2.2)
  sun.position.set(22, 32, 14)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = 110
  sun.shadow.camera.left = -46
  sun.shadow.camera.right = 46
  sun.shadow.camera.top = 46
  sun.shadow.camera.bottom = -46
  sun.shadow.bias = -0.0008
  scene.add(sun)
  scene.add(sun.target)

  const sunBall = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 24, 18),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(p.light), fog: false }),
  )
  sunBall.position.set(22, 32, 14).multiplyScalar(3.2)
  scene.add(sunBall)

  /* 岛 */
  const island = new THREE.Mesh(
    new THREE.CircleGeometry(31, 76),
    new THREE.MeshStandardMaterial({ color: new THREE.Color(p.ground), roughness: 0.96, metalness: 0.02 }),
  )
  island.rotation.x = -Math.PI / 2
  island.receiveShadow = true
  scene.add(island)

  const cliff = new THREE.Mesh(
    new THREE.CylinderGeometry(31, 22, 8, 76, 1, false),
    new THREE.MeshStandardMaterial({ color: new THREE.Color(p.cliff), roughness: 1, metalness: 0 }),
  )
  cliff.position.y = -4.2
  cliff.receiveShadow = true
  scene.add(cliff)

  const sea = new THREE.Mesh(
    new THREE.RingGeometry(31.4, 220, 90, 1),
    new THREE.MeshStandardMaterial({ color: new THREE.Color(p.water), roughness: 0.25, metalness: 0.55 }),
  )
  sea.rotation.x = -Math.PI / 2
  sea.position.y = -3.4
  scene.add(sea)

  /* 装饰：树与岩石 */
  const decor = new THREE.Group()
  scene.add(decor)
  const treeTrunkMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(p.trunk), roughness: 0.9 })
  const treeLeafMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(p.tree), roughness: 0.85 })
  for (let i = 0; i < 42; i++) {
    const angle = rnd() * Math.PI * 2
    const radius = 9 + rnd() * 19
    const scale = 0.7 + rnd() * 1.1
    const tree = new THREE.Group()
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.5, 7), treeTrunkMat)
    trunk.position.y = 0.75
    trunk.castShadow = true
    tree.add(trunk)
    for (let k = 0; k < 3; k++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1 - k * 0.26, 1.5 - k * 0.22, 8), treeLeafMat)
      cone.position.y = 1.5 + k * 0.72
      cone.castShadow = true
      tree.add(cone)
    }
    tree.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius)
    tree.scale.setScalar(scale)
    tree.rotation.y = rnd() * Math.PI
    decor.add(tree)
  }
  const rockMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(p.cliff), roughness: 1 })
  for (let i = 0; i < 16; i++) {
    const angle = rnd() * Math.PI * 2
    const radius = 6 + rnd() * 22
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 + rnd() * 1.1, 0), rockMat)
    rock.position.set(Math.cos(angle) * radius, 0.3, Math.sin(angle) * radius)
    rock.rotation.set(rnd(), rnd(), rnd())
    rock.castShadow = true
    rock.receiveShadow = true
    decor.add(rock)
  }

  /* 出生点光环 */
  const spawnRing = new THREE.Mesh(
    new THREE.RingGeometry(1.7, 2.3, 48),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(p.accent), transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
  )
  spawnRing.rotation.x = -Math.PI / 2
  spawnRing.position.y = 0.02
  scene.add(spawnRing)

  /* 水晶 */
  type Crystal = {
    group: THREE.Group
    collected: boolean
    baseY: number
    phase: number
    light: THREE.PointLight
    mesh: THREE.Mesh
  }
  const crystals: Crystal[] = []
  for (let i = 0; i < TOTAL; i++) {
    const angle = (i / TOTAL) * Math.PI * 2 + rnd() * 0.5
    const radius = 7 + rnd() * 15
    const group = new THREE.Group()
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.62, 0),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(p.accent),
        emissive: new THREE.Color(p.accent),
        emissiveIntensity: 1.4,
        roughness: 0.18,
        metalness: 0.35,
      }),
    )
    mesh.castShadow = true
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.035, 8, 32),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(p.accent), transparent: true, opacity: 0.55 }),
    )
    halo.rotation.x = Math.PI / 2.3
    const light = new THREE.PointLight(new THREE.Color(p.accent), 2.4, 9, 2)
    group.add(mesh, halo, light)
    group.position.set(Math.cos(angle) * radius, 1.15, Math.sin(angle) * radius)
    scene.add(group)
    crystals.push({ group, collected: false, baseY: 1.15, phase: rnd() * 6.28, light, mesh })
  }

  /* 玩家 */
  const player = new THREE.Group()
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xf7f8fb,
    roughness: 0.35,
    metalness: 0.12,
    emissive: new THREE.Color(p.accent),
    emissiveIntensity: 0.2,
  })
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.78, 6, 14), bodyMat)
  body.position.y = 1.02
  body.castShadow = true
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 22, 16),
    new THREE.MeshStandardMaterial({ color: new THREE.Color(p.accent), roughness: 0.28, metalness: 0.2 }),
  )
  head.position.y = 1.76
  head.castShadow = true
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.1, 0.06),
    new THREE.MeshBasicMaterial({ color: 0x0b0b12 }),
  )
  visor.position.set(0, 1.78, -0.26)
  player.add(body, head, visor)
  scene.add(player)

  /* 收集特效 */
  type Fx = { mesh: THREE.Mesh; life: number }
  const fx: Fx[] = []
  const ringGeo = new THREE.RingGeometry(0.5, 0.7, 32)
  const spawnFx = (pos: THREE.Vector3) => {
    const mesh = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(p.accent), transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
    )
    mesh.position.copy(pos)
    mesh.rotation.x = -Math.PI / 2
    scene.add(mesh)
    fx.push({ mesh, life: 0 })
  }

  /* 输入 */
  const keys = new Set<string>()
  const onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase()
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault()
    keys.add(k)
  }
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase())
  window.addEventListener('keydown', onKeyDown, { passive: false })
  window.addEventListener('keyup', onKeyUp)

  let yaw = 0
  let pitch = 0.34
  let dist = 13
  let dragging = false
  let lastX = 0
  let lastY = 0
  const onPointerDown = (e: PointerEvent) => {
    dragging = true
    lastX = e.clientX
    lastY = e.clientY
    renderer.domElement.style.cursor = 'grabbing'
    renderer.domElement.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return
    yaw -= (e.clientX - lastX) * 0.005
    pitch = Math.max(0.08, Math.min(0.9, pitch + (e.clientY - lastY) * 0.003))
    lastX = e.clientX
    lastY = e.clientY
  }
  const onPointerUp = () => {
    dragging = false
    renderer.domElement.style.cursor = 'grab'
  }
  const onWheel = (e: WheelEvent) => {
    e.preventDefault()
    dist = Math.max(8, Math.min(22, dist + e.deltaY * 0.012))
  }
  renderer.domElement.addEventListener('pointerdown', onPointerDown)
  renderer.domElement.addEventListener('pointermove', onPointerMove)
  renderer.domElement.addEventListener('pointerup', onPointerUp)
  renderer.domElement.addEventListener('pointerleave', onPointerUp)
  renderer.domElement.addEventListener('wheel', onWheel, { passive: false })

  /* 尺寸 */
  const resize = () => {
    const w = container.clientWidth || 640
    const h = container.clientHeight || 420
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(container)

  /* 状态 */
  let score = 0
  let timeLeft = 60
  let status: 'playing' | 'won' | 'lost' = 'playing'
  let vy = 0
  let grounded = true
  let facing = 0
  const startAt = performance.now()
  let lastStats = 0
  let frames = 0
  let fpsAt = performance.now()
  let fps = 60

  const reset = () => {
    score = 0
    timeLeft = 60
    status = 'playing'
    player.position.set(0, 0, 0)
    vy = 0
    facing = 0
    yaw = 0
    pitch = 0.34
    dist = 13
    crystals.forEach((c, i) => {
      c.collected = false
      c.group.visible = true
      c.group.scale.setScalar(1)
      const angle = (i / TOTAL) * Math.PI * 2 + 0.3
      const radius = 7 + ((i * 37) % 15)
      c.group.position.set(Math.cos(angle) * radius, c.baseY, Math.sin(angle) * radius)
    })
    fx.forEach((f) => {
      scene.remove(f.mesh)
      ;(f.mesh.material as THREE.Material).dispose()
    })
    fx.length = 0
  }

  const clock = new THREE.Clock()
  let raf = 0
  let disposed = false

  const tmpForward = new THREE.Vector3()
  const tmpRight = new THREE.Vector3()
  const tmpMove = new THREE.Vector3()
  const camTarget = new THREE.Vector3()

  const frame = () => {
    if (disposed) return
    raf = requestAnimationFrame(frame)
    const dt = Math.min(clock.getDelta(), 0.05)
    const t = clock.elapsedTime

    /* 移动 */
    tmpForward.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize()
    tmpRight.crossVectors(tmpForward, new THREE.Vector3(0, 1, 0)).normalize()
    tmpMove.set(0, 0, 0)
    if (keys.has('w') || keys.has('arrowup')) tmpMove.add(tmpForward)
    if (keys.has('s') || keys.has('arrowdown')) tmpMove.sub(tmpForward)
    if (keys.has('d') || keys.has('arrowright')) tmpMove.add(tmpRight)
    if (keys.has('a') || keys.has('arrowleft')) tmpMove.sub(tmpRight)
    const moving = tmpMove.lengthSq() > 0
    if (moving && status === 'playing') {
      tmpMove.normalize()
      const speed = keys.has('shift') ? 11 : 7
      player.position.addScaledVector(tmpMove, speed * dt)
      facing = Math.atan2(tmpMove.x, tmpMove.z)
      const r = Math.hypot(player.position.x, player.position.z)
      if (r > 28.5) {
        player.position.x *= 28.5 / r
        player.position.z *= 28.5 / r
      }
      body.scale.y = 1 + Math.sin(t * 12) * 0.035
    } else {
      body.scale.y += (1 - body.scale.y) * 0.2
    }
    player.rotation.y += ((facing - player.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * 0.25

    /* 跳跃 */
    if ((keys.has(' ') || keys.has('spacebar')) && grounded && status === 'playing') {
      vy = 7
      grounded = false
    }
    vy -= 20 * dt
    player.position.y = Math.max(0, player.position.y + vy * dt)
    if (player.position.y <= 0) {
      player.position.y = 0
      vy = 0
      grounded = true
    }

    /* 水晶 */
    crystals.forEach((c) => {
      if (c.collected) return
      c.group.position.y = c.baseY + Math.sin(t * 2 + c.phase) * 0.22
      c.group.rotation.y += dt * 1.4
      c.mesh.rotation.x += dt * 0.8
      c.light.intensity = 2 + Math.sin(t * 3 + c.phase) * 0.6
      const d = Math.hypot(player.position.x - c.group.position.x, player.position.z - c.group.position.z)
      if (d < 1.5 && status === 'playing') {
        c.collected = true
        c.group.visible = false
        score++
        spawnFx(new THREE.Vector3(c.group.position.x, 0.06, c.group.position.z))
        if (score >= TOTAL) status = 'won'
      }
    })

    /* 计时 */
    if (status === 'playing') {
      timeLeft = Math.max(0, timeLeft - dt)
      if (timeLeft <= 0) status = 'lost'
    }

    /* 特效 */
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i]
      f.life += dt
      const s = 1 + f.life * 6
      f.mesh.scale.setScalar(s)
      ;(f.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.9 - f.life * 1.6)
      if (f.life > 0.6) {
        scene.remove(f.mesh)
        ;(f.mesh.material as THREE.Material).dispose()
        fx.splice(i, 1)
      }
    }
    spawnRing.material.opacity = 0.3 + Math.sin(t * 2) * 0.2

    /* 相机跟随 */
    camTarget.set(
      player.position.x + Math.sin(yaw) * Math.cos(pitch) * dist,
      player.position.y + Math.sin(pitch) * dist + 2.1,
      player.position.z + Math.cos(yaw) * Math.cos(pitch) * dist,
    )
    camera.position.lerp(camTarget, dragging ? 0.35 : 0.12)
    camera.lookAt(player.position.x, player.position.y + 1.35, player.position.z)
    sun.position.set(player.position.x + 22, 32, player.position.z + 14)
    sun.target.position.copy(player.position)
    sun.target.updateMatrixWorld()

    renderer.render(scene, camera)

    /* 上报 */
    frames++
    const now = performance.now()
    if (now - fpsAt > 600) {
      fps = Math.round((frames * 1000) / (now - fpsAt))
      frames = 0
      fpsAt = now
    }
    if (now - lastStats > 100) {
      opts.onStats({
        score,
        total: TOTAL,
        time: timeLeft,
        status,
        player: { x: player.position.x / 30, z: player.position.z / 30 },
        crystals: crystals.map((c) => ({
          x: c.group.position.x / 30,
          z: c.group.position.z / 30,
          collected: c.collected,
        })),
        fps,
      })
      lastStats = now
    }
    void startAt
  }
  raf = requestAnimationFrame(frame)

  const dispose = () => {
    disposed = true
    cancelAnimationFrame(raf)
    ro.disconnect()
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    renderer.domElement.removeEventListener('pointerdown', onPointerDown)
    renderer.domElement.removeEventListener('pointermove', onPointerMove)
    renderer.domElement.removeEventListener('pointerup', onPointerUp)
    renderer.domElement.removeEventListener('pointerleave', onPointerUp)
    renderer.domElement.removeEventListener('wheel', onWheel)
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (mesh.geometry) mesh.geometry.dispose()
      const mat = mesh.material as THREE.Material | THREE.Material[] | undefined
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose())
      else mat?.dispose()
    })
    renderer.dispose()
    if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement)
  }

  return { reset, dispose }
}

const DEFAULT_PROMPT = '在极光下的浮空群岛奔跑，收集所有发光的水晶，别掉进云海。'

const EXAMPLES = [
  '在极光下的浮空群岛，收集所有发光的水晶。',
  '一片会发光的森林，找出藏在树影里的全部宝石。',
  '失重的太空回廊，绕过漂浮的碎片收集星核。',
  '沙漠深处的遗迹，在日落前集齐八块太阳碎片。',
]

export default function GameStudio({ onExit }: { onExit: () => void }) {
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT)
  const [seed, setSeed] = useState(() => hashStr(DEFAULT_PROMPT))
  const [stats, setStats] = useState<GameStats>({
    score: 0,
    total: TOTAL,
    time: 60,
    status: 'playing',
    player: { x: 0, z: 0 },
    crystals: [],
    fps: 60,
  })
  const [loading, setLoading] = useState(true)
  const mountRef = useRef<HTMLDivElement>(null)
  const handleRef = useRef<{ reset: () => void; dispose: () => void } | null>(null)
  const palette = paletteOf(prompt)

  useEffect(() => {
    const el = mountRef.current
    if (!el) return
    setLoading(true)
    const handle = createGame(el, { seed, palette, onStats: setStats })
    handleRef.current = handle
    const timer = window.setTimeout(() => setLoading(false), 500)
    return () => {
      window.clearTimeout(timer)
      handle.dispose()
      handleRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed])

  const regenerate = () => {
    let next = hashStr(prompt + performance.now())
    if (next === seed) next = seed + 7
    setSeed(next)
  }

  const done = stats.status !== 'playing'
  const used = 60 - stats.time

  return (
    <StudioShell
      badge="GPT6.3 Astra"
      accent={palette.accent}
      title="一句提示词，打造可玩的 3D 游戏"
      subtitle="three.js 实时渲染：程序化浮岛、渐变天空、实时阴影与雾效。提示词决定世界配色与名字，用 WASD 移动、空格跳跃、拖拽旋转视角，在 60 秒内收集 8 枚水晶。"
      onExit={onExit}
      aside={
        <span className="flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-white/60">
          <Gamepad2 className="h-3.5 w-3.5" />
          {stats.fps} FPS · WebGL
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
            className="min-h-[52px] flex-1 resize-none rounded-[14px] bg-transparent px-2 py-1 text-[13px] leading-relaxed text-white outline-none placeholder:text-white/30"
            placeholder="描述你想要的世界：极光、森林、太空、沙漠…"
          />
          <button
            onClick={regenerate}
            className="inline-flex h-10 flex-none items-center justify-center gap-1.5 rounded-full bg-white px-4 text-[12.5px] font-medium text-[#111] transition-transform hover:scale-[1.02]"
          >
            <Wand2 className="h-3.5 w-3.5" />
            生成游戏
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2">
          <span className="text-[10.5px] text-white/35">试试</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              onClick={() => {
                setPrompt(ex)
                setSeed(hashStr(ex))
              }}
              className="max-w-[240px] truncate rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] text-white/60 transition-colors hover:bg-white/15"
            >
              {ex.slice(0, 14)}…
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        {/* 画布 */}
        <div>
          <div className="relative overflow-hidden rounded-[18px] border border-white/10 bg-black">
            <div ref={mountRef} className="h-[420px] w-full sm:h-[480px]" />

            {/* HUD */}
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
              <div className="flex items-center gap-1.5">
                <span className="flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[11px] text-white/85 backdrop-blur">
                  <Sparkles className="h-3 w-3" style={{ color: palette.accent }} />
                  {stats.score} / {stats.total}
                </span>
                <span
                  className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] backdrop-blur ${
                    stats.time < 10 ? 'bg-[#ff3b30]/80 text-white' : 'bg-black/45 text-white/85'
                  }`}
                >
                  <Timer className="h-3 w-3" />
                  {stats.time.toFixed(1)}s
                </span>
              </div>
              <span className="rounded-full bg-black/40 px-2.5 py-1 text-[10.5px] text-white/60 backdrop-blur">
                {palette.world}
              </span>
            </div>

            {/* 小地图 */}
            <div className="pointer-events-none absolute bottom-3 right-3 h-[92px] w-[92px] rounded-full border border-white/15 bg-black/35 backdrop-blur">
              {stats.crystals.map((c, i) => (
                <span
                  key={i}
                  className="absolute h-1.5 w-1.5 rounded-full"
                  style={{
                    left: `${50 + c.x * 44}%`,
                    top: `${50 + c.z * 44}%`,
                    background: c.collected ? 'rgba(255,255,255,0.15)' : palette.accent,
                    boxShadow: c.collected ? 'none' : `0 0 6px ${palette.accent}`,
                  }}
                />
              ))}
              <span
                className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white"
                style={{ left: `${50 + stats.player.x * 44}%`, top: `${50 + stats.player.z * 44}%` }}
              />
            </div>

            <div className="pointer-events-none absolute bottom-3 left-3 rounded-[8px] bg-black/35 px-2 py-1 text-[9.5px] leading-relaxed text-white/50 backdrop-blur">
              WASD 移动 · Shift 加速 · 空格跳跃 · 拖拽转视角 · 滚轮缩放
            </div>

            {loading && (
              <div className="absolute inset-0 grid place-items-center bg-black/50 backdrop-blur-sm">
                <span className="flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-[12px] text-white/80">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  正在生成 3D 世界…
                </span>
              </div>
            )}

            {done && (
              <div className="absolute inset-0 grid place-items-center bg-black/55 backdrop-blur-sm">
                <div className="w-[260px] rounded-[20px] border border-white/15 bg-[#111114]/95 p-5 text-center">
                  <p className="text-[13px] font-medium text-white">
                    {stats.status === 'won' ? '全部水晶已收集' : '时间到'}
                  </p>
                  <p className="mt-1 text-[11px] text-white/50">
                    {stats.status === 'won' ? `用时 ${used.toFixed(1)} 秒 · 未使用提示` : `收集了 ${stats.score} / ${stats.total} 枚水晶`}
                  </p>
                  <div className="mt-3 flex items-center justify-center gap-2">
                    <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] text-white/60">{palette.world}</span>
                    <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] text-white/60">{stats.fps} FPS</span>
                  </div>
                  <button
                    onClick={() => {
                      setLoading(true)
                      handleRef.current?.reset()
                      window.setTimeout(() => setLoading(false), 400)
                    }}
                    className="mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-white text-[12px] font-medium text-[#111]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    再来一局
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 说明面板 */}
        <div className="space-y-3">
          <div className="rounded-[18px] border border-white/10 bg-white/[0.03] p-4">
            <p className="text-[12px] font-medium text-white/80">这一局</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[
                ['水晶', `${stats.score}/${stats.total}`],
                ['剩余', `${stats.time.toFixed(0)}s`],
                ['帧率', `${stats.fps}`],
              ].map(([k, v]) => (
                <div key={k} className="rounded-[10px] bg-white/[0.05] px-2 py-2 text-center">
                  <p className="text-[15px] font-medium text-white">{v}</p>
                  <p className="mt-0.5 text-[9.5px] text-white/35">{k}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <span
                className="block h-full rounded-full transition-all"
                style={{ width: `${(stats.score / stats.total) * 100}%`, background: palette.accent }}
              />
            </div>
          </div>

          <div className="rounded-[18px] border border-white/10 bg-white/[0.03] p-4">
            <p className="flex items-center gap-1.5 text-[12px] font-medium text-white/80">
              <Target className="h-3.5 w-3.5" />
              提示词如何影响世界
            </p>
            <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-white/45">
              <li>· 配色：{palette.world} · 主色 {palette.accent}</li>
              <li>· 天空渐变与雾效按关键词切换（雪 / 森林 / 太空 / 沙漠）</li>
              <li>· 树木、岩石、水晶位置由提示词哈希决定，每次生成都不同</li>
              <li>· 玩法：60 秒内收集 8 枚水晶，靠近自动拾取</li>
            </ul>
          </div>

          <div className="rounded-[18px] border border-white/10 bg-white/[0.03] p-4">
            <p className="text-[12px] font-medium text-white/80">渲染管线</p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-white/45">
              WebGLRenderer · PCFSoft 阴影 · ACES 色调映射 · 自定义天空球着色器 · 实时跟随相机与雾效裁剪，所有几何体均为程序化生成，不加载外部模型。
            </p>
          </div>
        </div>
      </div>
    </StudioShell>
  )
}
