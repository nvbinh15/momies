import { useState, useCallback, useRef } from 'react'
import { sendToContent } from '../../shared/messages'
import type { TranscriptEntry } from '../../shared/types'

const SERVER_URL = 'http://localhost:3200'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

interface UseTextChatOptions {
  onTranscriptUpdate: (entry: TranscriptEntry) => void
}

export function useTextChat({ onTranscriptUpdate }: UseTextChatOptions) {
  const [isLoading, setIsLoading] = useState(false)
  const historyRef = useRef<ChatMessage[]>([])
  const abortRef = useRef<AbortController | null>(null)

  const sendMessage = useCallback(async (text: string) => {
    if (isLoading) return

    // Add user message to history and transcript
    const userMsg: ChatMessage = { role: 'user', content: text }
    historyRef.current = [...historyRef.current, userMsg]
    onTranscriptUpdate({ role: 'user', text, timestamp: Date.now() })

    setIsLoading(true)
    abortRef.current = new AbortController()

    // Fetch page context from content script before sending
    let pageContext: unknown = null
    try {
      const ctxResult = await sendToContent({ type: 'GET_CONTEXT' })
      if ('data' in ctxResult) pageContext = ctxResult.data
    } catch {
      // ignore - context is optional
    }

    try {
      const response = await fetch(`${SERVER_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyRef.current,
          pageContext,
        }),
        signal: abortRef.current.signal,
      })

      if (!response.ok || !response.body) {
        throw new Error(`Server error: ${response.status}`)
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let accText = ''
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
              const data = JSON.parse(line.slice(6))

              if (currentEvent === 'text') {
                accText += data.chunk
                // Stream text into the last assistant message in transcript
                onTranscriptUpdate({
                  role: 'assistant',
                  text: accText,
                  timestamp: Date.now(),
                  isStreaming: true,
                })
              } else if (currentEvent === 'tool_call') {
                // Execute the tool action on the content script
                executeToolCall(data.name, data.args)
              } else if (currentEvent === 'done') {
                // Finalize the assistant message in history
                if (accText) {
                  historyRef.current = [
                    ...historyRef.current,
                    { role: 'assistant', content: accText },
                  ]
                  // Emit final (non-streaming) entry to replace the streaming one
                  onTranscriptUpdate({
                    role: 'assistant',
                    text: accText,
                    timestamp: Date.now(),
                    isStreaming: false,
                  })
                }
              } else if (currentEvent === 'error') {
                onTranscriptUpdate({
                  role: 'assistant',
                  text: `Error: ${data.message}`,
                  timestamp: Date.now(),
                })
              }
            } catch {
              // Skip malformed JSON
            }
            currentEvent = ''
          }
        }
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        onTranscriptUpdate({
          role: 'assistant',
          text: 'Sorry, I couldn\'t connect to the server. Make sure the dev server is running.',
          timestamp: Date.now(),
        })
      }
    } finally {
      setIsLoading(false)
      abortRef.current = null
    }
  }, [isLoading, onTranscriptUpdate])

  const cancel = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  return { sendMessage, isLoading, cancel }
}

async function executeToolCall(name: string, args: Record<string, unknown>) {
  switch (name) {
    case 'point_at_element':
      await sendToContent({
        type: 'POINT_AT',
        target: args.element_id as string,
        message: args.message as string | undefined,
      })
      break
    case 'highlight_element':
      await sendToContent({ type: 'HIGHLIGHT', target: args.element_id as string })
      break
    case 'navigate_to_page':
      await sendToContent({ type: 'NAVIGATE', target: args.page_id as string })
      break
    case 'clear_highlights':
      await sendToContent({ type: 'CLEAR' })
      break
    case 'get_page_context':
      // Already handled server-side via the included context
      break
  }
}
