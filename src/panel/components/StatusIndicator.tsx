import type { AgentMode } from '../../shared/types'

interface StatusIndicatorProps {
  status: AgentMode
}

const STATUS_CONFIG: Record<AgentMode, { label: string; color: string }> = {
  idle: { label: 'Ready', color: 'text-gray-400' },
  listening: { label: 'Listening', color: 'text-green-500' },
  speaking: { label: 'Speaking', color: 'text-[var(--momos-red)]' },
  thinking: { label: 'Thinking', color: 'text-blue-500' },
}

export function StatusIndicator({ status }: StatusIndicatorProps) {
  const config = STATUS_CONFIG[status]
  return (
    <div className="flex items-center gap-1.5">
      <div
        className={`w-1.5 h-1.5 rounded-full ${
          status === 'idle' ? 'bg-gray-300' : 'bg-current animate-pulse'
        } ${config.color}`}
      />
      <span className={`text-xs ${config.color}`}>{config.label}</span>
    </div>
  )
}
