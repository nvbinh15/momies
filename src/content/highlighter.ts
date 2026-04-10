import { getOverlayRoot, removeElement } from './overlay'

let highlightEl: HTMLDivElement | null = null
let backdropEl: HTMLDivElement | null = null

/**
 * Show a pulsing highlight ring around a DOM element.
 * Auto-scrolls the element into view.
 */
export function highlightElement(target: HTMLElement, showBackdrop = true): void {
  clearHighlight()

  // Scroll into view
  target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })

  // Wait for scroll to settle
  setTimeout(() => {
    const rect = target.getBoundingClientRect()
    const padding = 6
    const root = getOverlayRoot()

    // Optional backdrop
    if (showBackdrop) {
      backdropEl = document.createElement('div')
      backdropEl.className = 'onboarder-backdrop'
      root.appendChild(backdropEl)
      requestAnimationFrame(() => {
        if (backdropEl) backdropEl.classList.add('visible')
      })
    }

    // Highlight ring
    highlightEl = document.createElement('div')
    highlightEl.className = 'onboarder-highlight'
    highlightEl.style.left = `${rect.left - padding}px`
    highlightEl.style.top = `${rect.top - padding}px`
    highlightEl.style.width = `${rect.width + padding * 2}px`
    highlightEl.style.height = `${rect.height + padding * 2}px`
    root.appendChild(highlightEl)
  }, 300)
}

/**
 * Update highlight position (e.g., after scroll/resize).
 */
export function updateHighlightPosition(target: HTMLElement): void {
  if (!highlightEl) return
  const rect = target.getBoundingClientRect()
  const padding = 6
  highlightEl.style.left = `${rect.left - padding}px`
  highlightEl.style.top = `${rect.top - padding}px`
  highlightEl.style.width = `${rect.width + padding * 2}px`
  highlightEl.style.height = `${rect.height + padding * 2}px`
}

/**
 * Remove highlight and backdrop.
 */
export function clearHighlight(): void {
  if (backdropEl) {
    backdropEl.classList.remove('visible')
    const el = backdropEl
    setTimeout(() => removeElement(el), 300)
    backdropEl = null
  }
  removeElement(highlightEl)
  highlightEl = null
}

/**
 * Get the center coordinates of the current highlight.
 */
export function getHighlightCenter(): { x: number; y: number } | null {
  if (!highlightEl) return null
  const left = parseFloat(highlightEl.style.left)
  const top = parseFloat(highlightEl.style.top)
  const width = parseFloat(highlightEl.style.width)
  const height = parseFloat(highlightEl.style.height)
  return { x: left + width / 2, y: top + height / 2 }
}
