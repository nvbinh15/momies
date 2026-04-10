import { getOverlayRoot, removeElement } from './overlay'

let tooltipEl: HTMLDivElement | null = null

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
