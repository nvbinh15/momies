import type { Tour } from '../types'

export const inboxTour: Tour = {
  id: 'inbox-tour',
  title: 'Managing Reviews',
  description: 'Learn how to use the unified inbox to respond to customer reviews and messages',
  icon: '📥',
  steps: [
    {
      id: 'navigate-inbox',
      message: "Let's head to the Inbox — your central hub for all customer communications.",
      elementId: 'sidebar-inbox',
      action: 'navigate',
      pageId: 'sidebar-inbox',
    },
    {
      id: 'inbox-overview',
      message: "This is the Unified Inbox. On the left you'll see a list of all reviews and messages. Click any item to see the full conversation on the right.",
      elementId: 'inbox-search',
      action: 'point_at',
    },
    {
      id: 'inbox-filters',
      message: "Use these filters to narrow down by platform, status, date range, or category. You can quickly find unresolved reviews that need attention.",
      elementId: 'inbox-filters',
      action: 'point_at',
    },
    {
      id: 'inbox-complete',
      message: "That's the inbox basics! The platform also has AI-powered auto-reply and response templates in the Tools section to help you respond faster.",
      action: 'speak',
    },
  ],
}
