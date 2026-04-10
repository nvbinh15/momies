import type { PageContext } from '../shared/types'
import { KNOWLEDGE_MAP } from '../shared/knowledge-map'

/**
 * Extract the current page context from the Momos DOM.
 */
export function getPageContext(): PageContext {
  const url = window.location.href
  const path = window.location.pathname

  // Determine current section from path
  let section = 'Home'
  if (path.includes('/reputation') || path.includes('/analytics/reviews')) {
    section = 'Care'
  } else if (path.includes('/customers') || path.includes('/campaigns') || path.includes('/analytics/marketing') || path.includes('/management/asset')) {
    section = 'Activate'
  } else if (path.includes('/management/listing')) {
    section = 'Locations'
  } else if (path.includes('/account/settings')) {
    section = 'Settings'
  }

  // Find active tab if present
  let activeTab: string | undefined
  const activeTabs = document.querySelectorAll('[role="tab"][aria-selected="true"], .ant-tabs-tab-active')
  if (activeTabs.length > 0) {
    activeTab = activeTabs[0]?.textContent?.trim()
  }

  // Extract breadcrumbs
  const breadcrumbs: string[] = []
  const header = document.querySelector('main h1, main h2, [class*="breadcrumb"]')
  if (header) {
    breadcrumbs.push(header.textContent?.trim() || '')
  }

  // Determine which knowledge map elements are visible
  const visibleElements: string[] = []
  for (const element of KNOWLEDGE_MAP) {
    if (element.pageUrl && !path.startsWith(element.pageUrl)) continue
    for (const selector of element.selectors) {
      try {
        const found = document.querySelector(selector)
        if (found) {
          visibleElements.push(element.id)
          break
        }
      } catch {
        // Invalid selector, skip
      }
    }
  }

  return { url, path, section, activeTab, breadcrumbs, visibleElements }
}

/**
 * Find a DOM element by its knowledge map ID.
 */
export function findElementById(elementId: string): HTMLElement | null {
  const entry = KNOWLEDGE_MAP.find((e) => e.id === elementId)
  if (!entry) return null

  for (const selector of entry.selectors) {
    try {
      // Try CSS selector first
      const el = document.querySelector(selector)
      if (el) return el as HTMLElement
    } catch {
      // Try XPath for text-content selectors
      try {
        const result = document.evaluate(
          selector,
          document,
          null,
          XPathResult.FIRST_ORDERED_NODE_TYPE,
          null
        )
        if (result.singleNodeValue) return result.singleNodeValue as HTMLElement
      } catch {
        // Skip invalid selectors
      }
    }
  }

  return null
}
