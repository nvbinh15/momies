import { getOverlayRoot, removeElement } from './overlay'

let tooltipEl: HTMLDivElement | null = null
let responseTooltipEl: HTMLDivElement | null = null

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
  responseTooltipEl.textContent = text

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
}

/**
 * Update the text of the response tooltip (used during streaming).
 */
export function updateResponseTooltipText(text: string): void {
  if (responseTooltipEl) {
    responseTooltipEl.textContent = text
  }
}

/**
 * Hide and remove the response tooltip.
 */
export function hideResponseTooltip(): void {
  if (responseTooltipEl) {
    responseTooltipEl.classList.remove('visible')
    const el = responseTooltipEl
    setTimeout(() => removeElement(el), 300)
    responseTooltipEl = null
  }
}
