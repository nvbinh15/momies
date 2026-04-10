import { getOverlayRoot } from './overlay'
import { flyTo, startFollowingMouse, stopFollowingMouse } from './animated-cursor'
import logoSvg from '../assets/momos-logo.svg?raw'
import { highlightElement, clearHighlight } from './highlighter'
import { hideTooltip } from './tooltip'
import { navigateWithCursor } from './navigate-with-cursor'
import { findElementById } from './dom-inspector'

const SERVER_URL = 'http://localhost:3200'

let chatEl: HTMLDivElement | null = null
let isOpen = false
let abortCtrl: AbortController | null = null
let history: Array<{ role: 'user' | 'assistant'; content: string }> = []

export function openInlineChat(mouseX: number, mouseY: number): void {
  if (isOpen) {
    closeInlineChat()
    return
  }
  isOpen = true
  history = []

  // Position: below-right of cursor, clamped to viewport
  const W = 340
  const left = Math.min(mouseX + 8, window.innerWidth - W - 16)
  const top = mouseY + 16

  // Fly mascot to just above where the popup appears
  stopFollowingMouse()
  flyTo(left + W / 2, top - 32, 450)

  const root = getOverlayRoot()
  chatEl = document.createElement('div')
  chatEl.className = 'inline-chat'
  chatEl.style.cssText = `left:${left}px;top:${top}px;`
  chatEl.innerHTML = `
    <div class="ic-header">
      <div class="ic-logo">${logoSvg}</div>
      <span class="ic-title">Ask Momies</span>
      <span class="ic-hint">Alt+K to close</span>
      <button class="ic-close">✕</button>
    </div>
    <div class="ic-messages"></div>
    <div class="ic-input-row">
      <input class="ic-input" type="text" placeholder="Ask anything about this page…" autocomplete="off" spellcheck="false"/>
      <button class="ic-send" title="Send">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
        </svg>
      </button>
    </div>
  `
  root.appendChild(chatEl)

  // Animate in
  requestAnimationFrame(() => chatEl?.classList.add('ic-visible'))

  const input = chatEl.querySelector('.ic-input') as HTMLInputElement
  const sendBtn = chatEl.querySelector('.ic-send') as HTMLButtonElement
  const closeBtn = chatEl.querySelector('.ic-close') as HTMLButtonElement
  const messagesEl = chatEl.querySelector('.ic-messages') as HTMLDivElement

  setTimeout(() => input?.focus(), 80)

  closeBtn.addEventListener('click', closeInlineChat)

  const send = async () => {
    const text = input.value.trim()
    if (!text || sendBtn.disabled) return

    input.value = ''
    setInputBusy(true)

    // Add user bubble
    appendBubble(messagesEl, 'user', text)
    history.push({ role: 'user', content: text })

    // Add assistant bubble (will be filled by stream)
    const assistantBubble = appendBubble(messagesEl, 'assistant', '')
    assistantBubble.innerHTML = '<span class="ic-typing"><span></span><span></span><span></span></span>'
    scrollMessages(messagesEl)

    let accText = ''
    // Collect tool calls in order during stream; execute them sequentially after
    const pendingTools: Array<{ name: string; args: Record<string, unknown> }> = []

    try {
      abortCtrl = new AbortController()
      const resp = await fetch(`${SERVER_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history, pageContext: null }),
        signal: abortCtrl.signal,
      })

      if (!resp.ok || !resp.body) throw new Error(`${resp.status}`)

      const reader = resp.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let currentEvent = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('event: ')) {
            currentEvent = line.slice(7).trim()
          } else if (line.startsWith('data: ') && currentEvent) {
            try {
              const data = JSON.parse(line.slice(6)) as Record<string, unknown>
              if (currentEvent === 'text') {
                accText += data.chunk as string
                assistantBubble.textContent = accText
                scrollMessages(messagesEl)
              } else if (currentEvent === 'tool_call') {
                // Queue — do NOT execute yet; we run them sequentially after stream ends
                pendingTools.push({ name: data.name as string, args: data.args as Record<string, unknown> })
              } else if (currentEvent === 'done' && accText) {
                history.push({ role: 'assistant', content: accText })
              }
            } catch { /* skip */ }
            currentEvent = ''
          }
        }
      }

      // Execute all tool calls sequentially in the order they arrived
      for (const tc of pendingTools) {
        await executeToolCall(tc.name, tc.args)
        // Pause between steps so the user can follow along
        if (tc.name === 'navigate_to_page') {
          await sleep(600)
        } else if (tc.name === 'point_at_element' || tc.name === 'fill_field') {
          await sleep(900)
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        assistantBubble.textContent = accText || "Couldn't reach the server. Is it running?"
        assistantBubble.classList.add('ic-error')
      }
    } finally {
      abortCtrl = null
      setInputBusy(false)
      input.focus()
    }
  }

  sendBtn.addEventListener('click', send)
  input.addEventListener('keydown', (e: KeyboardEvent) => {
    e.stopPropagation()
    if (e.key === 'Enter' && !e.shiftKey) send()
  })

  // Escape closes
  const onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') closeInlineChat()
  }
  document.addEventListener('keydown', onKeydown)
  // Store cleanup reference
  ;(chatEl as HTMLDivElement & { _escCleanup?: () => void })._escCleanup = () =>
    document.removeEventListener('keydown', onKeydown)

  function setInputBusy(busy: boolean) {
    input.disabled = busy
    sendBtn.disabled = busy
  }
}

export function closeInlineChat(): void {
  abortCtrl?.abort()
  if (chatEl) {
    ;(chatEl as HTMLDivElement & { _escCleanup?: () => void })._escCleanup?.()
    chatEl.classList.remove('ic-visible')
    const el = chatEl
    setTimeout(() => el.parentNode?.removeChild(el), 220)
    chatEl = null
  }
  isOpen = false
  clearHighlight()
  hideTooltip()
  startFollowingMouse()
}

function appendBubble(
  container: HTMLDivElement,
  role: 'user' | 'assistant',
  text: string
): HTMLDivElement {
  const bubble = document.createElement('div')
  bubble.className = `ic-bubble ic-bubble-${role}`
  bubble.textContent = text
  container.appendChild(bubble)
  return bubble
}

function scrollMessages(container: HTMLDivElement): void {
  container.scrollTop = container.scrollHeight
}

async function executeToolCall(name: string, args: Record<string, unknown>): Promise<void> {
  switch (name) {
    case 'point_at_element': {
      const el = findElementById(args.element_id as string)
      if (el) {
        clearHighlight()
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        await sleep(300)
        const rect = el.getBoundingClientRect()
        await flyTo(rect.left + rect.width / 2, rect.top + rect.height / 2 - 24, 650)
        highlightElement(el, false)
      }
      break
    }
    case 'navigate_to_page':
      await navigateWithCursor(args.page_id as string)
      break
    case 'fill_field': {
      const el = findElementById(args.element_id as string) as HTMLInputElement | null
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        await sleep(300)
        const rect = el.getBoundingClientRect()
        await flyTo(rect.left + rect.width / 2, rect.top + rect.height / 2 - 16, 600)
        await sleep(150)
        el.focus()
        const nativeValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
        nativeValueSetter?.call(el, args.value as string)
        el.dispatchEvent(new Event('input', { bubbles: true }))
        el.dispatchEvent(new Event('change', { bubbles: true }))
      }
      break
    }
    case 'clear_highlights':
      clearHighlight()
      hideTooltip()
      break
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}
