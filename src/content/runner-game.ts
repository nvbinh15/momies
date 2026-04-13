import { getOverlayRoot } from './overlay'
import { startRunnerMusic, stopMusic } from './music'

// ─── Characters (same crew as Flappy Momos) ───────────────────────────────────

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

// ─── Bad reviews ─────────────────────────────────────────────────────────────

const BAD_REVIEWS = [
  { text: 'cockroaches',        emoji: '\u{1FAB3}' },
  { text: 'food too cold',      emoji: '\u{1F976}' },
  { text: 'hair in soup',       emoji: '\u{1F487}' },
  { text: 'rude waiter',        emoji: '\u{1F624}' },
  { text: 'wrong order AGAIN',  emoji: '\u{1F621}' },
  { text: '2hr wait time',      emoji: '\u23F0'     },
  { text: 'soggy fries',        emoji: '\u{1F35F}' },
  { text: 'raw chicken',        emoji: '\u{1F414}' },
  { text: 'found a band-aid',   emoji: '\u{1FA79}' },
  { text: 'smells like feet',   emoji: '\u{1F9B6}' },
  { text: 'ants on table',      emoji: '\u{1F41C}' },
  { text: 'toilet was broken',  emoji: '\u{1F6BD}' },
  { text: 'music too loud',     emoji: '\u{1F50A}' },
  { text: 'no wifi??',          emoji: '\u{1F4F5}' },
  { text: 'waiter ghosted us',  emoji: '\u{1F47B}' },
  { text: 'mystery meat',       emoji: '\u{1F9C0}' },
  { text: 'expired milk',       emoji: '\u{1F922}' },
  { text: 'sat next to trash',  emoji: '\u{1F5D1}' },
] as const

const DEATH_MESSAGES = [
  'You got REVIEWED! \u{1F480}',
  'The Yelpers win this round...',
  'That 1-star hit different.',
  'Ouch! Right in the ratings!',
  'The reviews are brutal today.',
  'Google Maps sends its regards.',
  'TripAdvisor has entered the chat.',
  'Critical hit! -500 reputation!',
  'That review came out of NOWHERE!',
  'Should have read the fine print.',
]

const WIN_MESSAGES = [
  'ALL REVIEWS DODGED! You legend! \u{1F3C6}',
  'Your restaurant survives! (for now) \u{1F389}',
  '5 stars! Wait no, but you survived! \u2B50',
  'Gordon Ramsay would be proud. \u{1F468}\u200D\u{1F373}',
  'Review apocalypse: SURVIVED! \u{1F38A}',
]

// ─── Constants ────────────────────────────────────────────────────────────────

const GRAVITY        = 0.55
const JUMP_VEL       = -12
const MOVE_SPEED     = 5.0
const PLAYER_MIN_X   = 30
const GROUND_RATIO   = 0.80
const MASCOT_R       = 24
const WIN_COUNT      = 20
const MAX_FALL_V     = 14

// Meteorite spawning & physics
const METEOR_SPAWN_BASE  = 70
const METEOR_SPAWN_MIN   = 22
const METEOR_R           = 20
const METEOR_MIN_SPEED   = 2.8
const METEOR_MAX_SPEED   = 6.0
const METEOR_ANGLE_RANGE = 0.52  // ~30 degrees in radians

// Ground obstacles
const GROUND_OBS_SPAWN_BASE = 120
const GROUND_OBS_SPAWN_MIN  = 50
const GROUND_OBS_W     = 36
const GROUND_OBS_H     = 48
const GROUND_OBS_SPEED_BASE = 3.5
const GROUND_OBS_SPEED_MAX  = 7.0
const CAN_BODY      = '#aaa'
const CAN_DARK      = '#666'
const CAN_RIM       = '#555'
const CAN_HIGHLIGHT = '#ccc'
const FLAME_ORANGE  = '#ff6600'
const FLAME_YELLOW  = '#ffcc00'
const FLAME_RED     = '#cc2200'

// Effects
const IMPACT_LIFETIME     = 60
const SHAKE_DURATION      = 20
const SHAKE_INTENSITY     = 8

// Colours
const SKY_TOP    = '#87CEEB'
const SKY_BOT    = '#d4eefa'
const GROUND_COL = '#4a7c3f'
const GROUND_H_PX = 10
const TREE_DARK  = '#2d5a27'
const HILL_COL   = '#5a8f3c'
const CHAR_COLORS = ['#3498db', '#e91e8c', '#9b59b6', '#27ae60', '#f39c12']

// ─── Types ────────────────────────────────────────────────────────────────────

type RunnerState = 'selecting' | 'playing' | 'dead' | 'win'

interface Meteorite {
  x: number
  y: number
  vx: number
  vy: number
  rotation: number
  rotationSpeed: number
  reviewIdx: number
  passed: boolean
}

interface GroundObstacle {
  x: number
  dir: 1 | -1   // 1 = moving left (from right), -1 = moving right (from left)
  reviewIdx: number
  passed: boolean
}

interface Impact {
  x: number
  y: number
  age: number
}

// ─── Module state ─────────────────────────────────────────────────────────────

let runnerCanvas: HTMLCanvasElement | null = null
let rCtx: CanvasRenderingContext2D | null = null
let runnerRaf: number | null = null
let runnerState: RunnerState = 'selecting'
let rW = 0
let rH = 0
let mascotX = 0
let mascotY = 0
let velY = 0
let isOnGround = true
let dodged = 0
let meteorites: Meteorite[] = []
let groundObs: GroundObstacle[] = []
let impacts: Impact[] = []
let nextMeteorIn = METEOR_SPAWN_BASE
let nextGroundObsIn = GROUND_OBS_SPAWN_BASE
let rLastTs = 0
let bgOffset = 0
let rCharImgs: HTMLImageElement[] = []
let rCharIdx = 0
let rKeyDownHandler: ((e: KeyboardEvent) => void) | null = null
let rKeyUpHandler: ((e: KeyboardEvent) => void) | null = null
let keysDown: Set<string> = new Set()
let ratingFreq = 0.4
let screenShakeFrames = 0
let deathMessage = ''
let winMessage = ''

// ─── Derived helpers ──────────────────────────────────────────────────────────

function groundY(): number { return rH * GROUND_RATIO }

function difficultyT(): number {
  return Math.min(dodged, WIN_COUNT - 1) / (WIN_COUNT - 1)
}

// ─── Public API ───────────────────────────────────────────────────────────────

export function initRunnerGame(): void {
  if (runnerCanvas) return

  ratingFreq = extractHomeChartData()

  rCharImgs = CHARACTERS.map((c) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = c.url
    return img
  })

  runnerCanvas = document.createElement('canvas')
  const dpr = window.devicePixelRatio || 1
  rW = window.innerWidth
  rH = window.innerHeight
  runnerCanvas.width = Math.round(rW * dpr)
  runnerCanvas.height = Math.round(rH * dpr)
  runnerCanvas.style.cssText = `
    position: fixed;
    inset: 0;
    width: ${rW}px;
    height: ${rH}px;
    z-index: 2147483646;
    pointer-events: all;
    opacity: 0;
    transition: opacity 0.25s ease;
  `
  getOverlayRoot().appendChild(runnerCanvas)

  rCtx = runnerCanvas.getContext('2d')!
  rCtx.scale(dpr, dpr)

  mascotX = rW / 2
  mascotY = groundY() - MASCOT_R
  velY = 0
  isOnGround = true
  dodged = 0
  meteorites = []
  groundObs = []
  impacts = []
  nextMeteorIn = METEOR_SPAWN_BASE
  nextGroundObsIn = GROUND_OBS_SPAWN_BASE
  rLastTs = 0
  bgOffset = 0
  rCharIdx = 0
  runnerState = 'selecting'
  keysDown.clear()
  screenShakeFrames = 0
  deathMessage = ''
  winMessage = ''

  rKeyDownHandler = handleKeyDown
  rKeyUpHandler = handleKeyUp
  document.addEventListener('keydown', rKeyDownHandler, true)
  document.addEventListener('keyup', rKeyUpHandler, true)
  runnerRaf = requestAnimationFrame(runnerLoop)
  startRunnerMusic()
  requestAnimationFrame(() => {
    if (runnerCanvas) runnerCanvas.style.opacity = '1'
  })
}

export function destroyRunnerGame(): void {
  stopMusic()
  if (runnerRaf !== null) { cancelAnimationFrame(runnerRaf); runnerRaf = null }
  if (rKeyDownHandler) { document.removeEventListener('keydown', rKeyDownHandler, true); rKeyDownHandler = null }
  if (rKeyUpHandler) { document.removeEventListener('keyup', rKeyUpHandler, true); rKeyUpHandler = null }
  if (runnerCanvas) {
    runnerCanvas.style.opacity = '0'
    const el = runnerCanvas
    setTimeout(() => el.parentNode?.removeChild(el), 280)
    runnerCanvas = null
  }
  rCtx = null
  rCharImgs = []
  meteorites = []
  groundObs = []
  impacts = []
  keysDown.clear()
  runnerState = 'selecting'
}

// ─── Chart data extraction ────────────────────────────────────────────────────

function extractHomeChartData(): number {
  type ChartInst = { data: { datasets: Array<{ data: unknown[] }> } }
  const instances =
    (window as unknown as { Chart?: { instances?: Record<string, ChartInst> } })
      .Chart?.instances ?? {}

  for (const k of Object.keys(instances)) {
    const inst = instances[k]
    const ds = inst.data.datasets
    if (ds.length === 5) {
      const counts = ds.map((d) =>
        d.data.reduce((s: number, v) => s + Number(v || 0), 0)
      )
      const total = counts.reduce((a, b) => a + b, 0)
      if (total > 0) {
        return Math.min(Math.max((counts[0] + counts[1]) / total, 0.15), 0.75)
      }
    }
  }
  return 0.4
}

// ─── Game loop ────────────────────────────────────────────────────────────────

function runnerLoop(ts: number): void {
  if (!rCtx || !runnerCanvas) return
  if (rLastTs === 0) rLastTs = ts
  const rawDt = (ts - rLastTs) / 16.67
  const dt = Math.min(Math.max(rawDt, 0.5), 3)
  rLastTs = ts

  if (runnerState === 'playing') update(dt)
  draw()
  runnerRaf = requestAnimationFrame(runnerLoop)
}

function update(dt: number): void {
  // Background scroll (cosmetic)
  bgOffset = (bgOffset + 1.5 * dt) % (rW + 200)

  // Horizontal movement
  if (keysDown.has('ArrowLeft') || keysDown.has('KeyA')) {
    mascotX -= MOVE_SPEED * dt
  }
  if (keysDown.has('ArrowRight') || keysDown.has('KeyD')) {
    mascotX += MOVE_SPEED * dt
  }
  mascotX = Math.max(PLAYER_MIN_X, Math.min(rW - PLAYER_MIN_X, mascotX))

  // Vertical physics
  velY += GRAVITY * dt
  if (velY > MAX_FALL_V) velY = MAX_FALL_V
  mascotY += velY * dt
  const gy = groundY() - MASCOT_R
  if (mascotY >= gy) {
    mascotY = gy
    velY = 0
    isOnGround = true
  } else {
    isOnGround = false
  }

  // Meteorite spawning
  nextMeteorIn -= dt
  if (nextMeteorIn <= 0) {
    spawnMeteorite()
    const interval = METEOR_SPAWN_BASE - difficultyT() * (METEOR_SPAWN_BASE - METEOR_SPAWN_MIN)
    nextMeteorIn = interval * (1 - ratingFreq * 0.25)
  }

  // Move meteorites
  for (const m of meteorites) {
    m.x += m.vx * dt
    m.y += m.vy * dt
    m.rotation += m.rotationSpeed * dt
  }

  // Meteorites hitting ground → impact + score
  for (const m of meteorites) {
    if (!m.passed && m.y >= groundY() - METEOR_R) {
      m.passed = true
      dodged++
      impacts.push({ x: m.x, y: groundY(), age: 0 })
    }
  }

  // Remove off-screen meteorites
  meteorites = meteorites.filter(
    (m) => m.y < rH + 50 && m.x > -50 && m.x < rW + 50
  )

  // Ground obstacle spawning (from both sides)
  nextGroundObsIn -= dt
  if (nextGroundObsIn <= 0) {
    const fromRight = Math.random() < 0.5
    groundObs.push({
      x: fromRight ? rW + GROUND_OBS_W : -GROUND_OBS_W,
      dir: fromRight ? 1 : -1,
      reviewIdx: Math.floor(Math.random() * BAD_REVIEWS.length),
      passed: false,
    })
    const interval = GROUND_OBS_SPAWN_BASE - difficultyT() * (GROUND_OBS_SPAWN_BASE - GROUND_OBS_SPAWN_MIN)
    nextGroundObsIn = interval * (1 - ratingFreq * 0.2)
  }

  // Move ground obstacles
  const gObsSpeed = GROUND_OBS_SPEED_BASE + difficultyT() * (GROUND_OBS_SPEED_MAX - GROUND_OBS_SPEED_BASE)
  for (const g of groundObs) g.x -= g.dir * gObsSpeed * dt

  // Score ground obstacles (passed = fully past the player on either side)
  for (const g of groundObs) {
    if (g.passed) continue
    if (g.dir === 1 && g.x + GROUND_OBS_W < mascotX - MASCOT_R) {
      g.passed = true
      dodged++
    } else if (g.dir === -1 && g.x > mascotX + MASCOT_R) {
      g.passed = true
      dodged++
    }
  }
  groundObs = groundObs.filter((g) => g.x + GROUND_OBS_W > -40 && g.x < rW + 40)

  // Age impacts
  for (const imp of impacts) imp.age += dt
  impacts = impacts.filter((imp) => imp.age < IMPACT_LIFETIME)

  // Win check
  if (dodged >= WIN_COUNT) {
    stopMusic()
    winMessage = WIN_MESSAGES[Math.floor(Math.random() * WIN_MESSAGES.length)]
    runnerState = 'win'
    return
  }

  // Collision check
  if (checkCollision()) {
    stopMusic()
    deathMessage = DEATH_MESSAGES[Math.floor(Math.random() * DEATH_MESSAGES.length)]
    screenShakeFrames = SHAKE_DURATION
    runnerState = 'dead'
  }
}

function spawnMeteorite(): void {
  const x = PLAYER_MIN_X + Math.random() * (rW - PLAYER_MIN_X * 2)
  const angle = (Math.random() - 0.5) * METEOR_ANGLE_RANGE * 2
  const speed = METEOR_MIN_SPEED + difficultyT() * (METEOR_MAX_SPEED - METEOR_MIN_SPEED)
    + Math.random() * 1.5
  const vy = speed * Math.cos(angle)
  const vx = speed * Math.sin(angle)

  meteorites.push({
    x,
    y: -METEOR_R * 2,
    vx,
    vy,
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() - 0.5) * 0.16,
    reviewIdx: Math.floor(Math.random() * BAD_REVIEWS.length),
    passed: false,
  })
}

function checkCollision(): boolean {
  const r = MASCOT_R * 0.85

  // Meteorite collision (circle-circle)
  for (const m of meteorites) {
    if (m.passed) continue
    const dx = mascotX - m.x
    const dy = mascotY - m.y
    const minDist = r + METEOR_R * 0.8
    if (dx * dx + dy * dy < minDist * minDist) return true
  }

  // Ground obstacle collision (AABB-circle)
  const gy = groundY()
  for (const g of groundObs) {
    if (g.passed) continue
    const spikeLeft  = g.x + 4
    const spikeRight = g.x + GROUND_OBS_W - 4
    const spikeTop   = gy - GROUND_OBS_H
    const nearX = Math.max(spikeLeft, Math.min(mascotX, spikeRight))
    const nearY = Math.max(spikeTop, Math.min(mascotY, gy))
    const dx = mascotX - nearX
    const dy = mascotY - nearY
    if (dx * dx + dy * dy < r * r) return true
  }

  return false
}

// ─── Draw ─────────────────────────────────────────────────────────────────────

function draw(): void {
  if (!rCtx) return
  rCtx.clearRect(0, 0, rW, rH)

  // Screen shake wrapper
  let shakeX = 0
  let shakeY = 0
  if (screenShakeFrames > 0) {
    const intensity = SHAKE_INTENSITY * (screenShakeFrames / SHAKE_DURATION)
    shakeX = (Math.random() - 0.5) * 2 * intensity
    shakeY = (Math.random() - 0.5) * 2 * intensity
    screenShakeFrames--
    rCtx.save()
    rCtx.translate(shakeX, shakeY)
  }

  drawBackground()
  if (runnerState !== 'selecting') {
    drawImpacts()
    drawGroundObstacles()
    drawMeteorites()
    drawMascot()
    drawHUD()
  }
  drawOverlay()

  if (shakeX !== 0 || shakeY !== 0) {
    rCtx.restore()
  }
}

function drawBackground(): void {
  if (!rCtx) return
  const grad = rCtx.createLinearGradient(0, 0, 0, rH)
  grad.addColorStop(0, SKY_TOP)
  grad.addColorStop(0.65, SKY_BOT)
  grad.addColorStop(1, '#c8e6c9')
  rCtx.fillStyle = grad
  rCtx.fillRect(0, 0, rW, rH)

  const gy = groundY()

  // Rolling hills (two layers)
  rCtx.fillStyle = '#6ba84f'
  for (let i = 0; i < 4; i++) {
    const hx = ((bgOffset * 0.3 + i * (rW / 3.2)) % (rW + 400)) - 220
    rCtx.beginPath()
    rCtx.ellipse(hx, gy + 8, 210, 55, 0, Math.PI, 0)
    rCtx.fill()
  }
  rCtx.fillStyle = HILL_COL
  for (let i = 0; i < 3; i++) {
    const hx = ((bgOffset * 0.5 + i * (rW / 2.4)) % (rW + 340)) - 180
    rCtx.beginPath()
    rCtx.ellipse(hx, gy + 12, 170, 42, 0, Math.PI, 0)
    rCtx.fill()
  }

  // Scrolling trees
  rCtx.fillStyle = TREE_DARK
  for (let i = 0; i < 5; i++) {
    const tx = ((bgOffset * 0.7 + i * (rW / 4.3)) % (rW + 80)) - 50
    const ty = gy - GROUND_H_PX
    rCtx.fillRect(tx - 4, ty - 22, 8, 22)
    rCtx.beginPath()
    rCtx.moveTo(tx, ty - 76)
    rCtx.lineTo(tx - 26, ty - 26)
    rCtx.lineTo(tx + 26, ty - 26)
    rCtx.fill()
    rCtx.beginPath()
    rCtx.moveTo(tx, ty - 96)
    rCtx.lineTo(tx - 20, ty - 58)
    rCtx.lineTo(tx + 20, ty - 58)
    rCtx.fill()
  }

  // Ground
  rCtx.fillStyle = GROUND_COL
  rCtx.fillRect(0, gy, rW, rH - gy)
  rCtx.fillStyle = '#6aad55'
  rCtx.fillRect(0, gy, rW, 3)
}

function drawGroundObstacles(): void {
  if (!rCtx) return
  const gy = groundY()

  for (const g of groundObs) {
    const cx = g.x + GROUND_OBS_W / 2
    const review = BAD_REVIEWS[g.reviewIdx]

    rCtx.save()

    // ── Trash can dimensions ──
    const canTop = gy - GROUND_OBS_H + 18  // leave room for flames above
    const canBot = gy - GROUND_H_PX
    const canH = canBot - canTop
    const canTopW = 26
    const canBotW = 20

    // Ground shadow beneath can
    rCtx.fillStyle = 'rgba(0,0,0,0.18)'
    rCtx.beginPath()
    rCtx.ellipse(cx, canBot + 2, 14, 3, 0, 0, Math.PI * 2)
    rCtx.fill()

    // ── Trash can body (trapezoid with metallic gradient) ──
    const bodyGrad = rCtx.createLinearGradient(cx - canTopW / 2, 0, cx + canTopW / 2, 0)
    bodyGrad.addColorStop(0, CAN_DARK)
    bodyGrad.addColorStop(0.3, CAN_HIGHLIGHT)
    bodyGrad.addColorStop(0.5, CAN_BODY)
    bodyGrad.addColorStop(0.7, CAN_HIGHLIGHT)
    bodyGrad.addColorStop(1, CAN_DARK)
    rCtx.fillStyle = bodyGrad
    rCtx.beginPath()
    rCtx.moveTo(cx - canTopW / 2, canTop)
    rCtx.lineTo(cx + canTopW / 2, canTop)
    rCtx.lineTo(cx + canBotW / 2, canBot)
    rCtx.lineTo(cx - canBotW / 2, canBot)
    rCtx.closePath()
    rCtx.fill()
    rCtx.strokeStyle = CAN_RIM
    rCtx.lineWidth = 1.2
    rCtx.stroke()

    // Horizontal ridges on can body
    rCtx.strokeStyle = 'rgba(0,0,0,0.15)'
    rCtx.lineWidth = 1
    for (let r = 1; r <= 2; r++) {
      const ry = canTop + (canH * r) / 3
      const t = r / 3
      const halfW = (canTopW / 2) * (1 - t) + (canBotW / 2) * t
      rCtx.beginPath()
      rCtx.moveTo(cx - halfW + 2, ry)
      rCtx.lineTo(cx + halfW - 2, ry)
      rCtx.stroke()
    }

    // Lid rim (overhangs the body slightly)
    rCtx.fillStyle = CAN_RIM
    rCtx.fillRect(cx - canTopW / 2 - 2, canTop - 4, canTopW + 4, 4)
    rCtx.strokeStyle = CAN_DARK
    rCtx.lineWidth = 0.8
    rCtx.strokeRect(cx - canTopW / 2 - 2, canTop - 4, canTopW + 4, 4)

    // Lid handle (small arc on top)
    rCtx.strokeStyle = CAN_DARK
    rCtx.lineWidth = 1.5
    rCtx.beginPath()
    rCtx.arc(cx, canTop - 4, 4, Math.PI, 0)
    rCtx.stroke()

    // ── Flames above the can ──
    const flameBase = canTop - 4
    const flameTime = Date.now() / 120  // animate flicker

    // Outer flame glow
    rCtx.shadowColor = FLAME_ORANGE
    rCtx.shadowBlur = 10

    // Left flame
    const lFlameH = 14 + Math.sin(flameTime * 1.3) * 3
    rCtx.fillStyle = FLAME_RED
    rCtx.globalAlpha = 0.7
    rCtx.beginPath()
    rCtx.moveTo(cx - 9, flameBase)
    rCtx.quadraticCurveTo(cx - 12, flameBase - lFlameH * 0.6, cx - 7, flameBase - lFlameH)
    rCtx.quadraticCurveTo(cx - 4, flameBase - lFlameH * 0.5, cx - 3, flameBase)
    rCtx.closePath()
    rCtx.fill()

    // Right flame
    const rFlameH = 13 + Math.sin(flameTime * 1.7 + 2) * 3
    rCtx.fillStyle = FLAME_RED
    rCtx.beginPath()
    rCtx.moveTo(cx + 3, flameBase)
    rCtx.quadraticCurveTo(cx + 4, flameBase - rFlameH * 0.5, cx + 7, flameBase - rFlameH)
    rCtx.quadraticCurveTo(cx + 12, flameBase - rFlameH * 0.6, cx + 9, flameBase)
    rCtx.closePath()
    rCtx.fill()

    // Center flame (tallest, orange)
    const cFlameH = 20 + Math.sin(flameTime) * 4
    rCtx.fillStyle = FLAME_ORANGE
    rCtx.globalAlpha = 0.85
    rCtx.beginPath()
    rCtx.moveTo(cx - 7, flameBase)
    rCtx.quadraticCurveTo(cx - 5, flameBase - cFlameH * 0.7, cx, flameBase - cFlameH)
    rCtx.quadraticCurveTo(cx + 5, flameBase - cFlameH * 0.7, cx + 7, flameBase)
    rCtx.closePath()
    rCtx.fill()

    // Inner flame (yellow core)
    const iFlameH = 12 + Math.sin(flameTime * 1.5 + 1) * 2
    rCtx.fillStyle = FLAME_YELLOW
    rCtx.globalAlpha = 0.9
    rCtx.beginPath()
    rCtx.moveTo(cx - 4, flameBase)
    rCtx.quadraticCurveTo(cx - 2, flameBase - iFlameH * 0.6, cx, flameBase - iFlameH)
    rCtx.quadraticCurveTo(cx + 2, flameBase - iFlameH * 0.6, cx + 4, flameBase)
    rCtx.closePath()
    rCtx.fill()

    // Reset alpha and shadow
    rCtx.globalAlpha = 1.0
    rCtx.shadowColor = 'transparent'
    rCtx.shadowBlur = 0

    // Label pill above spike
    rCtx.textAlign = 'center'
    rCtx.textBaseline = 'middle'
    rCtx.font = 'bold 11px system-ui, sans-serif'

    const label = `${review.emoji} ${review.text}`
    const labelW = rCtx.measureText(label).width + 12
    const labelH = 18
    const labelY = gy - GROUND_OBS_H - 14

    // Dark pill
    rCtx.fillStyle = 'rgba(0,0,0,0.75)'
    rCtx.beginPath()
    const pillR = labelH / 2
    rCtx.moveTo(cx - labelW / 2 + pillR, labelY - pillR)
    rCtx.lineTo(cx + labelW / 2 - pillR, labelY - pillR)
    rCtx.arc(cx + labelW / 2 - pillR, labelY, pillR, -Math.PI / 2, Math.PI / 2)
    rCtx.lineTo(cx - labelW / 2 + pillR, labelY + pillR)
    rCtx.arc(cx - labelW / 2 + pillR, labelY, pillR, Math.PI / 2, -Math.PI / 2)
    rCtx.closePath()
    rCtx.fill()

    // White text
    rCtx.fillStyle = '#ffffff'
    rCtx.fillText(label, cx, labelY)

    rCtx.restore()
  }
}

function drawMeteorites(): void {
  if (!rCtx) return

  for (const m of meteorites) {
    if (m.passed) continue
    const review = BAD_REVIEWS[m.reviewIdx]

    // ── Flame trail ──
    rCtx.save()
    rCtx.translate(m.x, m.y)

    // Direction opposite to velocity for flame trail
    const speed = Math.sqrt(m.vx * m.vx + m.vy * m.vy)
    const tailDx = -m.vx / speed
    const tailDy = -m.vy / speed

    // Outer flame (orange)
    rCtx.globalAlpha = 0.6
    rCtx.fillStyle = '#ff6600'
    rCtx.beginPath()
    rCtx.moveTo(tailDx * METEOR_R * 0.5 - tailDy * 6, tailDy * METEOR_R * 0.5 + tailDx * 6)
    rCtx.lineTo(tailDx * METEOR_R * 2.5, tailDy * METEOR_R * 2.5)
    rCtx.lineTo(tailDx * METEOR_R * 0.5 + tailDy * 6, tailDy * METEOR_R * 0.5 - tailDx * 6)
    rCtx.fill()

    // Inner flame (yellow)
    rCtx.globalAlpha = 0.7
    rCtx.fillStyle = '#ffcc00'
    rCtx.beginPath()
    rCtx.moveTo(tailDx * METEOR_R * 0.3 - tailDy * 3, tailDy * METEOR_R * 0.3 + tailDx * 3)
    rCtx.lineTo(tailDx * METEOR_R * 1.8, tailDy * METEOR_R * 1.8)
    rCtx.lineTo(tailDx * METEOR_R * 0.3 + tailDy * 3, tailDy * METEOR_R * 0.3 - tailDx * 3)
    rCtx.fill()

    rCtx.globalAlpha = 1.0
    rCtx.restore()

    // ── Rock body (rotated) ──
    rCtx.save()
    rCtx.translate(m.x, m.y)
    rCtx.rotate(m.rotation)

    // Glow
    rCtx.shadowColor = '#ff4400'
    rCtx.shadowBlur = 14

    // Irregular rock shape
    const grad = rCtx.createRadialGradient(0, 0, 2, 0, 0, METEOR_R)
    grad.addColorStop(0, '#8B6914')
    grad.addColorStop(0.6, '#6b4226')
    grad.addColorStop(1, '#3e2415')
    rCtx.fillStyle = grad

    rCtx.beginPath()
    const points = 8
    for (let i = 0; i < points; i++) {
      const a = (i / points) * Math.PI * 2
      const wobble = 0.8 + ((i * 7 + m.reviewIdx * 3) % 5) / 12
      const px = Math.cos(a) * METEOR_R * wobble
      const py = Math.sin(a) * METEOR_R * wobble
      if (i === 0) rCtx.moveTo(px, py)
      else rCtx.lineTo(px, py)
    }
    rCtx.closePath()
    rCtx.fill()

    rCtx.shadowColor = 'transparent'
    rCtx.shadowBlur = 0

    // Crack lines
    rCtx.strokeStyle = '#2a1508'
    rCtx.lineWidth = 1
    rCtx.beginPath()
    rCtx.moveTo(-METEOR_R * 0.4, -METEOR_R * 0.3)
    rCtx.lineTo(METEOR_R * 0.2, METEOR_R * 0.1)
    rCtx.lineTo(METEOR_R * 0.5, METEOR_R * 0.4)
    rCtx.stroke()
    rCtx.beginPath()
    rCtx.moveTo(METEOR_R * 0.1, -METEOR_R * 0.5)
    rCtx.lineTo(-METEOR_R * 0.2, METEOR_R * 0.3)
    rCtx.stroke()

    rCtx.restore()

    // ── Review label (dark pill background for readability) ──
    const labelAlpha = Math.max(0, 1 - m.y / (groundY() * 0.85))
    if (labelAlpha > 0.05) {
      rCtx.save()
      rCtx.globalAlpha = labelAlpha
      rCtx.textAlign = 'center'
      rCtx.textBaseline = 'middle'
      rCtx.font = 'bold 12px system-ui, sans-serif'

      const label = `${review.emoji} ${review.text}`
      const labelW = rCtx.measureText(label).width + 14
      const labelH = 20
      const labelX = m.x
      const labelY = m.y - METEOR_R - 16

      // Dark pill background
      rCtx.fillStyle = 'rgba(0,0,0,0.75)'
      rCtx.beginPath()
      const pillR = labelH / 2
      rCtx.moveTo(labelX - labelW / 2 + pillR, labelY - pillR)
      rCtx.lineTo(labelX + labelW / 2 - pillR, labelY - pillR)
      rCtx.arc(labelX + labelW / 2 - pillR, labelY, pillR, -Math.PI / 2, Math.PI / 2)
      rCtx.lineTo(labelX - labelW / 2 + pillR, labelY + pillR)
      rCtx.arc(labelX - labelW / 2 + pillR, labelY, pillR, Math.PI / 2, -Math.PI / 2)
      rCtx.closePath()
      rCtx.fill()

      // White text on dark pill
      rCtx.fillStyle = '#ffffff'
      rCtx.fillText(label, labelX, labelY)
      rCtx.restore()
    }
  }
}

function drawImpacts(): void {
  if (!rCtx) return
  for (const imp of impacts) {
    const progress = imp.age / IMPACT_LIFETIME
    const alpha = 1 - progress

    // Crater
    rCtx.save()
    rCtx.globalAlpha = alpha * 0.5
    rCtx.fillStyle = '#3a2a1a'
    rCtx.beginPath()
    rCtx.ellipse(imp.x, imp.y, 16 + progress * 4, 6, 0, 0, Math.PI * 2)
    rCtx.fill()

    // Debris particles (first half of lifetime)
    if (progress < 0.5) {
      rCtx.globalAlpha = alpha * 0.8
      const particleCount = 5
      for (let i = 0; i < particleCount; i++) {
        const angle = (i / particleCount) * Math.PI + Math.PI
        const dist = progress * 40 + 8
        const px = imp.x + Math.cos(angle) * dist
        const py = imp.y + Math.sin(angle) * dist * 0.5 - progress * 20
        const size = 3 * (1 - progress * 2)
        rCtx.fillStyle = i % 2 === 0 ? '#6b4226' : '#8B6914'
        rCtx.fillRect(px - size / 2, py - size / 2, size, size)
      }
    }

    rCtx.restore()
  }
}

function drawMascot(): void {
  if (!rCtx) return
  const tilt = Math.min(Math.max(velY * -0.035, -0.45), 0.25)
  rCtx.save()
  rCtx.translate(mascotX, mascotY)
  rCtx.rotate(tilt)
  drawCharCircle(rCharIdx, 0, 0, MASCOT_R)
  rCtx.restore()
}

function drawHUD(): void {
  if (!rCtx || runnerState === 'selecting') return
  rCtx.save()

  // Score (top-right)
  rCtx.textAlign = 'right'
  rCtx.textBaseline = 'top'
  rCtx.font = 'bold 18px system-ui, sans-serif'
  rCtx.fillStyle = '#ffffff'
  rCtx.shadowColor = 'rgba(0,0,0,0.5)'
  rCtx.shadowBlur = 4
  rCtx.fillText(`${dodged} / ${WIN_COUNT}`, rW - 18, 14)

  // Danger meter (top-left)
  const tier = Math.min(Math.floor(difficultyT() * 3), 2)
  const labels = ['\u{1F7E2} Mild', '\u{1F7E1} Spicy', '\u{1F534} APOCALYPSE']
  rCtx.textAlign = 'left'
  rCtx.fillStyle = '#ffffff'
  rCtx.fillText(labels[tier], 18, 14)

  rCtx.restore()
}

// ─── Character circle ─────────────────────────────────────────────────────────

function drawCharCircle(charIdx: number, cx: number, cy: number, r: number): void {
  if (!rCtx) return
  rCtx.save()

  rCtx.shadowColor = 'rgba(0,0,0,0.3)'
  rCtx.shadowBlur = 8
  rCtx.shadowOffsetY = 2

  rCtx.beginPath()
  rCtx.arc(cx, cy, r, 0, Math.PI * 2)
  rCtx.fillStyle = '#ffffff'
  rCtx.fill()

  rCtx.shadowColor = 'transparent'
  rCtx.shadowBlur = 0
  rCtx.shadowOffsetY = 0

  rCtx.beginPath()
  rCtx.arc(cx, cy, r - 1, 0, Math.PI * 2)
  rCtx.clip()

  const img = rCharImgs[charIdx]
  const char = CHARACTERS[charIdx]

  if (img && img.complete && img.naturalWidth > 0) {
    try {
      const srcSize = Math.min(img.naturalWidth, img.naturalHeight)
      const srcX = (img.naturalWidth - srcSize) / 2
      rCtx.drawImage(img, srcX, 0, srcSize, srcSize, cx - r, cy - r, r * 2, r * 2)
    } catch {
      rCtx.fillStyle = CHAR_COLORS[charIdx]
      rCtx.fillRect(cx - r, cy - r, r * 2, r * 2)
      rCtx.fillStyle = '#fff'
      rCtx.font = `bold ${r}px system-ui, sans-serif`
      rCtx.textAlign = 'center'
      rCtx.textBaseline = 'middle'
      rCtx.fillText(char.name[0], cx, cy)
    }
  } else {
    rCtx.fillStyle = CHAR_COLORS[charIdx]
    rCtx.fillRect(cx - r, cy - r, r * 2, r * 2)
    rCtx.fillStyle = '#fff'
    rCtx.font = `bold ${r}px system-ui, sans-serif`
    rCtx.textAlign = 'center'
    rCtx.textBaseline = 'middle'
    rCtx.fillText(char.name[0], cx, cy)
  }

  rCtx.restore()
}

// ─── State overlays ───────────────────────────────────────────────────────────

function drawOverlay(): void {
  if (!rCtx) return
  if (runnerState === 'selecting') drawSelectScreen()
  else if (runnerState === 'dead') drawDeadScreen()
  else if (runnerState === 'win') drawWinScreen()
}

function drawSelectScreen(): void {
  if (!rCtx) return
  const cx = rW / 2
  const cy = rH / 2

  drawPanel(cx, cy, 460, 220)

  rCtx.save()
  rCtx.textAlign = 'center'
  rCtx.textBaseline = 'middle'

  rCtx.font = 'bold 24px system-ui, sans-serif'
  rCtx.fillStyle = '#e74c3c'
  rCtx.fillText('REVIEW APOCALYPSE', cx, cy - 88)

  rCtx.font = '13px system-ui, sans-serif'
  rCtx.fillStyle = '#666666'
  rCtx.fillText('Dodge the 1-star meteorites!', cx, cy - 64)
  rCtx.restore()

  const n = CHARACTERS.length
  const spacing = 72
  const totalW = (n - 1) * spacing
  const startX = cx - totalW / 2
  const charY = cy - 10

  for (let i = 0; i < n; i++) {
    const charCx = startX + i * spacing
    const isSelected = i === rCharIdx
    const r = isSelected ? 27 : 21

    drawCharCircle(i, charCx, charY, r)

    if (isSelected) {
      rCtx!.save()
      rCtx!.beginPath()
      rCtx!.arc(charCx, charY, r + 3, 0, Math.PI * 2)
      rCtx!.strokeStyle = '#e74c3c'
      rCtx!.lineWidth = 2.5
      rCtx!.stroke()
      rCtx!.restore()
    }

    rCtx!.save()
    rCtx!.textAlign = 'center'
    rCtx!.textBaseline = 'top'
    rCtx!.font = isSelected ? 'bold 11px system-ui, sans-serif' : '10px system-ui, sans-serif'
    rCtx!.fillStyle = isSelected ? '#e74c3c' : '#777777'
    rCtx!.fillText(CHARACTERS[i].name, charCx, charY + r + 5)
    rCtx!.restore()
  }

  rCtx!.save()
  rCtx!.textAlign = 'center'
  rCtx!.textBaseline = 'bottom'
  rCtx!.font = '12px system-ui, sans-serif'
  rCtx!.fillStyle = '#888888'
  rCtx!.fillText('\u2190 \u2192 to choose  \u00B7  WASD / Arrows to move  \u00B7  SPACE to jump  \u00B7  ESC to close', cx, cy + 102)
  rCtx!.restore()
}

function drawDeadScreen(): void {
  if (!rCtx) return
  drawPanel(rW / 2, rH / 2, 340, 130)

  rCtx.save()
  rCtx.textAlign = 'center'
  rCtx.textBaseline = 'middle'

  rCtx.font = 'bold 16px system-ui, sans-serif'
  rCtx.fillStyle = '#e74c3c'
  rCtx.fillText(deathMessage, rW / 2, rH / 2 - 36)

  rCtx.font = 'bold 24px system-ui, sans-serif'
  rCtx.fillStyle = '#222222'
  rCtx.fillText(`Dodged: ${dodged} / ${WIN_COUNT}`, rW / 2, rH / 2 + 2)

  rCtx.font = '12px system-ui, sans-serif'
  rCtx.fillStyle = '#666666'
  rCtx.fillText('SPACE to retry  \u00B7  ESC to quit', rW / 2, rH / 2 + 38)

  rCtx.restore()
}

function drawWinScreen(): void {
  if (!rCtx) return
  drawPanel(rW / 2, rH / 2, 380, 150)
  const top = rH / 2 - 75

  rCtx.save()
  rCtx.textAlign = 'center'
  rCtx.textBaseline = 'middle'

  rCtx.font = 'bold 20px system-ui, sans-serif'
  rCtx.fillStyle = '#27ae60'
  rCtx.fillText(winMessage, rW / 2, top + 26)

  rCtx.font = 'bold 17px system-ui, sans-serif'
  rCtx.fillStyle = '#222222'
  rCtx.fillText(`${WIN_COUNT} terrible reviews dodged!`, rW / 2, top + 58)

  const pct = Math.round(ratingFreq * 100)
  const verdict = pct < 20 ? 'Excellent ratings!' : pct < 40 ? 'Room to improve.' : 'Tough crowd out there.'
  rCtx.font = '12px system-ui, sans-serif'
  rCtx.fillStyle = '#666666'
  rCtx.fillText(`${pct}% of reviews were 1\u20132\u2605 \u2014 ${verdict}`, rW / 2, top + 88)

  rCtx.font = '12px system-ui, sans-serif'
  rCtx.fillStyle = '#888888'
  rCtx.fillText('SPACE to play again  \u00B7  ESC to return', rW / 2, top + 120)

  rCtx.restore()
}

function drawPanel(cx: number, cy: number, w: number, h: number): void {
  if (!rCtx) return
  const x = cx - w / 2
  const y = cy - h / 2
  const r = 10

  rCtx.save()
  rCtx.shadowColor = 'rgba(0,0,0,0.22)'
  rCtx.shadowBlur = 18
  rCtx.shadowOffsetY = 4
  rCtx.fillStyle = 'rgba(255,255,255,0.96)'
  rCtx.beginPath()
  rCtx.moveTo(x + r, y)
  rCtx.lineTo(x + w - r, y)
  rCtx.quadraticCurveTo(x + w, y, x + w, y + r)
  rCtx.lineTo(x + w, y + h - r)
  rCtx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  rCtx.lineTo(x + r, y + h)
  rCtx.quadraticCurveTo(x, y + h, x, y + h - r)
  rCtx.lineTo(x, y + r)
  rCtx.quadraticCurveTo(x, y, x + r, y)
  rCtx.closePath()
  rCtx.fill()
  rCtx.restore()
}

// ─── Input ────────────────────────────────────────────────────────────────────

function handleKeyDown(e: KeyboardEvent): void {
  if (e.code === 'Escape') { destroyRunnerGame(); return }

  keysDown.add(e.code)

  if (runnerState === 'selecting') {
    if (e.code === 'ArrowLeft') {
      e.preventDefault()
      rCharIdx = (rCharIdx - 1 + CHARACTERS.length) % CHARACTERS.length
    } else if (e.code === 'ArrowRight') {
      e.preventDefault()
      rCharIdx = (rCharIdx + 1) % CHARACTERS.length
    } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault()
      e.stopPropagation()
      mascotX = rW / 2
      mascotY = groundY() - MASCOT_R
      runnerState = 'playing'
    }
    return
  }

  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault()
    e.stopPropagation()
    if (runnerState === 'playing' && isOnGround) {
      velY = JUMP_VEL
      isOnGround = false
    } else if (runnerState === 'dead') {
      resetRunner()
    } else if (runnerState === 'win') {
      resetRunner()
    }
  }
}

function handleKeyUp(e: KeyboardEvent): void {
  keysDown.delete(e.code)
}

function resetRunner(): void {
  mascotX = rW / 2
  mascotY = groundY() - MASCOT_R
  velY = 0
  isOnGround = true
  dodged = 0
  meteorites = []
  groundObs = []
  impacts = []
  nextMeteorIn = METEOR_SPAWN_BASE
  nextGroundObsIn = GROUND_OBS_SPAWN_BASE
  keysDown.clear()
  screenShakeFrames = 0
  rLastTs = 0
  bgOffset = 0
  runnerState = 'selecting'
}
