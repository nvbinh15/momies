import { findElementById } from './dom-inspector'

/**
 * Navigate to a page by clicking the corresponding sidebar element.
 * Returns a promise that resolves when the new page has loaded.
 */
export function navigateToPage(pageId: string): Promise<boolean> {
  return new Promise((resolve) => {
    const el = findElementById(pageId)
    if (!el) {
      console.warn(`[Onboarder] Element not found for navigation: ${pageId}`)
      resolve(false)
      return
    }

    // Find the nearest clickable element (link or button)
    const clickable = el.closest('a') || el.closest('button') || el
    // Dispatch mousedown first — required for Ant Design components (Select, etc.)
    // which trigger open/close on mousedown, not click
    clickable.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, view: window }))
    clickable.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, view: window }))
    clickable.click()

    // Wait for navigation to settle
    const observer = new MutationObserver((_mutations, obs) => {
      // Debounce: wait for DOM to stabilize
      clearTimeout(timeout)
      timeout = setTimeout(() => {
        obs.disconnect()
        resolve(true)
      }, 500)
    })

    let timeout = setTimeout(() => {
      observer.disconnect()
      resolve(true)
    }, 3000)

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    })
  })
}
