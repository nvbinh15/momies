import { getOverlayRoot, removeElement } from './overlay'
import logoSvg from '../assets/momos-logo.svg?raw'

let cursorEl: HTMLDivElement | null = null
let animationFrame: number | null = null

// Mouse-following state
let followTargetX = window.innerWidth / 2
let followTargetY = window.innerHeight / 2
let followCurrentX = window.innerWidth / 2
let followCurrentY = window.innerHeight / 2
let isFollowingMouse = false
let isFlying = false
let followRaf: number | null = null

// Momos red dumpling logo in a circular white badge
const MASCOT_HTML = `<div class="mascot-badge">${logoSvg}</div>`

function ensureCursor(): HTMLDivElement {
  if (cursorEl) return cursorEl

  const root = getOverlayRoot()
  cursorEl = document.createElement('div')
  cursorEl.className = 'onboarder-cursor'
  cursorEl.innerHTML = MASCOT_HTML
  root.appendChild(cursorEl)
  return cursorEl
}

/**
 * Quadratic bezier point interpolation
 */
function bezierPoint(
  t: number,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number]
): [number, number] {
  const u = 1 - t
  return [
    u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
    u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
  ]
}

/**
 * Ease-out cubic
 */
function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

function setPosition(x: number, y: number): void {
  if (!cursorEl) return
  cursorEl.style.left = `${x}px`
  cursorEl.style.top = `${y}px`
}

/**
 * Smooth mouse-following loop using lerp
 */
function followLoop(): void {
  if (!isFollowingMouse || isFlying) {
    followRaf = null
    return
  }

  const dx = followTargetX - followCurrentX
  const dy = followTargetY - followCurrentY

  followCurrentX += dx * 0.14
  followCurrentY += dy * 0.14

  setPosition(followCurrentX, followCurrentY)

  followRaf = requestAnimationFrame(followLoop)
}

/**
 * Update the mouse target position (called from mousemove listener)
 */
export function updateFollowTarget(x: number, y: number): void {
  followTargetX = x
  followTargetY = y
  if (isFollowingMouse && !isFlying && !followRaf) {
    followRaf = requestAnimationFrame(followLoop)
  }
}

/**
 * Show the mascot and start following the mouse
 */
export function startFollowingMouse(): void {
  const cursor = ensureCursor()
  cursor.style.opacity = '1'
  cursor.classList.add('idle')
  isFollowingMouse = true
  if (!followRaf && !isFlying) {
    followRaf = requestAnimationFrame(followLoop)
  }
}

/**
 * Stop mouse following (keeps mascot visible at current position)
 */
export function stopFollowingMouse(): void {
  isFollowingMouse = false
  if (followRaf) {
    cancelAnimationFrame(followRaf)
    followRaf = null
  }
}

/**
 * Fly the mascot from its current position to a target along a bezier arc.
 * Pauses mouse-following during flight; resumes after.
 */
export function flyTo(
  targetX: number,
  targetY: number,
  durationMs = 800
): Promise<void> {
  return new Promise((resolve) => {
    if (animationFrame) {
      cancelAnimationFrame(animationFrame)
      animationFrame = null
    }
    isFlying = true
    if (followRaf) {
      cancelAnimationFrame(followRaf)
      followRaf = null
    }

    const cursor = ensureCursor()
    cursor.classList.remove('idle')
    cursor.style.opacity = '1'

    const start: [number, number] = [followCurrentX, followCurrentY]
    const end: [number, number] = [targetX, targetY]

    const midX = (start[0] + end[0]) / 2
    const midY = (start[1] + end[1]) / 2
    const dx = end[0] - start[0]
    const dy = end[1] - start[1]
    const dist = Math.sqrt(dx * dx + dy * dy)
    const arcHeight = Math.min(dist * 0.3, 100)
    const perpX = dist > 0 ? -dy / dist : 0
    const perpY = dist > 0 ? dx / dist : 1
    const control: [number, number] = [
      midX + perpX * arcHeight,
      midY + perpY * arcHeight,
    ]

    const startTime = performance.now()

    function animate(now: number) {
      const elapsed = now - startTime
      const rawT = Math.min(elapsed / durationMs, 1)
      const t = easeOutCubic(rawT)

      const [x, y] = bezierPoint(t, start, control, end)
      setPosition(x, y)

      if (rawT < 1) {
        animationFrame = requestAnimationFrame(animate)
      } else {
        followCurrentX = targetX
        followCurrentY = targetY
        cursor.style.transform = 'scale(1.2)'
        setTimeout(() => {
          if (cursor) {
            cursor.style.transform = 'scale(1)'
            cursor.classList.add('idle')
          }
        }, 160)
        animationFrame = null
        isFlying = false
        if (isFollowingMouse && !followRaf) {
          followRaf = requestAnimationFrame(followLoop)
        }
        resolve()
      }
    }

    animationFrame = requestAnimationFrame(animate)
  })
}

export function hideCursor(): void {
  if (cursorEl) {
    cursorEl.style.opacity = '0'
  }
}

/**
 * Set the mascot badge visual state for voice mode.
 */
export function setMascotState(state: 'idle' | 'listening' | 'speaking'): void {
  const cursor = ensureCursor()
  const badge = cursor.querySelector('.mascot-badge') as HTMLElement | null
  if (!badge) return
  badge.classList.remove('mascot-listening', 'mascot-speaking')
  if (state === 'listening') badge.classList.add('mascot-listening')
  else if (state === 'speaking') badge.classList.add('mascot-speaking')
}

/**
 * Get the mascot's current viewport position.
 */
export function getMascotPosition(): { x: number; y: number } {
  return { x: followCurrentX, y: followCurrentY }
}

export function destroyCursor(): void {
  if (animationFrame) {
    cancelAnimationFrame(animationFrame)
    animationFrame = null
  }
  if (followRaf) {
    cancelAnimationFrame(followRaf)
    followRaf = null
  }
  isFollowingMouse = false
  isFlying = false
  removeElement(cursorEl as unknown as HTMLElement)
  cursorEl = null
}
