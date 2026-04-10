// === Element & Page Types ===

export interface PlatformElement {
  id: string
  label: string
  section: 'Care' | 'Activate' | 'Locations' | 'Home' | 'Settings'
  description: string
  selectors: string[]
  pageUrl?: string
}

export interface PageContext {
  url: string
  path: string
  section: string
  activeTab?: string
  breadcrumbs: string[]
  visibleElements: string[]
}

// === Message Types (Chrome runtime) ===

export type ContentMessage =
  | { type: 'POINT_AT'; target: string; message?: string }
  | { type: 'HIGHLIGHT'; target: string }
  | { type: 'NAVIGATE'; target: string }
  | { type: 'FILL_FIELD'; target: string; value: string }
  | { type: 'CLEAR' }
  | { type: 'START_TOUR'; tourId: string }
  | { type: 'GET_CONTEXT' }
  | { type: 'SHORTCUT_CHAT' }

export type ContentResponse =
  | { success: true; data?: unknown }
  | { error: string }

// === Tour Types ===

export interface TourStep {
  id: string
  message: string
  elementId?: string
  action: 'point_at' | 'highlight' | 'navigate' | 'speak'
  pageId?: string
}

export interface Tour {
  id: string
  title: string
  description: string
  icon: string
  steps: TourStep[]
}

// === Agent/Conversation Types ===

export interface TranscriptEntry {
  role: 'user' | 'assistant'
  text: string
  timestamp: number
  isStreaming?: boolean
}

export type AgentMode = 'idle' | 'listening' | 'speaking' | 'thinking'
