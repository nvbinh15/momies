import { Conversation } from '@elevenlabs/client'
import { getOverlayRoot } from './overlay'
import { flyTo, startFollowingMouse, stopFollowingMouse, setMascotState, getMascotPosition } from './animated-cursor'
import { highlightElement, clearHighlight } from './highlighter'
import { showTooltipAnimated, hideTooltip, showResponseTooltip, updateResponseTooltipText, hideResponseTooltip } from './tooltip'
import { navigateWithCursor } from './navigate-with-cursor'
import { findElementById, getPageContext } from './dom-inspector'

const SERVER_URL = 'http://localhost:3200'
const AGENT_ID = import.meta.env.VITE_AGENT_ID || ''

type InlineChatMode = 'text' | 'voice'
type VoiceSession = Awaited<ReturnType<typeof Conversation.startSession>>

let spotlightEl: HTMLDivElement | null = null
let isOpen = false
let abortCtrl: AbortController | null = null
let history: Array<{ role: 'user' | 'assistant'; content: string }> = []
let currentMode: InlineChatMode = 'text'
let voiceSession: VoiceSession | null = null
let voiceSessionNonce = 0

export function openInlineChat(mouseX: number, mouseY: number, mode: InlineChatMode = 'text'): void {
  if (isOpen) {
    if (currentMode === mode) {
      closeInlineChat()
      return
    }
    destroyInlineChat(false)
  }
  isOpen = true
  currentMode = mode
  history = []

  stopFollowingMouse()

  if (mode === 'voice') {
    startVoiceMode()
  } else {
    startTextMode(mouseX, mouseY)
  }

  // Escape closes
  const onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') closeInlineChat()
  }
  document.addEventListener('keydown', onKeydown)
  escCleanup = () => document.removeEventListener('keydown', onKeydown)
}

let escCleanup: (() => void) | null = null

/* ── Text mode ── */

function startTextMode(mouseX: number, mouseY: number): void {
  const W = 360
  const left = Math.min(mouseX - W / 2, window.innerWidth - W - 16)
  const clampedLeft = Math.max(left, 16)
  const top = mouseY + 16

  // Fly mascot to just above the input
  flyTo(clampedLeft + W / 2, top - 32, 450)

  const root = getOverlayRoot()
  spotlightEl = document.createElement('div')
  spotlightEl.className = 'spotlight-input'
  spotlightEl.style.cssText = `left:${clampedLeft}px;top:${top}px;`
  spotlightEl.innerHTML = `
    <input type="text" placeholder="Ask anything about this page…" autocomplete="off" spellcheck="false"/>
    <span class="spotlight-hint">Esc</span>
  `
  root.appendChild(spotlightEl)

  requestAnimationFrame(() => spotlightEl?.classList.add('visible'))

  const input = spotlightEl.querySelector('input') as HTMLInputElement
  setTimeout(() => input?.focus(), 80)

  input.addEventListener('keydown', (e: KeyboardEvent) => {
    e.stopPropagation()
    if (e.key === 'Enter' && !e.shiftKey) {
      void sendTextMessage(input, clampedLeft, top)
    }
  })
}

async function sendTextMessage(input: HTMLInputElement, tooltipX: number, tooltipY: number): Promise<void> {
  const text = input.value.trim()
  if (!text || input.disabled) return

  input.value = ''
  input.disabled = true
  input.placeholder = 'Thinking…'
  spotlightEl?.classList.add('thinking')

  history.push({ role: 'user', content: text })

  // Show response tooltip below the input
  const responseY = tooltipY + 48
  showResponseTooltip(tooltipX, responseY, '…')

  let accText = ''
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
              // Don't update the tooltip yet — the server often streams the final
              // summary before the client has played the tool animations. We show
              // accText after the tool loop below.
            } else if (currentEvent === 'tool_call') {
              pendingTools.push({ name: data.name as string, args: data.args as Record<string, unknown> })
            } else if (currentEvent === 'done' && accText) {
              history.push({ role: 'assistant', content: accText })
            }
          } catch { /* skip */ }
          currentEvent = ''
        }
      }
    }

    // Execute tool calls sequentially
    for (const tc of pendingTools) {
      await executeToolCall(tc.name, tc.args)
      if (tc.name === 'navigate_to_page') {
        await sleep(600)
      } else if (tc.name === 'point_at_element' || tc.name === 'fill_field') {
        await sleep(900)
      }
    }

    // Now that the demonstration is complete, reveal the final summary text.
    if (accText) {
      updateResponseTooltipText(accText)
    } else {
      hideResponseTooltip()
    }
  } catch (err) {
    if ((err as Error).name !== 'AbortError') {
      updateResponseTooltipText(accText || "Couldn't reach the server. Is it running?")
    }
  } finally {
    abortCtrl = null
    if (input && spotlightEl) {
      input.disabled = false
      input.placeholder = 'Ask anything about this page…'
      spotlightEl.classList.remove('thinking')
      input.focus()
    }
  }
}

/* ── Voice mode ── */

function startVoiceMode(): void {
  setMascotState('listening')
  void startVoiceSession()
}

async function startVoiceSession(): Promise<void> {
  const nonce = ++voiceSessionNonce

  try {
    await navigator.mediaDevices.getUserMedia({ audio: true })

    let connectionConfig: { agentId: string } | { signedUrl: string }

    try {
      const res = await fetch(`${SERVER_URL}/api/signed-url`)
      if (res.ok) {
        const { signedUrl } = await res.json() as { signedUrl: string }
        connectionConfig = { signedUrl }
      } else {
        connectionConfig = { agentId: AGENT_ID }
      }
    } catch {
      connectionConfig = { agentId: AGENT_ID }
    }

    const conversation = await Conversation.startSession({
      ...connectionConfig,
      clientTools: {
        point_at_element: async (params: Record<string, unknown>) => {
          await executeToolCall('point_at_element', params)
          return `Pointed at ${params.element_id as string}`
        },
        highlight_element: async (params: Record<string, unknown>) => {
          await executeToolCall('highlight_element', params)
          return `Highlighted ${params.element_id as string}`
        },
        navigate_to_page: async (params: Record<string, unknown>) => {
          await executeToolCall('navigate_to_page', params)
          return `Navigated to ${params.page_id as string}`
        },
        get_page_context: async () => JSON.stringify(getPageContext()),
        fill_field: async (params: Record<string, unknown>) => {
          await executeToolCall('fill_field', params)
          return `Filled ${params.element_id as string}`
        },
        clear_highlights: async () => {
          await executeToolCall('clear_highlights', {})
          return 'Cleared highlights'
        },
      },
      onConnect: () => {
        if (nonce !== voiceSessionNonce) return
        setMascotState('listening')
      },
      onDisconnect: () => {
        if (nonce !== voiceSessionNonce) return
        voiceSession = null
        setMascotState('idle')
      },
      onError: (error: unknown) => {
        if (nonce !== voiceSessionNonce) return
        console.error('[Momies] Inline voice error:', error)
        voiceSession = null
        setMascotState('idle')
        const pos = getMascotPosition()
        showResponseTooltip(pos.x, pos.y + 30, 'Voice mode failed to start. Check the dev server and ElevenLabs config.')
      },
      onModeChange: (mode) => {
        if (nonce !== voiceSessionNonce) return
        setMascotState(mode.mode === 'speaking' ? 'speaking' : 'listening')
      },
      onMessage: (message) => {
        if (nonce !== voiceSessionNonce || !message.message) return
        if (message.source !== 'user') {
          const pos = getMascotPosition()
          showResponseTooltip(pos.x - 40, pos.y + 30, message.message)
        }
      },
    })

    if (nonce !== voiceSessionNonce) {
      await conversation.endSession()
      return
    }

    voiceSession = conversation
    setMascotState('listening')
  } catch (error) {
    if (nonce !== voiceSessionNonce) return
    console.error('[Momies] Failed to start inline voice:', error)
    voiceSession = null
    setMascotState('idle')
    const pos = getMascotPosition()
    showResponseTooltip(pos.x, pos.y + 30, 'Microphone access or voice connection failed.')
  }
}

/* ── Shared ── */

export function closeInlineChat(): void {
  destroyInlineChat(true)
}

function destroyInlineChat(restoreMascot: boolean): void {
  abortCtrl?.abort()
  abortCtrl = null
  stopVoiceSession()
  hideResponseTooltip()
  if (spotlightEl) {
    spotlightEl.classList.remove('visible')
    spotlightEl.remove()
    spotlightEl = null
  }
  escCleanup?.()
  escCleanup = null
  isOpen = false
  currentMode = 'text'
  clearHighlight()
  hideTooltip()
  setMascotState('idle')
  if (restoreMascot) {
    startFollowingMouse()
  }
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
        if (typeof args.message === 'string' && args.message.trim()) {
          hideResponseTooltip()
          await showTooltipAnimated(el, args.message, 15)
        }
      }
      break
    }
    case 'highlight_element': {
      const el = findElementById(args.element_id as string)
      if (el) {
        clearHighlight()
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

function stopVoiceSession(): void {
  voiceSessionNonce += 1
  const session = voiceSession
  voiceSession = null
  setMascotState('idle')
  if (session) {
    void session.endSession()
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}
