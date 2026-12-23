import type { Tune } from './shell'
import { breakout, flappy, pong, shooter, snake, tetris } from './arcade'
import { memory, minesweeper, sokoban, whack } from './puzzle'
import { connect4, gomoku, tictactoe } from './board'

export type GameId =
  | 'snake'
  | 'tetris'
  | 'minesweeper'
  | 'breakout'
  | 'memory'
  | 'tictactoe'
  | 'gomoku'
  | 'whack'
  | 'flappy'
  | 'shooter'
  | 'sokoban'
  | 'connect4'
  | 'pong'

export type GameMeta = {
  id: GameId
  label: string
  /** 一眼就知道是游戏的强关键词 */
  words: string[]
  /** 需要「游戏」语境才成立的弱关键词，避免把业务需求误判成游戏 */
  weak: string[]
  accent: string
  build: (t: Tune) => string
  base: Tune
}

const GAMES: GameMeta[] = [
  {
    id: 'snake',
    label: '贪吃蛇',
    words: ['贪吃蛇', 'snake', '小蛇吃食物'],
    weak: ['吃食物'],
    accent: '#22c55e',
    build: snake,
    base: { speed: 1, cols: 20 },
  },
  {
    id: 'tetris',
    label: '俄罗斯方块',
    words: ['俄罗斯方块', '方块消除', '下落方块', 'tetris'],
    weak: ['方块游戏', '堆方块'],
    accent: '#8b5cf6',
    build: tetris,
    base: { speed: 1 },
  },
  {
    id: 'minesweeper',
    label: '扫雷',
    words: ['扫雷', '踩雷', 'minesweeper'],
    weak: [],
    accent: '#ef4444',
    build: minesweeper,
    base: { cols: 9, rows: 9, mines: 10 },
  },
  {
    id: 'breakout',
    label: '打砖块',
    words: ['打砖块', 'breakout', '弹球砖块'],
    weak: ['砖块'],
    accent: '#f97316',
    build: breakout,
    base: { speed: 1 },
  },
  {
    id: 'memory',
    label: '记忆翻牌',
    words: ['记忆翻牌', '记忆游戏', '翻牌游戏', '翻牌配对'],
    weak: ['翻牌', '找相同', '配对'],
    accent: '#14b8a6',
    build: memory,
    base: { cols: 8 },
  },
  {
    id: 'tictactoe',
    label: '井字棋',
    words: ['井字棋', '圈叉棋', '三子棋', 'tic tac toe', 'tictactoe'],
    weak: ['圈叉'],
    accent: '#0ea5e9',
    build: tictactoe,
    base: { ai: 'hard' },
  },
  {
    id: 'gomoku',
    label: '五子棋',
    words: ['五子棋', '连珠棋', 'gomoku'],
    weak: ['连珠'],
    accent: '#f59e0b',
    build: gomoku,
    base: { ai: 'hard' },
  },
  {
    id: 'whack',
    label: '打地鼠',
    words: ['打地鼠', '地鼠游戏', 'whack'],
    weak: ['地鼠'],
    accent: '#eab308',
    build: whack,
    base: { speed: 1 },
  },
  {
    id: 'flappy',
    label: '像素鸟',
    words: ['像素鸟', '飞翔小鸟', 'flappy', '小鸟游戏', '飞鸟游戏'],
    weak: ['小鸟', '飞鸟'],
    accent: '#0ea5e9',
    build: flappy,
    base: { speed: 1 },
  },
  {
    id: 'shooter',
    label: '飞机大战',
    words: ['飞机大战', '打飞机', '弹幕射击', '雷电游戏', '太空射击', 'shooter'],
    weak: ['射击游戏', '射击', '弹幕', '战机', '太空'],
    accent: '#3b82f6',
    build: shooter,
    base: { speed: 1 },
  },
  {
    id: 'sokoban',
    label: '推箱子',
    words: ['推箱子', 'sokoban'],
    weak: ['箱子'],
    accent: '#d97706',
    build: sokoban,
    base: {},
  },
  {
    id: 'connect4',
    label: '四子棋',
    words: ['四子棋', '四连棋', 'connect4', 'connect 4'],
    weak: ['连四'],
    accent: '#ef4444',
    build: connect4,
    base: {},
  },
  {
    id: 'pong',
    label: '乒乓球',
    words: ['乒乓球游戏', 'pong', '反弹球游戏'],
    weak: ['乒乓球', '对打'],
    accent: '#a855f7',
    build: pong,
    base: { speed: 1 },
  },
]

export const GAME_LIST: GameMeta[] = GAMES

export const GAME_LABELS: Record<GameId, string> = GAMES.reduce(
  (acc, g) => {
    acc[g.id] = g.label
    return acc
  },
  {} as Record<GameId, string>,
)

const GAME_CONTEXT = /游戏|小游戏|网页游戏|互动|娱乐|game|玩一玩/i

export function matchGame(prompt: string): GameMeta | null {
  const lower = prompt.toLowerCase()
  const gameContext = GAME_CONTEXT.test(prompt)
  let best: { meta: GameMeta; score: number } | null = null

  for (const meta of GAMES) {
    let score = 0
    for (const w of meta.words) {
      if (lower.includes(w.toLowerCase())) score += w.length + 4
    }
    if (gameContext) {
      for (const w of meta.weak) {
        if (lower.includes(w.toLowerCase())) score += w.length
      }
    }
    if (score > 0 && (!best || score > best.score)) best = { meta, score }
  }
  return best?.meta ?? null
}

/** 从已有产物里识别是哪个游戏（用于迭代时保留同一款游戏） */
export function detectGameFromHtml(html: string): GameId | null {
  const m = html.match(/atoms-engine:\s*game:([a-z0-9]+)/)
  return (m?.[1] as GameId) ?? null
}

function applyPromptTune(prompt: string, base: Tune): Tune {
  const t: Tune = { ...base }

  if (/困难|高难|硬核|挑战|高手|激烈/.test(prompt)) t.speed = 1.35
  else if (/简单|轻松|休闲|新手|容易/.test(prompt)) t.speed = 0.8

  const board = prompt.match(/(\d{1,2})\s*[x×*]\s*(\d{1,2})/)
  if (board) {
    const cols = Number(board[1])
    const rows = Number(board[2])
    if (cols >= 3 && cols <= 20 && rows >= 3 && rows <= 20) {
      t.cols = cols
      t.rows = rows
    }
  }

  const mines = prompt.match(/(\d{1,3})\s*(?:颗|个)?\s*(?:地雷|雷)/)
  if (mines) {
    const n = Number(mines[1])
    if (n > 0) t.mines = n
  }

  const pairs = prompt.match(/(\d{1,2})\s*(?:对|组)\s*(?:卡片|图案)?/)
  if (pairs) {
    const n = Number(pairs[1])
    if (n >= 4 && n <= 12) t.cols = n
  }

  if (/电脑.*(?:强|厉害|难)|AI.*(?:强|难)|智能.*(?:强|难)/i.test(prompt)) t.ai = 'hard'

  return t
}

export function renderGame(meta: GameMeta, prompt: string): string {
  const tune = applyPromptTune(prompt, meta.base)
  if (meta.id === 'minesweeper') {
    const cells = (tune.cols ?? 9) * (tune.rows ?? 9)
    const explicit = /(\d{1,3})\s*(?:颗|个)?\s*(?:地雷|雷)/.test(prompt)
    if (!explicit) tune.mines = Math.max(6, Math.round(cells * 0.16))
  }
  return meta.build(tune)
}

/** 迭代时对已有游戏做参数级微调（难度、棋盘尺寸、雷数），不重建代码 */
export function tuneGame(html: string, prompt: string): string {
  if (!html.includes('atoms-engine: game:')) return html
  return html.replace(/data-tune='([^']*)'/, (whole, raw: string) => {
    let tune: Record<string, number | string> = {}
    try {
      tune = JSON.parse(raw) as Record<string, number | string>
    } catch {
      return whole
    }
    const before = JSON.stringify(tune)

    if (/快|加速|更快|刺激|难/.test(prompt)) {
      tune.speed = Math.min(2.4, Number((Number(tune.speed ?? 1) * 1.35).toFixed(2)))
    }
    if (/慢|减速|简单|轻松/.test(prompt)) {
      tune.speed = Math.max(0.5, Number((Number(tune.speed ?? 1) * 0.75).toFixed(2)))
    }
    const board = prompt.match(/(\d{1,2})\s*[x×*]\s*(\d{1,2})/)
    if (board) {
      tune.cols = Number(board[1])
      tune.rows = Number(board[2])
    }
    if (/雷|地雷/.test(prompt) && /多|增加|加/.test(prompt) && tune.mines) {
      tune.mines = Number(tune.mines) + 5
    }
    if (/少|减少/.test(prompt) && tune.mines) {
      tune.mines = Math.max(3, Number(tune.mines) - 5)
    }
    if (/电脑|AI/i.test(prompt) && /强|厉害|难/.test(prompt) && tune.ai) {
      tune.ai = 'hard'
    }
    if (JSON.stringify(tune) === before) return whole
    return `data-tune='${JSON.stringify(tune)}'`
  })
}

export function isGamePrompt(prompt: string): boolean {
  return GAME_CONTEXT.test(prompt) || matchGame(prompt) !== null
}

export function gameById(id: string): GameMeta | null {
  return GAMES.find((g) => g.id === id) ?? null
}

/** 描述太笼统（只说「做个游戏」）时的默认产物 */
export function defaultGame(): GameMeta {
  return GAMES[0]
}
