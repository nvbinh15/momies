import type { Tour } from '../types'

export const analyticsTour: Tour = {
  id: 'analytics-tour',
  title: 'Understanding Analytics',
  description: 'Explore the analytics dashboard to track performance and identify trends',
  icon: '📊',
  steps: [
    {
      id: 'navigate-analytics',
      message: "Let's check out the Analytics dashboard to see how your business is performing.",
      elementId: 'sidebar-care-analytics',
      action: 'navigate',
      pageId: 'sidebar-care-analytics',
    },
    {
      id: 'overview-tab',
      message: "The Overview tab shows your operator reports and feedback summaries. You can track metrics like OSAT scores over time.",
      elementId: 'analytics-overview-tab',
      action: 'point_at',
    },
    {
      id: 'incidents-tab',
      message: "The Incidents tab helps you track and manage customer service incidents across all locations.",
      elementId: 'analytics-incidents-tab',
      action: 'point_at',
    },
    {
      id: 'leaderboard-tab',
      message: "The Leaderboard ranks your locations and staff by performance metrics, helping you identify top performers and areas for improvement.",
      elementId: 'analytics-leaderboard-tab',
      action: 'point_at',
    },
    {
      id: 'analytics-complete',
      message: "There's also tabs for Categories & Keywords, Surveys, Reviews, Cases, Messaging, and Recovery analytics. Each gives you deep insights into different aspects of customer feedback.",
      action: 'speak',
    },
  ],
}
