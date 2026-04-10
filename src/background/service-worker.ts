// Service worker: manages side panel lifecycle and routes messages between panel ↔ content script

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })

// Handle keyboard shortcuts
chrome.commands.onCommand.addListener(async (command) => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
  const tabId = tabs[0]?.id
  if (!tabId) return

  if (command === 'start-voice') {
    // Open the side panel — voice auto-starts when the panel mounts
    await chrome.sidePanel.open({ tabId })
  }

  if (command === 'inline-chat') {
    // Tell the content script to open the inline chat at the cursor
    chrome.tabs.sendMessage(tabId, { type: 'SHORTCUT_CHAT' }, () => {
      // Ignore errors (e.g. non-Momos tabs)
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
