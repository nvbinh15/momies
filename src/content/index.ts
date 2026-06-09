import type { ContentMessage, TourStep } from '../shared/types'
import { getTourById } from '../shared/tours'
import { getOverlayRoot } from './overlay'
import {
  flyTo,
  hideCursor,
  startFollowingMouse,
  stopFollowingMouse,
  updateFollowTarget,
} from './animated-cursor'
import { highlightElement, clearHighlight } from './highlighter'
import { showTooltipAnimated, hideTooltip, hideResponseTooltip } from './tooltip'
import { getPageContext, findElementById } from './dom-inspector'
import { navigateWithCursor } from './navigate-with-cursor'
import { openInlineChat, closeInlineChat } from './inline-chat'
import { initFlappyGame } from './flappy-game'
import { initRunnerGame } from './runner-game'

// Initialize overlay on load
getOverlayRoot()

console.log('[Momies] Content script loaded')

// Track raw mouse position for inline chat placement
let lastMouseX = window.innerWidth / 2
let lastMouseY = window.innerHeight / 2
const isMac = navigator.platform.toUpperCase().includes('MAC')

// Start the mascot — it follows the mouse from the moment the page loads
startFollowingMouse()

// Track mouse so the mascot can follow it
document.addEventListener('mousemove', (e) => {
  lastMouseX = e.clientX
  lastMouseY = e.clientY
  // Offset: mascot center appears to the upper-right of the OS cursor
  updateFollowTarget(e.clientX + 14, e.clientY - 28)
})

document.addEventListener(
  'keydown',
  (e) => {
    if (e.repeat || isEditableTarget(e.target)) return

    const isVoiceShortcut = isMac
      ? e.metaKey && e.shiftKey && e.code === 'KeyU'
      : e.altKey && e.code === 'KeyM'
    const isTextShortcut = isMac
      ? e.metaKey && e.shiftKey && e.code === 'KeyK'
      : e.altKey && e.code === 'KeyK'

    if (isVoiceShortcut) {
      e.preventDefault()
      openInlineChat(lastMouseX, lastMouseY, 'voice')
    } else if (isTextShortcut) {
      e.preventDefault()
      openInlineChat(lastMouseX, lastMouseY, 'text')
    }
  },
  true
)

document.addEventListener(
  'keydown',
  (e) => {
    if (
      e.code === 'Space' &&
      window.location.pathname.includes('/analytics') &&
      !isEditableTarget(e.target)
    ) {
      e.preventDefault()
      initFlappyGame()
    }
  },
  true // capture phase — intercept before page scroll handling
)

// Double-M on home dashboard → Review Apocalypse easter egg
let lastMTime = 0
document.addEventListener(
  'keydown',
  (e) => {
    if (
      e.code === 'KeyM' &&
      window.location.pathname.includes('/home') &&
      !isEditableTarget(e.target)
    ) {
      const now = Date.now()
      if (now - lastMTime < 500) {
        lastMTime = 0
        initRunnerGame()
      } else {
        lastMTime = now
      }
    }
  },
  true
)

// Tour execution state
let tourAborted = false

// Listen for messages from the service worker (forwarded from panel)
chrome.runtime.onMessage.addListener(
  (message: ContentMessage, _sender, sendResponse) => {
    handleMessage(message).then(sendResponse)
    return true // async response
  }
)

async function handleMessage(message: ContentMessage): Promise<unknown> {
  switch (message.type) {
    case 'POINT_AT': {
      const el = findElementById(message.target)
      if (!el) {
        return { error: `Element not found: ${message.target}` }
      }

      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
      await sleep(300)

      const rect = el.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2

      await flyTo(centerX, centerY - 24, 800)

      highlightElement(el, false)

      if (message.message) {
        await showTooltipAnimated(el, message.message, 15)
      }

      return { success: true }
    }

    case 'HIGHLIGHT': {
      const el = findElementById(message.target)
      if (!el) {
        return { error: `Element not found: ${message.target}` }
      }
      highlightElement(el, false)
      return { success: true }
    }

    case 'NAVIGATE': {
      // navigateWithCursor handles: fly cursor → pause → click → wait for page
      const success = await navigateWithCursor(message.target)
      return { success }
    }

    case 'FILL_FIELD': {
      const el = findElementById(message.target) as HTMLInputElement | null
      if (!el) return { error: `Element not found: ${message.target}` }
      stopFollowingMouse()
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      await sleep(300)
      const rect = el.getBoundingClientRect()
      await flyTo(rect.left + rect.width / 2, rect.top + rect.height / 2 - 16, 600)
      await sleep(150)
      el.focus()
      // Use React's internal value setter to bypass synthetic event system
      const nativeValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
      nativeValueSetter?.call(el, message.value)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      el.dispatchEvent(new Event('change', { bubbles: true }))
      return { success: true }
    }

    case 'CLEAR': {
      tourAborted = true
      closeInlineChat()
      clearHighlight()
      hideTooltip()
      hideResponseTooltip()
      hideCursor()
      setTimeout(() => startFollowingMouse(), 400)
      return { success: true }
    }

    case 'SHORTCUT_CHAT': {
      openInlineChat(lastMouseX, lastMouseY)
      return { success: true }
    }

    case 'GET_CONTEXT': {
      const context = getPageContext()
      return { success: true, data: context }
    }

    case 'START_TOUR': {
      const tour = getTourById(message.tourId)
      if (!tour) return { error: `Tour not found: ${message.tourId}` }
      executeTourSteps(tour.steps)
      return { success: true }
    }

    default:
      return { error: 'Unknown message type' }
  }
}

function isEditableTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null
  if (!element) return false

  return (
    element.tagName === 'INPUT' ||
    element.tagName === 'TEXTAREA' ||
    element.tagName === 'SELECT' ||
    element.isContentEditable
  )
}

/**
 * Execute all tour steps sequentially.
 * Each step: animate cursor to sidebar (if navigating) → navigate → fly to element → highlight → dwell.
 */
async function executeTourSteps(steps: TourStep[]): Promise<void> {
  tourAborted = false
  stopFollowingMouse()

  const DWELL_MS = 4000

  for (const step of steps) {
    if (tourAborted) break

    clearHighlight()
    hideTooltip()

    // navigateWithCursor handles cursor animation + click + page settle
    if (step.pageId && !tourAborted) {
      await navigateWithCursor(step.pageId)
    }

    if (tourAborted) break

    if (step.elementId) {
      const el = findElementById(step.elementId)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
        await sleep(350)

        if (tourAborted) break

        const rect = el.getBoundingClientRect()
        await flyTo(rect.left + rect.width / 2, rect.top + rect.height / 2 - 24, 800)

        if (tourAborted) break

        highlightElement(el, false)

        if (step.message) {
          await showTooltipAnimated(el, step.message, 22)
        }
      }
    }

    if (!tourAborted) {
      await sleep(DWELL_MS)
    }
  }

  clearHighlight()
  hideTooltip()
  startFollowingMouse()
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
