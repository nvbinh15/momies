import type { Tour } from '../types'

export const platformOverviewTour: Tour = {
  id: 'platform-overview',
  title: 'Welcome to Momos',
  description: 'Get a quick overview of the entire platform and its main sections',
  icon: '🏠',
  steps: [
    {
      id: 'welcome-home',
      message: "Welcome to the Momos home dashboard! This is your command center where you can see ratings, manage feedback, and launch campaigns at a glance.",
      elementId: 'home-ratings-chart',
      action: 'point_at',
    },
    {
      id: 'ratings-overview',
      message: "Here you can see your lifetime ratings across all connected platforms like Google, Yelp, DoorDash, and UberEats.",
      elementId: 'home-lifetime-ratings',
      action: 'point_at',
    },
    {
      id: 'care-section',
      message: "The Care section is where you manage customer feedback. It includes a unified inbox for all reviews and messages, analytics, and AI tools.",
      elementId: 'sidebar-care',
      action: 'point_at',
    },
    {
      id: 'inbox-intro',
      message: "The Inbox brings together reviews, messages, and surveys from every connected platform into one place. You can filter, search, and respond to everything here.",
      elementId: 'sidebar-inbox',
      action: 'point_at',
    },
    {
      id: 'activate-section',
      message: "The Activate section is your marketing hub. Create campaigns, manage customers, and handle social media.",
      elementId: 'sidebar-activate',
      action: 'point_at',
    },
    {
      id: 'customers-intro',
      message: "The Customers page is your CRM. Search customers, create audience segments, and even use AI to describe who you're looking for.",
      elementId: 'sidebar-customers',
      action: 'point_at',
    },
    {
      id: 'locations-section',
      message: "The Locations section shows an overview of all your restaurant locations and their listing accuracy across platforms.",
      elementId: 'sidebar-locations',
      action: 'point_at',
    },
    {
      id: 'tour-complete',
      message: "That's the quick tour! You can ask me anything about the platform anytime. Try saying 'How do I respond to a review?' or 'Show me the analytics dashboard'.",
      action: 'speak',
    },
  ],
}
