import { getOverlayRoot, removeElement } from './overlay'
import { getMascotPosition } from './animated-cursor'

let tooltipEl: HTMLDivElement | null = null
let responseTooltipEl: HTMLDivElement | null = null
let followRaf: number | null = null
let thinkingLabelTimer: ReturnType<typeof setInterval> | null = null

const THINKING_LABELS = [
  'Thinking',
  'Momomizing',
  'Steaming dumplings',
  'Pleating',
  'Simmering',
  'Marinating',
  'Whisking',
  'Plating',
  'Saucing',
  'Garnishing',
  'Tasting',
  'Reviewing',
  'Seasoning',
  'Kneading',
]

function pickNextLabel(current: string | null): string {
  if (THINKING_LABELS.length <= 1) return THINKING_LABELS[0]
  let next = current
  while (next === current) {
    next = THINKING_LABELS[Math.floor(Math.random() * THINKING_LABELS.length)]
  }
  return next
}

function startThinkingLabelCycle(): void {
  stopThinkingLabelCycle()
  thinkingLabelTimer = setInterval(() => {
    const labelEl = responseTooltipEl?.querySelector('.thinking-label') as HTMLElement | null
    if (!labelEl) return
    labelEl.classList.add('fading')
    setTimeout(() => {
      if (!labelEl.isConnected) return
      labelEl.textContent = pickNextLabel(labelEl.textContent)
      labelEl.classList.remove('fading')
    }, 250)
  }, 30000)
}

function stopThinkingLabelCycle(): void {
  if (thinkingLabelTimer !== null) {
    clearInterval(thinkingLabelTimer)
    thinkingLabelTimer = null
  }
}

function stopFollowingCursor(): void {
  if (followRaf !== null) {
    cancelAnimationFrame(followRaf)
    followRaf = null
  }
}

function startFollowingCursor(): void {
  stopFollowingCursor()
  const loop = () => {
    if (!responseTooltipEl || !responseTooltipEl.classList.contains('thinking')) {
      followRaf = null
      return
    }
    const { x, y } = getMascotPosition()
    // Mascot is a 44x44 badge; place pill just below and slightly right of the badge center
    const rect = responseTooltipEl.getBoundingClientRect()
    const offsetX = 26
    const offsetY = 28
    let left = x + offsetX
    let top = y + offsetY
    const maxLeft = window.innerWidth - rect.width - 12
    if (left > maxLeft) left = maxLeft
    if (left < 12) left = 12
    const maxTop = window.innerHeight - rect.height - 12
    if (top > maxTop) top = maxTop
    if (top < 12) top = 12
    responseTooltipEl.style.left = `${left}px`
    responseTooltipEl.style.top = `${top}px`
    responseTooltipEl.style.transform = ''
    followRaf = requestAnimationFrame(loop)
  }
  followRaf = requestAnimationFrame(loop)
}

/**
 * Show a tooltip near a target element.
 */
export function showTooltip(target: HTMLElement, text: string): void {
  hideTooltip()

  const rect = target.getBoundingClientRect()
  const root = getOverlayRoot()

  tooltipEl = document.createElement('div')
  tooltipEl.className = 'onboarder-tooltip'
  tooltipEl.textContent = text

  // Position below the element by default
  const tooltipTop = rect.bottom + 12
  let tooltipLeft = rect.left

  // Clamp to viewport
  const maxLeft = window.innerWidth - 340
  if (tooltipLeft > maxLeft) tooltipLeft = maxLeft
  if (tooltipLeft < 10) tooltipLeft = 10

  // If too close to bottom, show above
  if (tooltipTop + 100 > window.innerHeight) {
    tooltipEl.style.top = `${rect.top - 12}px`
    tooltipEl.style.transform = 'translateY(-100%)'
  } else {
    tooltipEl.style.top = `${tooltipTop}px`
  }
  tooltipEl.style.left = `${tooltipLeft}px`

  root.appendChild(tooltipEl)

  requestAnimationFrame(() => {
    if (tooltipEl) tooltipEl.classList.add('visible')
  })
}

/**
 * Animate text appearing character by character.
 */
export function showTooltipAnimated(
  target: HTMLElement,
  text: string,
  charDelayMs = 20
): Promise<void> {
  return new Promise((resolve) => {
    showTooltip(target, '')
    if (!tooltipEl) {
      resolve()
      return
    }

    let i = 0
    const interval = setInterval(() => {
      if (!tooltipEl || i >= text.length) {
        clearInterval(interval)
        resolve()
        return
      }
      tooltipEl.textContent = text.slice(0, ++i)
    }, charDelayMs)
  })
}

export function hideTooltip(): void {
  if (tooltipEl) {
    tooltipEl.classList.remove('visible')
    const el = tooltipEl
    setTimeout(() => removeElement(el), 300)
    tooltipEl = null
  }
}

/**
 * Show a response tooltip at arbitrary viewport coordinates.
 * Independent from the element-targeted tooltip so both can coexist.
 */
export function showResponseTooltip(x: number, y: number, text: string): void {
  hideResponseTooltip()

  const root = getOverlayRoot()
  responseTooltipEl = document.createElement('div')
  responseTooltipEl.className = 'onboarder-tooltip response'
  const isThinking = text === '…' || text === '...'
  if (isThinking) {
    responseTooltipEl.classList.add('thinking')
    const firstLabel = pickNextLabel(null)
    responseTooltipEl.innerHTML = `<span class="thinking-label">${firstLabel}</span><span class="thinking-dots"><span></span><span></span><span></span></span>`
  } else {
    responseTooltipEl.textContent = text
  }

  const tooltipTop = y + 12
  let tooltipLeft = x

  const maxLeft = window.innerWidth - 400
  if (tooltipLeft > maxLeft) tooltipLeft = maxLeft
  if (tooltipLeft < 10) tooltipLeft = 10

  if (tooltipTop + 120 > window.innerHeight) {
    responseTooltipEl.style.top = `${y - 12}px`
    responseTooltipEl.style.transform = 'translateY(-100%)'
  } else {
    responseTooltipEl.style.top = `${tooltipTop}px`
  }
  responseTooltipEl.style.left = `${tooltipLeft}px`

  root.appendChild(responseTooltipEl)

  requestAnimationFrame(() => {
    if (responseTooltipEl) responseTooltipEl.classList.add('visible')
  })

  if (isThinking) {
    startFollowingCursor()
    startThinkingLabelCycle()
  }
}

/**
 * Update the text of the response tooltip (used during streaming).
 */
export function updateResponseTooltipText(text: string): void {
  if (responseTooltipEl) {
    stopFollowingCursor()
    stopThinkingLabelCycle()
    responseTooltipEl.classList.remove('thinking')
    responseTooltipEl.textContent = text
  }
}

/**
 * Hide and remove the response tooltip.
 */
export function hideResponseTooltip(): void {
  stopFollowingCursor()
  stopThinkingLabelCycle()
  if (responseTooltipEl) {
    responseTooltipEl.classList.remove('visible')
    const el = responseTooltipEl
    setTimeout(() => removeElement(el), 300)
    responseTooltipEl = null
  }
}
