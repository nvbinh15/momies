import type { ContentMessage, ContentResponse } from './types'

/**
 * Send a message from the panel to the content script via the service worker.
 */
export async function sendToContent(message: ContentMessage): Promise<ContentResponse> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        resolve({ error: chrome.runtime.lastError.message || 'Message failed' })
      } else {
        resolve(response || { success: true })
      }
    })
  })
}
