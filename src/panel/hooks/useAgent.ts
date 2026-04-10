import { useState, useCallback, useRef } from 'react'
import { Conversation } from '@elevenlabs/client'
import { sendToContent } from '../../shared/messages'
import { getTourById } from '../../shared/tours'
import type { AgentMode, TranscriptEntry } from '../../shared/types'

const SERVER_URL = 'http://localhost:3200'
const AGENT_ID = import.meta.env.VITE_AGENT_ID || ''

interface UseAgentOptions {
  tourId: string | null
  onTranscriptUpdate: (entry: TranscriptEntry) => void
}

export function useAgent({ tourId, onTranscriptUpdate }: UseAgentOptions) {
  const [status, setStatus] = useState<AgentMode>('idle')
  const [isMuted, setIsMuted] = useState(false)
  const conversationRef = useRef<Awaited<ReturnType<typeof Conversation.startSession>> | null>(null)

  const startSession = useCallback(async () => {
    try {
      // Request microphone permission
      await navigator.mediaDevices.getUserMedia({ audio: true })

      // Get signed URL from our server (or use agent ID directly for public agents)
      let connectionConfig: { agentId: string } | { signedUrl: string }

      try {
        const res = await fetch(`${SERVER_URL}/api/signed-url`)
        if (res.ok) {
          const { signedUrl } = await res.json()
          connectionConfig = { signedUrl }
        } else {
          connectionConfig = { agentId: AGENT_ID }
        }
      } catch {
        // Server not available, use agent ID directly
        connectionConfig = { agentId: AGENT_ID }
      }

      // Build overrides for tour context
      const overrides: Record<string, unknown> = {}
      if (tourId) {
        const tour = getTourById(tourId)
        if (tour) {
          overrides.agent = {
            prompt: {
              prompt: `You are currently running the "${tour.title}" guided tour. Guide the user through these steps in order, using the client tools to point at and highlight elements:\n\n${tour.steps
                .map(
                  (s, i) =>
                    `Step ${i + 1}: ${s.message}${s.elementId ? ` [point_at: ${s.elementId}]` : ''}${s.pageId ? ` [navigate: ${s.pageId}]` : ''}`
                )
                .join('\n')}\n\nAfter completing all steps, let the user know the tour is complete and invite them to ask questions.`,
            },
            firstMessage: tour.steps[0]?.message || `Let's start the ${tour.title} tour!`,
          }
        }
      }

      const conversation = await Conversation.startSession({
        ...connectionConfig,
        overrides,
        clientTools: {
          point_at_element: async (params: Record<string, unknown>) => {
            const { element_id, message } = params as { element_id: string; message?: string }
            const result = await sendToContent({
              type: 'POINT_AT',
              target: element_id,
              message: message,
            })
            return 'error' in result ? result.error : `Pointed at ${element_id}`
          },
          highlight_element: async (params: Record<string, unknown>) => {
            const { element_id } = params as { element_id: string }
            const result = await sendToContent({
              type: 'HIGHLIGHT',
              target: element_id,
            })
            return 'error' in result ? result.error : `Highlighted ${element_id}`
          },
          navigate_to_page: async (params: Record<string, unknown>) => {
            const { page_id } = params as { page_id: string }
            const result = await sendToContent({
              type: 'NAVIGATE',
              target: page_id,
            })
            return 'error' in result ? result.error : `Navigated to ${page_id}`
          },
          get_page_context: async () => {
            const result = await sendToContent({ type: 'GET_CONTEXT' })
            if ('error' in result) return result.error
            return JSON.stringify((result as { success: true; data?: unknown }).data)
          },
          fill_field: async (params: Record<string, unknown>) => {
            const { element_id, value } = params as { element_id: string; value: string }
            const result = await sendToContent({
              type: 'FILL_FIELD',
              target: element_id,
              value,
            })
            return 'error' in result ? result.error : `Filled ${element_id} with "${value}"`
          },
          clear_highlights: async () => {
            await sendToContent({ type: 'CLEAR' })
            return 'Cleared all highlights'
          },
        },
        onConnect: () => {
          console.log('[Onboarder] Agent connected')
          setStatus('listening')
        },
        onDisconnect: () => {
          console.log('[Onboarder] Agent disconnected')
          setStatus('idle')
        },
        onError: (error: unknown) => {
          console.error('[Onboarder] Agent error:', error)
        },
        onModeChange: (mode: { mode: string }) => {
          if (mode.mode === 'speaking') {
            setStatus('speaking')
          } else {
            setStatus('listening')
          }
        },
        onMessage: (message: { source: string; message: string }) => {
          if (message.message) {
            onTranscriptUpdate({
              role: message.source === 'user' ? 'user' : 'assistant',
              text: message.message,
              timestamp: Date.now(),
            })
          }
        },
      })

      conversationRef.current = conversation
    } catch (error) {
      console.error('[Onboarder] Failed to start session:', error)
      setStatus('idle')
    }
  }, [tourId, onTranscriptUpdate])

  const endSession = useCallback(async () => {
    if (conversationRef.current) {
      await conversationRef.current.endSession()
      conversationRef.current = null
    }
    // Clear any highlights
    await sendToContent({ type: 'CLEAR' })
    setStatus('idle')
  }, [])

  const toggleMute = useCallback(async () => {
    if (conversationRef.current) {
      const newMuted = !isMuted
      await conversationRef.current.setVolume({ volume: newMuted ? 0 : 1 })
      setIsMuted(newMuted)
    }
  }, [isMuted])

  return {
    status,
    isMuted,
    startSession,
    endSession,
    toggleMute,
  }
}
