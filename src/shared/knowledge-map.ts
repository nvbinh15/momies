import type { PlatformElement } from './types'

/**
 * Knowledge map of Momos platform UI elements.
 * Verified via Playwright against dev-web.momos.io.
 *
 * Selector strategy (tried in order by findElementById):
 *  1. CSS selector — used for <a href> links in the sidebar
 *  2. XPath — used for non-link clickable divs (Tools, Campaigns, etc.)
 *             and section headers (Care, Activate, Locations)
 *
 * Structure notes:
 *  - Linked sidebar items: <a href="..."><div class="menu-subitem"><span class="menu-title">X</span></div></a>
 *  - Non-linked items (Tools, AI Hub, Campaigns, Social Media):
 *      <div class="menu-subitem"><span class="menu-title">X</span></div>  (no parent <a>)
 *  - Section headers (Care, Activate, Locations):
 *      <div class="menu-title text-base">X</div>
 *  - Inbox / Analytics content loads inside a cross-origin iframe (dev-app.momos.com)
 *    — inner elements cannot be accessed from the content script.
 */
export const KNOWLEDGE_MAP: PlatformElement[] = [
  // === SIDEBAR NAVIGATION ===

  // --- Care Section ---
  {
    id: 'sidebar-care',
    label: 'Care',
    section: 'Care',
    description: 'Customer care section — manage reviews, messages, and feedback from all platforms',
    selectors: [
      '//div[contains(@class,"menu-title") and contains(@class,"text-base") and text()="Care"]',
    ],
  },
  {
    id: 'sidebar-inbox',
    label: 'Inbox',
    section: 'Care',
    description: 'Unified inbox for all customer reviews, messages, and surveys from every connected platform',
    selectors: [
      'a[href*="unified-inbox"]',
    ],
  },
  {
    id: 'sidebar-care-analytics',
    label: 'Care Analytics',
    section: 'Care',
    description: 'Analytics for customer feedback — operator reports, incidents, leaderboards, reviews, cases, messaging, recovery',
    selectors: [
      'a[href*="/analytics/reviews"]',
    ],
  },
  {
    id: 'sidebar-tools',
    label: 'Tools',
    section: 'Care',
    description: 'Care tools section — click to expand sub-items: Surveys, Cases, Automation',
    selectors: [
      '//div[contains(@class,"menu-subitem") and .//span[text()="Tools"]]',
    ],
  },
  {
    id: 'sidebar-surveys',
    label: 'Surveys',
    section: 'Care',
    description: 'Survey management — create and manage customer feedback surveys. Only visible after expanding Tools.',
    selectors: [
      'a[href="/surveys?referrer=SIDEBAR"]',
      'a[href*="/surveys"]',
    ],
  },
  {
    id: 'sidebar-ai-hub',
    label: 'AI Hub',
    section: 'Care',
    description: 'AI-powered features and insights hub',
    selectors: [
      '//div[contains(@class,"menu-subitem") and .//span[text()="AI Hub"]]',
    ],
  },

  // --- Activate Section ---
  {
    id: 'sidebar-activate',
    label: 'Activate',
    section: 'Activate',
    description: 'Marketing activation section — campaigns, customer CRM, social media, and asset management',
    selectors: [
      '//div[contains(@class,"menu-title") and contains(@class,"text-base") and text()="Activate"]',
    ],
  },
  {
    id: 'sidebar-campaigns',
    label: 'Campaigns',
    section: 'Activate',
    description: 'Create and manage outbound marketing campaigns via email, SMS, and WhatsApp',
    selectors: [
      '//div[contains(@class,"menu-subitem") and .//span[text()="Campaigns"]]',
    ],
  },
  {
    id: 'sidebar-customers',
    label: 'Customers',
    section: 'Activate',
    description: 'Customer relationship management — view customer profiles, audiences, data sources, and traits',
    selectors: [
      'a[href*="/customers"]',
    ],
  },
  {
    id: 'sidebar-activate-analytics',
    label: 'Marketing Analytics',
    section: 'Activate',
    description: 'Marketing dashboard — track campaign performance and customer engagement',
    selectors: [
      'a[href*="marketing-dashboard"]',
    ],
  },
  {
    id: 'sidebar-asset-library',
    label: 'Asset Library',
    section: 'Activate',
    description: 'Manage marketing assets — images, templates, and media files',
    selectors: [
      'a[href*="/management/asset"]',
    ],
  },
  {
    id: 'sidebar-social-media',
    label: 'Social Media',
    section: 'Activate',
    description: 'Social media management — schedule posts, manage accounts across platforms',
    selectors: [
      '//div[contains(@class,"menu-subitem") and .//span[text()="Social Media"]]',
    ],
  },

  // --- Locations Section ---
  {
    id: 'sidebar-locations',
    label: 'Locations',
    section: 'Locations',
    description: 'Locations management — overview of all restaurant locations and their online presence',
    selectors: [
      '//div[contains(@class,"menu-title") and contains(@class,"text-base") and text()="Locations"]',
    ],
  },
  {
    id: 'sidebar-overview',
    label: 'Overview',
    section: 'Locations',
    description: 'Locations overview — ratings and reviews across all platforms for all locations',
    selectors: [
      // Exact href match to avoid matching /reputation/unified-inbox
      'a[href="/reputation?referrer=SIDEBAR"]',
    ],
  },
  {
    id: 'sidebar-listing-status',
    label: 'Listing Status',
    section: 'Locations',
    description: 'Manage listing accuracy across Google, Yelp, TripAdvisor, and other platforms',
    selectors: [
      'a[href*="listing-management"]',
    ],
  },

  // --- Home & Settings ---
  {
    id: 'sidebar-home',
    label: 'Home',
    section: 'Home',
    description: 'Home dashboard — overview of ratings, workflows, and tasks',
    selectors: [
      'a[href="/home"]',
    ],
  },
  {
    id: 'sidebar-settings',
    label: 'Settings',
    section: 'Settings',
    description: 'Account settings and platform configuration',
    selectors: [
      'a[href*="/account/settings"]',
    ],
  },

  // === HOME PAGE ELEMENTS ===
  {
    id: 'home-ratings-chart',
    label: 'Ratings Breakdown',
    section: 'Home',
    description: 'Chart showing breakdown of ratings by star count (1–5 stars)',
    selectors: [
      '//div[contains(text(),"Breakdown by Ratings")]',
      '//div[contains(text(),"Deep Dive into Feedback Analytics")]',
    ],
    pageUrl: '/home',
  },
  {
    id: 'home-workflow-templates',
    label: 'Workflow Templates',
    section: 'Home',
    description: 'Quick-start workflow templates like reward subscribers, post-reservation surveys, and reminders',
    selectors: [
      '//div[contains(text(),"Create an Outbound Campaign")]',
    ],
    pageUrl: '/home',
  },
  {
    id: 'home-lifetime-ratings',
    label: 'Lifetime Ratings',
    section: 'Home',
    description: 'Ratings overview across all connected platforms (Google, Yelp, DoorDash, UberEats, etc.)',
    selectors: [
      '//div[contains(text(),"Lifetime Ratings by Platform")]',
    ],
    pageUrl: '/home',
  },
  {
    id: 'home-feedback-management',
    label: 'Customer Feedback',
    section: 'Home',
    description: 'Manage 360 customer feedback — respond to cases, reviews, messages, and surveys',
    selectors: [
      '//div[contains(text(),"Manage 360 Customer Feedback")]',
    ],
    pageUrl: '/home',
  },
  {
    id: 'home-add-user',
    label: 'Add User',
    section: 'Home',
    description: 'Add a new user to the platform',
    selectors: [
      '//div[contains(text(),"Add User")]',
    ],
    pageUrl: '/home',
  },
  {
    id: 'home-add-connection',
    label: 'Add Connection',
    section: 'Home',
    description: 'Connect a new platform (Google, Yelp, etc.) to Momos',
    selectors: [
      '//div[contains(text(),"Add Connection")]',
    ],
    pageUrl: '/home',
  },

  // === INBOX PAGE ELEMENTS ===
  // Note: Inbox content renders inside a cross-origin iframe (dev-app.momos.com).
  // The selectors below target the iframe wrapper in the outer document.
  {
    id: 'inbox-search',
    label: 'Inbox Search',
    section: 'Care',
    description: 'Search through reviews and messages in the unified inbox',
    selectors: [
      // Target the content iframe itself since inbox loads cross-origin
      'iframe[src*="care/inbox"]',
    ],
    pageUrl: '/reputation/unified-inbox',
  },
  {
    id: 'inbox-filters',
    label: 'Inbox Filters',
    section: 'Care',
    description: 'Filter inbox by status, platform, date range, and more',
    selectors: [
      'iframe[src*="care/inbox"]',
    ],
    pageUrl: '/reputation/unified-inbox',
  },

  // === SURVEYS PAGE ELEMENTS ===
  {
    id: 'surveys-create-btn',
    label: 'Create Survey Button',
    section: 'Care',
    description: 'The + Create button to start creating a new survey',
    selectors: [
      '//button[contains(@class,"ant-btn-primary") and contains(.,"Create")]',
      'button.ant-btn-primary',
    ],
    pageUrl: '/surveys',
  },
  {
    id: 'surveys-active-tab',
    label: 'Active Surveys',
    section: 'Care',
    description: 'Tab showing all active surveys',
    selectors: [
      '.ant-tabs-tab-active',
      '//div[contains(@class,"ant-tabs-tab") and contains(.,"Active Surveys")]',
    ],
    pageUrl: '/surveys',
  },
  {
    id: 'survey-template-standard',
    label: 'Standard Feedback Survey',
    section: 'Care',
    description: 'Template for collecting detailed feedback from customers — best for post-visit surveys',
    selectors: [
      '//div[contains(@class,"template-feature-list")][1]',
      '.template-feature-list',
    ],
    pageUrl: '/surveys/create-v2',
  },
  {
    id: 'survey-template-freeclick',
    label: 'Free-click Feedback Survey',
    section: 'Care',
    description: 'Template for quick post-order feedback — minimal friction, high conversion',
    selectors: [
      '(//div[contains(@class,"template-feature-list")])[2]',
    ],
    pageUrl: '/surveys/create-v2',
  },
  {
    id: 'survey-name-input',
    label: 'Survey Name',
    section: 'Care',
    description: 'Input field to name the survey',
    selectors: [
      'input#name',
      '//input[@id="name"]',
    ],
    pageUrl: '/surveys/create-v2',
  },
  {
    id: 'survey-brand-select',
    label: 'Brand Selector',
    section: 'Care',
    description: 'Ant Design Select dropdown for choosing the brand the survey belongs to',
    selectors: [
      // Target the .ant-select-selector div — the actual mousedown target for Ant Design Select
      '//input[@id="brand"]/ancestor::div[contains(@class,"ant-select-selector")]',
    ],
    pageUrl: '/surveys/create-v2',
  },
  {
    id: 'survey-brand-option-1',
    label: 'First Brand Option',
    section: 'Care',
    description: 'The first option in the brand dropdown list — appears after clicking the brand selector',
    selectors: [
      '(//div[contains(@class,"ant-select-item-option")])[1]',
      '.ant-select-item-option:first-child',
    ],
    pageUrl: '/surveys/create-v2',
  },
  {
    id: 'survey-create-submit',
    label: 'Create Survey Button',
    section: 'Care',
    description: 'The final Create Survey button that submits the survey configuration',
    selectors: [
      '//button[contains(@class,"ant-btn-primary") and contains(.,"Create Survey")]',
    ],
    pageUrl: '/surveys/create-v2',
  },
  {
    id: 'survey-publish-btn',
    label: 'Publish Survey Button',
    section: 'Care',
    description: 'The Publish button in the top-right of the survey editor page — makes the survey live',
    selectors: [
      '//button[.//span[text()="Publish"]]',
      '//button[contains(@class,"ant-btn") and contains(.,"Publish")]',
    ],
  },

  // === ANALYTICS PAGE ELEMENTS ===
  {
    id: 'analytics-overview-tab',
    label: 'Overview Tab',
    section: 'Care',
    description: 'Analytics overview with operator reports and feedback summaries',
    selectors: [
      '[role="tab"]:first-of-type',
      '.ant-tabs-tab:first-child',
      '//div[@role="tab" and position()=1]',
    ],
    pageUrl: '/analytics/reviews',
  },
  {
    id: 'analytics-incidents-tab',
    label: 'Incidents Tab',
    section: 'Care',
    description: 'Track and manage customer service incidents',
    selectors: [
      '//div[@role="tab" and contains(text(),"Incidents")]',
      '//div[contains(text(),"Incidents") and @role="tab"]',
    ],
    pageUrl: '/analytics/reviews',
  },
  {
    id: 'analytics-leaderboard-tab',
    label: 'Leaderboard Tab',
    section: 'Care',
    description: 'Location and staff performance leaderboard',
    selectors: [
      '//div[@role="tab" and contains(text(),"Leaderboard")]',
    ],
    pageUrl: '/analytics/reviews',
  },

  // === CUSTOMERS PAGE ELEMENTS ===
  {
    id: 'customers-tab',
    label: 'Customers Tab',
    section: 'Activate',
    description: 'View and search all customers by name, email, or phone',
    selectors: [
      '//div[@role="tab" and contains(text(),"Customers")]',
      '.ant-tabs-tab:first-child',
    ],
    pageUrl: '/customers',
  },
  {
    id: 'customers-audience-tab',
    label: 'Audience Tab',
    section: 'Activate',
    description: 'Create and manage customer audience segments for targeted campaigns',
    selectors: [
      '//div[@role="tab" and contains(text(),"Audience")]',
    ],
    pageUrl: '/customers',
  },
  {
    id: 'customers-audience-filter',
    label: 'Audience Filter AI',
    section: 'Activate',
    description: 'AI-powered audience filter — describe who you are looking for in natural language',
    selectors: [
      '//div[contains(text(),"Tell us who you")]',
      '//div[contains(text(),"Audience filter")]',
    ],
    pageUrl: '/customers',
  },
]

/**
 * Get all unique element IDs.
 */
export function getAllElementIds(): string[] {
  return KNOWLEDGE_MAP.map((e) => e.id)
}

/**
 * Get elements visible on a given page path.
 */
export function getElementsForPage(path: string): PlatformElement[] {
  return KNOWLEDGE_MAP.filter((e) => !e.pageUrl || path.startsWith(e.pageUrl))
}
