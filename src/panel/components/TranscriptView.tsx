import type { TranscriptEntry } from '../../shared/types'

interface TranscriptViewProps {
  entries: TranscriptEntry[]
}

export function TranscriptView({ entries }: TranscriptViewProps) {
  return (
    <div className="space-y-3">
      {entries.map((entry, i) => (
        <div
          key={`${entry.role}-${entry.timestamp}-${i}`}
          className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}
        >
          <div
            className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
              entry.role === 'user'
                ? 'bg-[var(--momos-red)] text-white rounded-br-md'
                : 'bg-gray-100 text-[var(--momos-dark)] rounded-bl-md'
            }`}
          >
            {entry.text}
            {entry.isStreaming && (
              <span className="inline-block w-0.5 h-3.5 bg-current ml-0.5 align-middle animate-pulse" />
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
