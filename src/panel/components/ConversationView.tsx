import { useState, useEffect, useRef, useCallback } from 'react'
import { useAgent } from '../hooks/useAgent'
import { useTextChat } from '../hooks/useTextChat'
import { TranscriptView } from './TranscriptView'
import { StatusIndicator } from './StatusIndicator'
import { TextInput } from './TextInput'
import momosLogo from '../../assets/momos-logo.svg'
import type { TranscriptEntry } from '../../shared/types'

const SAMPLE_PROMPTS = [
  'Give me a quick tour of the platform',
  'How do I manage customer reviews?',
  'Show me how to read the analytics dashboard',
  'How do I create a campaign?',
]

export function ConversationView() {
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)

  const addTranscriptEntry = useCallback((entry: TranscriptEntry) => {
    setTranscript((prev) => {
      const last = prev[prev.length - 1]
      if (
        entry.role === 'assistant' &&
        last?.role === 'assistant' &&
        last?.isStreaming
      ) {
        return [...prev.slice(0, -1), entry]
      }
      return [...prev, entry]
    })
  }, [])

  const { status, startSession, endSession, isMuted, toggleMute } = useAgent({
    tourId: null,
    onTranscriptUpdate: addTranscriptEntry,
  })

  const { sendMessage, isLoading } = useTextChat({
    onTranscriptUpdate: addTranscriptEntry,
  })

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [transcript])

  useEffect(() => {
    startSession()
    // NOTE: We do NOT send START_TOUR here. The voice agent calls client tools
    // (navigate_to_page, point_at_element) directly for guided tours.
    // Sending START_TOUR would cause executeTourSteps to race against the agent.
    return () => { endSession() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const isVoiceActive = status === 'speaking' || status === 'listening'

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-gray-100">
        <div className="flex items-center gap-2 flex-1">
          <div className="w-7 h-7 bg-[var(--momos-red-light)] rounded-full flex items-center justify-center flex-shrink-0">
            <img src={momosLogo} alt="Momies" className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[var(--momos-dark)]">Momies</h2>
            <StatusIndicator status={isLoading ? 'thinking' : status} />
          </div>
        </div>
        <button
          onClick={toggleMute}
          className={`p-2 rounded-lg transition-colors ${
            isMuted ? 'bg-red-50 text-red-500' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
          }`}
          title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
        >
          {isMuted ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="1" y1="1" x2="23" y2="23" />
              <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6" />
              <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2c0 .76-.13 1.49-.35 2.17" />
              <line x1="12" y1="19" x2="12" y2="23" />
              <line x1="8" y1="23" x2="16" y2="23" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="23" />
              <line x1="8" y1="23" x2="16" y2="23" />
            </svg>
          )}
        </button>
      </div>

      {/* Transcript */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4">
        {transcript.length === 0 && (
          <div className="flex flex-col items-center mt-6">
            <div className="w-16 h-16 bg-[var(--momos-red-light)] rounded-full flex items-center justify-center mb-3 shadow-sm">
              <img src={momosLogo} alt="Momies" className="w-8 h-8" />
            </div>
            <p className="text-sm font-semibold text-[var(--momos-dark)]">Hi, I'm Momies!</p>
            <p className="text-xs text-[var(--momos-gray)] text-center mt-1 mb-5 px-4">
              Your Momos Platform Guide. Ask me anything, or try one of these:
            </p>
            <div className="w-full space-y-2">
              {SAMPLE_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => sendMessage(prompt)}
                  disabled={isLoading || status === 'speaking'}
                  className="w-full text-left px-3 py-2.5 text-sm text-[var(--momos-dark)] bg-white border border-gray-200 rounded-xl hover:border-[var(--momos-red)] hover:bg-[var(--momos-red-light)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}
        <TranscriptView entries={transcript} />
      </div>

      {/* Status indicator */}
      {(isVoiceActive || isLoading) && (
        <div className="px-4 py-2 flex items-center justify-center gap-2">
          {status === 'listening' && (
            <>
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-xs text-green-600 font-medium">Listening...</span>
            </>
          )}
          {status === 'speaking' && (
            <>
              <div className="flex gap-0.5 items-end">
                {[12, 8, 16, 10, 14].map((h, i) => (
                  <div
                    key={i}
                    className="w-1 bg-[var(--momos-red)] rounded-full animate-bounce"
                    style={{ height: `${h}px`, animationDelay: `${i * 0.1}s` }}
                  />
                ))}
              </div>
              <span className="text-xs text-[var(--momos-red)] font-medium">Momies is speaking...</span>
            </>
          )}
          {isLoading && !isVoiceActive && (
            <>
              <div className="w-4 h-4 border-2 border-[var(--momos-red)] border-t-transparent rounded-full animate-spin" />
              <span className="text-xs text-[var(--momos-gray)]">Thinking...</span>
            </>
          )}
        </div>
      )}

      {/* Text input */}
      <div className="p-4 border-t border-gray-100">
        <TextInput
          onSend={sendMessage}
          disabled={isLoading || status === 'speaking'}
        />
      </div>
    </div>
  )
}
