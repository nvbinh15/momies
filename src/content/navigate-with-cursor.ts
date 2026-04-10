import { findElementById } from './dom-inspector'
import { flyTo, stopFollowingMouse } from './animated-cursor'
import { navigateToPage } from './navigator'

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

/**
 * Fly the mascot cursor to the sidebar element, pause briefly so the user
 * sees the click is about to happen, then navigate. Used by every code path
 * that needs animated navigation: index.ts handlers, tour steps, inline chat.
 */
export async function navigateWithCursor(pageId: string): Promise<boolean> {
  const navEl = findElementById(pageId)
  if (navEl) {
    stopFollowingMouse()
    navEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
    await sleep(250)
    const rect = navEl.getBoundingClientRect()
    await flyTo(rect.left + rect.width / 2, rect.top + rect.height / 2, 700)
    await sleep(180) // user sees cursor land on sidebar item before click
  }
  const success = await navigateToPage(pageId)
  await sleep(700) // page content settles after SPA navigation
  return success
}
