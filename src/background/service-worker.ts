// Service worker: manages side panel lifecycle and routes messages between panel ↔ content script

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })

// Handle keyboard shortcuts
console.log('[Momies] Service worker loaded, registering command listener')
chrome.commands.onCommand.addListener((command, tab) => {
  console.log('[Momies] Command received:', command, 'tab:', tab?.id)
  if (!tab?.id) return

  if (command === 'inline-chat') {
    chrome.tabs.sendMessage(tab.id, { type: 'SHORTCUT_CHAT' }, () => {
      void chrome.runtime.lastError
    })
  }
})

// Route messages between side panel and content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const { type } = message

  // Messages from panel → content script (forwarded to active tab)
  if (
    type === 'POINT_AT' ||
    type === 'HIGHLIGHT' ||
    type === 'NAVIGATE' ||
    type === 'CLEAR' ||
    type === 'START_TOUR' ||
    type === 'GET_CONTEXT'
  ) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs[0]?.id
      if (!tabId) {
        sendResponse({ error: 'No active tab' })
        return
      }
      chrome.tabs.sendMessage(tabId, message, (response) => {
        sendResponse(response)
      })
    })
    return true // keep channel open for async response
  }

  return false
})
