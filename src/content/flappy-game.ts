import { getOverlayRoot } from './overlay'
import { startFlappyMusic, stopMusic } from './music'

// ─── Characters ───────────────────────────────────────────────────────────────

const CHARACTERS = [
  {
    name: 'Granite',
    url: 'https://framerusercontent.com/images/4mbIxwBTpX1cU77n1Ld9gzFCTXQ.jpg?width=200',
  },
  {
    name: 'Lelando',
    url: 'https://framerusercontent.com/images/l0yr5I5PrgKI1ENM1kdbqPCxDSg.jpg?width=200',
  },
  {
    name: 'Saibo',
    url: 'https://framerusercontent.com/images/yZEY2pLKwc9mwoF8zg714sCf8.jpg?width=200',
  },
  {
    name: 'Andro',
    url: 'https://framerusercontent.com/images/n2SdPm9t6dezYvYq8HAAZusB1Q.jpg?width=200',
  },
  {
    name: 'Davo',
    url: 'https://framerusercontent.com/images/ZNZbHmNuaBwhAKGGOel0AmO90C4.jpg?width=200',
  },
] as const

// ─── Constants ────────────────────────────────────────────────────────────────

const CHART_CANVAS_ID =
  'review-breakdown--average-reviews-rating-over-time-canvas'

const GRAVITY = 0.13
const FLAP_VELOCITY = -3.3   // 10% higher jump
const BASE_PIPE_SPEED = 1.86  // px/frame at score 0  (69% faster than original)
const MAX_PIPE_SPEED  = 3.72  // px/frame at score PIPE_COUNT-1 (69% faster than original)
const INIT_GAP_SIZE   = 130   // gap height at pipe 0
const MIN_GAP_SIZE    = 76    // gap height at pipe PIPE_COUNT-1
const PIPE_COUNT      = 20
const PIPE_WIDTH = 54
const PIPE_CAP_H = 18
const PIPE_CAP_OVERHANG = 6
const MASCOT_RADIUS = 22
const MASCOT_X_RATIO = 0.15
const PIPE_SPACING = 260
const MAX_FALL_SPEED = 6

/** Speed that scales linearly with how many pipes have been cleared. */
function currentPipeSpeed(): number {
  const t = Math.min(score, PIPE_COUNT - 1) / (PIPE_COUNT - 1)
  return BASE_PIPE_SPEED + t * (MAX_PIPE_SPEED - BASE_PIPE_SPEED)
}

/** Gap size for pipe index i — shrinks smoothly from INIT to MIN. */
function gapForIndex(i: number): number {
  const t = Math.min(i, PIPE_COUNT - 1) / (PIPE_COUNT - 1)
  return INIT_GAP_SIZE - t * (INIT_GAP_SIZE - MIN_GAP_SIZE)
}

const PIPE_COLOR = '#e74c3c'
const PIPE_CAP_COLOR = '#c0392b'
const SKY_TOP = '#87CEEB'
const SKY_BOT = '#d4eefa'
const GROUND_COLOR = '#7cad4a'
const GROUND_H = 6

// avatar colours used if image fails to load (one per character)
const CHAR_COLORS = ['#3498db', '#e91e8c', '#9b59b6', '#27ae60', '#f39c12']

// ─── Types ────────────────────────────────────────────────────────────────────

type GameState = 'selecting' | 'playing' | 'dead' | 'win'

interface Pipe {
  x: number
  gapCenterY: number
  gapSize: number
  passed: boolean
}

interface PipeDef {
  gapCenterY: number
}

// ─── Module state ─────────────────────────────────────────────────────────────

let gameCanvas: HTMLCanvasElement | null = null
let ctx: CanvasRenderingContext2D | null = null
let raf: number | null = null
let state: GameState = 'selecting'
let canvasW = 0
let canvasH = 0
let mascotY = 0
let velocityY = 0
let score = 0
let pipes: Pipe[] = []
let pipeDefs: PipeDef[] = []
let lastTimestamp = 0
let characterImgs: HTMLImageElement[] = []
let selectedCharIdx = 0
let keydownHandler: ((e: KeyboardEvent) => void) | null = null
let savedOsatValues: number[] = []

// ─── Public API ───────────────────────────────────────────────────────────────

export function initFlappyGame(): void {
  if (gameCanvas) return // already active

  const chartCanvas = document.getElementById(
    CHART_CANVAS_ID
  ) as HTMLCanvasElement | null
  if (!chartCanvas) return // chart not loaded yet

  const rect = chartCanvas.getBoundingClientRect()
  canvasW = rect.width
  canvasH = rect.height

  const extracted = extractChartData(chartCanvas, canvasH)
  pipeDefs = extracted.pipeDefs
  savedOsatValues = extracted.osatValues

  // Pre-load all character images
  characterImgs = CHARACTERS.map((char) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = char.url
    return img
  })

  // Create game canvas
  gameCanvas = document.createElement('canvas')
  const dpr = window.devicePixelRatio || 1
  gameCanvas.width = Math.round(canvasW * dpr)
  gameCanvas.height = Math.round(canvasH * dpr)
  gameCanvas.style.cssText = `
    position: fixed;
    left: ${rect.left}px;
    top: ${rect.top}px;
    width: ${canvasW}px;
    height: ${canvasH}px;
    z-index: 2147483646;
    pointer-events: all;
    opacity: 0;
    transition: opacity 0.25s ease;
    border-radius: 4px;
  `
  getOverlayRoot().appendChild(gameCanvas)

  ctx = gameCanvas.getContext('2d')!
  ctx.scale(dpr, dpr)

  buildPipes()
  mascotY = canvasH / 2
  velocityY = 0
  score = 0
  selectedCharIdx = 0
  state = 'selecting'
  lastTimestamp = 0

  keydownHandler = handleKeydown
  document.addEventListener('keydown', keydownHandler, true)

  raf = requestAnimationFrame(gameLoop)
  startFlappyMusic()

  requestAnimationFrame(() => {
    if (gameCanvas) gameCanvas.style.opacity = '1'
  })
}

export function destroyFlappyGame(): void {
  stopMusic()
  if (raf !== null) {
    cancelAnimationFrame(raf)
    raf = null
  }
  if (keydownHandler) {
    document.removeEventListener('keydown', keydownHandler, true)
    keydownHandler = null
  }
  if (gameCanvas) {
    gameCanvas.style.opacity = '0'
    const el = gameCanvas
    setTimeout(() => el.parentNode?.removeChild(el), 280)
    gameCanvas = null
  }
  ctx = null
  characterImgs = []
  pipes = []
  pipeDefs = []
  state = 'selecting'
  savedOsatValues = []
}

// ─── Pipe helpers ─────────────────────────────────────────────────────────────

function buildPipes(): void {
  const firstPipeX = canvasW * 0.35
  pipes = []

  for (let i = 0; i < PIPE_COUNT; i++) {
    const gapSize = gapForIndex(i)
    const halfGap = gapSize / 2
    const safeTop = halfGap + 12
    const safeBot = canvasH - halfGap - GROUND_H - 12

    // First 5 pipes use real OSAT gap positions; rest are random
    let gapCenterY: number
    if (i < pipeDefs.length) {
      // Clamp OSAT-derived center so gap stays fully inside the playfield
      gapCenterY = Math.min(Math.max(pipeDefs[i].gapCenterY, safeTop), safeBot)
    } else {
      gapCenterY = safeTop + Math.random() * (safeBot - safeTop)
    }

    pipes.push({
      x: firstPipeX + i * PIPE_SPACING,
      gapCenterY,
      gapSize,
      passed: false,
    })
  }
}

function resetGame(): void {
  mascotY = canvasH / 2
  velocityY = 0
  score = 0
  state = 'selecting'
  buildPipes()
}

// ─── Chart data extraction ────────────────────────────────────────────────────

function extractChartData(
  chartCanvas: HTMLCanvasElement,
  h: number
): { pipeDefs: PipeDef[]; osatValues: number[] } {
  type ChartInstance = {
    canvas: HTMLCanvasElement
    data: { datasets: Array<{ data: unknown[] }> }
  }
  const instances =
    (
      window as unknown as {
        Chart?: { instances?: Record<string, ChartInstance> }
      }
    ).Chart?.instances ?? {}

  let inst: ChartInstance | null = null
  for (const k of Object.keys(instances)) {
    if (instances[k].canvas === chartCanvas) {
      inst = instances[k]
      break
    }
  }

  if (!inst) return { pipeDefs: defaultPipeDefs(h), osatValues: [] }

  const rawData = inst.data.datasets[1]?.data ?? []
  const osatValues = rawData
    .map((v) => Number(v))
    .filter((v) => !isNaN(v) && v > 0)

  if (osatValues.length === 0) {
    return { pipeDefs: defaultPipeDefs(h), osatValues: [] }
  }

  const minV = Math.min(...osatValues)
  const maxV = Math.max(...osatValues)
  const range = maxV - minV || 1

  const defs: PipeDef[] = osatValues.map((v) => {
    const norm = (v - minV) / range
    const gapCenterY = h * (0.65 - norm * 0.4)
    return { gapCenterY }
  })

  return { pipeDefs: defs, osatValues }
}

function defaultPipeDefs(h: number): PipeDef[] {
  return [0.5, 0.3, 0.6, 0.4, 0.5].map((ratio) => ({
    gapCenterY: h * ratio,
  }))
}

// ─── Game loop ────────────────────────────────────────────────────────────────

function gameLoop(timestamp: number): void {
  if (!ctx || !gameCanvas) return

  if (lastTimestamp === 0) lastTimestamp = timestamp
  const rawDt = (timestamp - lastTimestamp) / 16.67
  const dt = Math.min(Math.max(rawDt, 0.5), 3)
  lastTimestamp = timestamp

  if (state === 'playing') update(dt)

  draw()
  raf = requestAnimationFrame(gameLoop)
}

function update(dt: number): void {
  velocityY += GRAVITY * dt
  if (velocityY > MAX_FALL_SPEED) velocityY = MAX_FALL_SPEED
  mascotY += velocityY * dt

  const speed = currentPipeSpeed()
  for (const pipe of pipes) pipe.x -= speed * dt

  const mascotX = canvasW * MASCOT_X_RATIO
  for (const pipe of pipes) {
    if (!pipe.passed && pipe.x < mascotX - MASCOT_RADIUS) {
      pipe.passed = true
      score++
    }
  }

  if (score === PIPE_COUNT) {
    stopMusic()
    state = 'win'
    return
  }

  if (checkCollision()) { stopMusic(); state = 'dead' }
}

// ─── Collision ────────────────────────────────────────────────────────────────

function checkCollision(): boolean {
  const mascotX = canvasW * MASCOT_X_RATIO
  const r = MASCOT_RADIUS

  if (mascotY - r < 0 || mascotY + r > canvasH - GROUND_H) return true

  for (const pipe of pipes) {
    const pipeLeft = pipe.x - PIPE_WIDTH / 2
    const pipeRight = pipe.x + PIPE_WIDTH / 2
    if (mascotX + r > pipeLeft && mascotX - r < pipeRight) {
      const gapTop = pipe.gapCenterY - pipe.gapSize / 2
      const gapBot = pipe.gapCenterY + pipe.gapSize / 2
      if (mascotY - r < gapTop || mascotY + r > gapBot) return true
    }
  }

  return false
}

// ─── Draw ─────────────────────────────────────────────────────────────────────

function draw(): void {
  if (!ctx) return
  ctx.clearRect(0, 0, canvasW, canvasH)
  drawBackground()
  if (state !== 'selecting') {
    drawPipes()
    drawMascot()
    drawHUD()
  }
  drawStateOverlay()
}

function drawBackground(): void {
  if (!ctx) return
  const grad = ctx.createLinearGradient(0, 0, 0, canvasH)
  grad.addColorStop(0, SKY_TOP)
  grad.addColorStop(1, SKY_BOT)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, canvasW, canvasH)

  ctx.fillStyle = GROUND_COLOR
  ctx.fillRect(0, canvasH - GROUND_H, canvasW, GROUND_H)
}

function drawPipes(): void {
  if (!ctx) return
  for (const pipe of pipes) {
    const gapTop = pipe.gapCenterY - pipe.gapSize / 2
    const gapBot = pipe.gapCenterY + pipe.gapSize / 2
    const x = pipe.x - PIPE_WIDTH / 2

    ctx.fillStyle = PIPE_COLOR
    ctx.fillRect(x, 0, PIPE_WIDTH, Math.max(0, gapTop - PIPE_CAP_H))

    ctx.fillStyle = PIPE_CAP_COLOR
    ctx.fillRect(
      x - PIPE_CAP_OVERHANG,
      gapTop - PIPE_CAP_H,
      PIPE_WIDTH + PIPE_CAP_OVERHANG * 2,
      PIPE_CAP_H
    )

    ctx.fillStyle = PIPE_COLOR
    ctx.fillRect(x, gapBot + PIPE_CAP_H, PIPE_WIDTH, canvasH - gapBot - PIPE_CAP_H)

    ctx.fillStyle = PIPE_CAP_COLOR
    ctx.fillRect(
      x - PIPE_CAP_OVERHANG,
      gapBot,
      PIPE_WIDTH + PIPE_CAP_OVERHANG * 2,
      PIPE_CAP_H
    )
  }
}

function drawMascot(): void {
  if (!ctx) return
  const mascotX = canvasW * MASCOT_X_RATIO
  const r = MASCOT_RADIUS
  const tilt = Math.min(Math.max(velocityY * 0.05, -0.45), 1.1)

  ctx.save()
  ctx.translate(mascotX, mascotY)
  ctx.rotate(tilt)
  drawCharCircle(selectedCharIdx, 0, 0, r)
  ctx.restore()
}

function drawHUD(): void {
  if (!ctx || state === 'selecting') return

  ctx.save()
  ctx.font = 'bold 22px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.shadowColor = 'rgba(0,0,0,0.5)'
  ctx.shadowBlur = 4
  ctx.fillStyle = '#ffffff'
  ctx.fillText(`${score} / ${PIPE_COUNT}`, canvasW / 2, 14)
  ctx.restore()
}

// ─── Character circle ─────────────────────────────────────────────────────────

/**
 * Draw a character image (or colour fallback) clipped to a circle.
 * cx/cy are the centre in the current transform space.
 */
function drawCharCircle(
  charIdx: number,
  cx: number,
  cy: number,
  r: number
): void {
  if (!ctx) return

  ctx.save()

  // Shadow
  ctx.shadowColor = 'rgba(0,0,0,0.3)'
  ctx.shadowBlur = 8
  ctx.shadowOffsetY = 2

  // White backing circle
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fillStyle = '#ffffff'
  ctx.fill()

  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0

  // Clip to circle
  ctx.beginPath()
  ctx.arc(cx, cy, r - 1, 0, Math.PI * 2)
  ctx.clip()

  const img = characterImgs[charIdx]
  const char = CHARACTERS[charIdx]

  if (img && img.complete && img.naturalWidth > 0) {
    try {
      // Crop to top square of portrait (where the face is)
      const srcSize = Math.min(img.naturalWidth, img.naturalHeight)
      const srcX = (img.naturalWidth - srcSize) / 2
      ctx.drawImage(img, srcX, 0, srcSize, srcSize, cx - r, cy - r, r * 2, r * 2)
    } catch {
      // CORS blocked — draw colour fallback
      ctx.fillStyle = CHAR_COLORS[charIdx]
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
      ctx.fillStyle = '#fff'
      ctx.font = `bold ${r}px system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(char.name[0], cx, cy)
    }
  } else {
    // Not yet loaded — colour with initial
    ctx.fillStyle = CHAR_COLORS[charIdx]
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
    ctx.fillStyle = '#fff'
    ctx.font = `bold ${r}px system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(char.name[0], cx, cy)
  }

  ctx.restore()
}

// ─── State overlays ───────────────────────────────────────────────────────────

function drawStateOverlay(): void {
  if (!ctx) return
  if (state === 'selecting') drawSelectScreen()
  if (state === 'dead') drawDeadScreen()
  if (state === 'win') drawWinScreen()
}

function drawSelectScreen(): void {
  if (!ctx) return

  // Title
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.font = 'bold 15px system-ui, sans-serif'
  ctx.fillStyle = '#333333'
  ctx.shadowColor = 'rgba(255,255,255,0.8)'
  ctx.shadowBlur = 4
  ctx.fillText('Choose your character', canvasW / 2, 12)
  ctx.restore()

  // Character circles
  const n = CHARACTERS.length
  const spacing = 90
  const totalW = (n - 1) * spacing
  const startX = canvasW / 2 - totalW / 2
  const cy = canvasH / 2 - 10

  for (let i = 0; i < n; i++) {
    const cx = startX + i * spacing
    const isSelected = i === selectedCharIdx
    const r = isSelected ? 30 : 24

    drawCharCircle(i, cx, cy, r)

    // Selection ring
    if (isSelected) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, r + 3, 0, Math.PI * 2)
      ctx.strokeStyle = '#e74c3c'
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.restore()
    }

    // Name label
    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.font = isSelected
      ? 'bold 12px system-ui, sans-serif'
      : '11px system-ui, sans-serif'
    ctx.fillStyle = isSelected ? '#e74c3c' : '#555555'
    ctx.fillText(CHARACTERS[i].name, cx, cy + r + 5)
    ctx.restore()
  }

  // Instruction
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'bottom'
  ctx.font = '11px system-ui, sans-serif'
  ctx.fillStyle = '#666666'
  ctx.fillText('← → to choose  ·  SPACE to fly  ·  ESC to close', canvasW / 2, canvasH - GROUND_H - 4)
  ctx.restore()
}

function drawDeadScreen(): void {
  if (!ctx) return

  drawPanel(canvasW / 2, canvasH / 2, 280, 90)

  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.font = 'bold 16px system-ui, sans-serif'
  ctx.fillStyle = '#e74c3c'
  ctx.fillText('GAME OVER', canvasW / 2, canvasH / 2 - 22)

  ctx.font = 'bold 24px system-ui, sans-serif'
  ctx.fillStyle = '#222222'
  ctx.fillText(`Score: ${score}`, canvasW / 2, canvasH / 2 + 4)

  ctx.font = '12px system-ui, sans-serif'
  ctx.fillStyle = '#666666'
  ctx.fillText('SPACE to retry  ·  ESC to quit', canvasW / 2, canvasH / 2 + 28)

  ctx.restore()
}

function drawWinScreen(): void {
  if (!ctx) return

  const panelH = savedOsatValues.length > 0 ? 120 : 90
  drawPanel(canvasW / 2, canvasH / 2, 300, panelH)

  const top = canvasH / 2 - panelH / 2

  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.font = 'bold 17px system-ui, sans-serif'
  ctx.fillStyle = '#27ae60'
  ctx.fillText('You made it! 🎉', canvasW / 2, top + 20)

  ctx.font = 'bold 21px system-ui, sans-serif'
  ctx.fillStyle = '#222222'
  ctx.fillText(`${score} / ${PIPE_COUNT} pipes cleared`, canvasW / 2, top + 48)

  if (savedOsatValues.length > 0) {
    ctx.font = '12px system-ui, sans-serif'
    ctx.fillStyle = '#555555'
    ctx.fillText(
      `OSAT: ${savedOsatValues.map((v) => v.toFixed(2)).join(' → ')}`,
      canvasW / 2,
      top + 74
    )
  }

  ctx.font = '12px system-ui, sans-serif'
  ctx.fillStyle = '#888888'
  ctx.fillText('ESC to return to analytics', canvasW / 2, top + panelH - 16)

  ctx.restore()
}

function drawPanel(cx: number, cy: number, w: number, h: number): void {
  if (!ctx) return
  const x = cx - w / 2
  const y = cy - h / 2
  const r = 10

  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.2)'
  ctx.shadowBlur = 16
  ctx.shadowOffsetY = 4
  ctx.fillStyle = 'rgba(255,255,255,0.95)'
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

// ─── Input ────────────────────────────────────────────────────────────────────

function handleKeydown(e: KeyboardEvent): void {
  if (e.code === 'Escape') {
    destroyFlappyGame()
    return
  }

  if (state === 'selecting') {
    if (e.code === 'ArrowLeft') {
      e.preventDefault()
      selectedCharIdx = (selectedCharIdx - 1 + CHARACTERS.length) % CHARACTERS.length
    } else if (e.code === 'ArrowRight') {
      e.preventDefault()
      selectedCharIdx = (selectedCharIdx + 1) % CHARACTERS.length
    } else if (e.code === 'Space') {
      e.preventDefault()
      e.stopPropagation()
      mascotY = canvasH / 2
      velocityY = 0
      state = 'playing'
    }
    return
  }

  if (e.code === 'Space') {
    e.preventDefault()
    e.stopPropagation()
    if (state === 'playing') {
      velocityY = FLAP_VELOCITY
    } else if (state === 'dead') {
      resetGame()
    } else if (state === 'win') {
      destroyFlappyGame()
    }
  }
}
