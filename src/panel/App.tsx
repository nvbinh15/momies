import { useState } from 'react'
import { WelcomeScreen } from './components/WelcomeScreen'
import { ConversationView } from './components/ConversationView'

type View = 'welcome' | 'conversation'

export function App() {
  const [view, setView] = useState<View>('welcome')
  const [selectedTourId, setSelectedTourId] = useState<string | null>(null)

  const handleStartConversation = (tourId?: string) => {
    if (tourId) setSelectedTourId(tourId)
    setView('conversation')
  }

  const handleBack = () => {
    setSelectedTourId(null)
    setView('welcome')
  }

  return (
    <div className="flex flex-col h-screen">
      {view === 'welcome' && (
        <WelcomeScreen onStartConversation={handleStartConversation} />
      )}
      {view === 'conversation' && (
        <ConversationView tourId={selectedTourId} onBack={handleBack} />
      )}
    </div>
  )
}
