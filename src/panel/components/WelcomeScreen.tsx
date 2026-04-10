import { ALL_TOURS } from '../../shared/tours'
import momosLogo from '../../assets/momos-logo.svg'

interface WelcomeScreenProps {
  onStartConversation: (tourId?: string) => void
}

export function WelcomeScreen({ onStartConversation }: WelcomeScreenProps) {
  return (
    <div className="flex flex-col h-full p-6 overflow-y-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="w-20 h-20 bg-[var(--momos-red-light)] rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
          <img src={momosLogo} alt="Momies" className="w-10 h-10" />
        </div>
        <h1 className="text-xl font-bold text-[var(--momos-dark)] mb-1">
          Momies
        </h1>
        <p className="text-xs font-medium text-[var(--momos-red)] mb-2">Your Momos Platform Guide</p>
        <p className="text-sm text-[var(--momos-gray)]">
          Ask me anything about the platform, or pick a tour below and I'll walk you through it step by step!
        </p>
      </div>

      {/* Start Conversation Button */}
      <button
        onClick={() => onStartConversation()}
        className="w-full py-3 px-4 bg-[var(--momos-red)] text-white rounded-xl font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2 mb-6"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" y1="19" x2="12" y2="23" />
          <line x1="8" y1="23" x2="16" y2="23" />
        </svg>
        Chat with Momies
      </button>

      {/* Divider */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1 h-px bg-gray-200" />
        <span className="text-xs text-[var(--momos-gray)]">or take a guided tour</span>
        <div className="flex-1 h-px bg-gray-200" />
      </div>

      {/* Tour Cards */}
      <div className="space-y-3">
        {ALL_TOURS.map((tour) => (
          <button
            key={tour.id}
            onClick={() => onStartConversation(tour.id)}
            className="w-full text-left p-4 rounded-xl border border-gray-200 hover:border-[var(--momos-red)] hover:bg-[var(--momos-red-light)] transition-all"
          >
            <div className="flex items-start gap-3">
              <span className="text-2xl">{tour.icon}</span>
              <div className="flex-1">
                <h3 className="font-medium text-[var(--momos-dark)] text-sm">
                  {tour.title}
                </h3>
                <p className="text-xs text-[var(--momos-gray)] mt-0.5">
                  {tour.description}
                </p>
                <span className="text-xs text-[var(--momos-gray)] mt-1 inline-block">
                  {tour.steps.length} steps · Momies will guide you
                </span>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-gray-400 mt-0.5 flex-shrink-0">
                <path d="M9 18l6-6-6-6"/>
              </svg>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
