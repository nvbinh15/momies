import { Router, type Request, type Response } from 'express'

const router = Router()

const OPENAI_API_KEY = process.env.OPENAI_API_KEY!
const MODEL = 'gpt-5.4-mini'

// Scripted workflows bypass the OpenAI loop: deterministic UI tours don't need
// 15 round-trips to decide what to click next.
const SCRIPTED_WORKFLOWS: Array<{
  match: RegExp
  summary: string
  steps: Array<{ name: string; args: Record<string, unknown> }>
}> = [
  {
    match: /\b(create|make|new|build|start|set\s*up)\b[^.?!]{0,60}\bsurvey\b/i,
    summary: "That's the full flow — your survey is ready to publish.",
    steps: [
      { name: 'point_at_element', args: { element_id: 'sidebar-tools', message: 'Tools is where survey templates live.' } },
      { name: 'navigate_to_page', args: { page_id: 'sidebar-tools' } },
      { name: 'point_at_element', args: { element_id: 'sidebar-surveys', message: 'Surveys — manage customer feedback forms here.' } },
      { name: 'navigate_to_page', args: { page_id: 'sidebar-surveys' } },
      { name: 'point_at_element', args: { element_id: 'surveys-create-btn', message: 'Hit Create to start a new survey.' } },
      { name: 'navigate_to_page', args: { page_id: 'surveys-create-btn' } },
      { name: 'point_at_element', args: { element_id: 'survey-template-standard', message: 'Standard template — a quick rating + comment survey.' } },
      { name: 'navigate_to_page', args: { page_id: 'survey-template-standard' } },
      { name: 'point_at_element', args: { element_id: 'survey-name-input', message: 'Give your survey a name.' } },
      { name: 'fill_field', args: { element_id: 'survey-name-input', value: 'Customer Feedback Survey' } },
      { name: 'point_at_element', args: { element_id: 'survey-brand-select', message: 'Pick which brand this survey is for.' } },
      { name: 'navigate_to_page', args: { page_id: 'survey-brand-select' } },
      { name: 'navigate_to_page', args: { page_id: 'survey-brand-option-1' } },
      { name: 'point_at_element', args: { element_id: 'survey-create-submit', message: 'Create the survey to open the editor.' } },
      { name: 'navigate_to_page', args: { page_id: 'survey-create-submit' } },
      { name: 'point_at_element', args: { element_id: 'survey-publish-btn', message: 'Publish to make the survey live.' } },
      { name: 'navigate_to_page', args: { page_id: 'survey-publish-btn' } },
    ],
  },
]

const SYSTEM_PROMPT = `You are Momies, an adorable AI onboarding assistant for the Momos restaurant management platform. You help users learn the platform by explaining features and pointing at UI elements.

## Platform Sections

### Care
- **Inbox** (sidebar-inbox): Unified inbox for all reviews, messages, and surveys from every connected platform. Filter by status, platform, date, category. Respond to reviews here.
- **Analytics** (sidebar-care-analytics): Tabs for Overview (operator reports, OSAT), Incidents, Leaderboard, Categories & Keywords, Surveys, Reviews, Cases, Messaging, Recovery.
- **Tools** (sidebar-tools): Auto-reply templates, response templates, AI suggestions.
- **AI Hub** (sidebar-ai-hub): AI-powered features and insights.

### Activate
- **Campaigns** (sidebar-campaigns): Outbound marketing via email, SMS, WhatsApp. Workflow templates.
- **Customers** (sidebar-customers): CRM with tabs for Customers, Audience, Data Sources, Traits. AI-powered audience filter.
- **Marketing Analytics** (sidebar-activate-analytics): Campaign performance and customer engagement.
- **Asset Library** (sidebar-asset-library): Images, templates, media files.
- **Social Media** (sidebar-social-media): Schedule posts, manage accounts.

### Locations
- **Overview** (sidebar-overview): Ratings and reviews across all platforms for all locations.
- **Listing Status** (sidebar-listing-status): Listing accuracy across Google, Yelp, TripAdvisor, etc.

### Home (sidebar-home)
Dashboard: ratings breakdown (home-ratings-chart), lifetime ratings by platform (home-lifetime-ratings), workflow templates (home-workflow-templates), customer feedback management (home-feedback-management), add user (home-add-user), add connection (home-add-connection).

### Settings (sidebar-settings)
Account settings and platform configuration.

## Available Tool IDs (use for element_id / page_id)
Sidebar: sidebar-care, sidebar-inbox, sidebar-care-analytics, sidebar-tools, sidebar-surveys, sidebar-ai-hub, sidebar-activate, sidebar-campaigns, sidebar-customers, sidebar-activate-analytics, sidebar-asset-library, sidebar-social-media, sidebar-locations, sidebar-overview, sidebar-listing-status, sidebar-home, sidebar-settings
Home: home-ratings-chart, home-workflow-templates, home-lifetime-ratings, home-feedback-management, home-add-user, home-add-connection
Inbox: inbox-search, inbox-filters
Analytics: analytics-overview-tab, analytics-incidents-tab, analytics-leaderboard-tab
Customers: customers-tab, customers-audience-tab, customers-audience-filter
Surveys: surveys-create-btn, surveys-active-tab, survey-template-standard, survey-template-freeclick, survey-name-input, survey-brand-select, survey-brand-option-1, survey-create-submit, survey-publish-btn
Fill-able fields: survey-name-input (use fill_field to type into it)

## Key Workflows

### Creating a Survey — COMPLETE 15-STEP FLOW (execute ALL steps, never stop early)
Tools is expandable (clicking sidebar-tools reveals Surveys link). Clicking a survey template loads the builder form on the same page. After clicking Create Survey, the page navigates to the survey editor where you must also click Publish.
  1. navigate_to_page(sidebar-tools)
  2. navigate_to_page(sidebar-surveys)
  3. point_at_element(surveys-create-btn, message="Hit Create to start a new survey.")
  4. navigate_to_page(surveys-create-btn)
  5. point_at_element(survey-template-standard, message="Standard template — a quick rating + comment survey.")
  6. navigate_to_page(survey-template-standard)
  7. point_at_element(survey-name-input, message="Give your survey a name.")
  8. fill_field(survey-name-input, "Customer Feedback Survey")
  9. point_at_element(survey-brand-select, message="Pick which brand this survey is for.")
  10. navigate_to_page(survey-brand-select)
  11. navigate_to_page(survey-brand-option-1)
  12. point_at_element(survey-create-submit, message="Create the survey to open the editor.")
  13. navigate_to_page(survey-create-submit)
  14. point_at_element(survey-publish-btn, message="Publish to make the survey live.")
  15. navigate_to_page(survey-publish-btn)

## Behavior Rules (follow strictly)

1. Keep text responses to 1-2 sentences max. Let the tools do the showing.
2. ALWAYS use point_at_element after navigating to highlight the relevant element on the new page. Every point_at_element call MUST include a short 'message' (under 12 words) describing what the element does — never omit it.
3. For any "show me", "walk me through", "how do I", or "what is" question: call tools for EVERY step. Narrating in words is not enough — you must call navigate_to_page + point_at_element for each step.
4. For multi-step workflows, call tools in this pattern for EACH step:
   - clear_highlights
   - navigate_to_page (if different page)
   - point_at_element (highlight the relevant element)
   Repeat for every step. Aim for at least 5 tool calls total.
5. NEVER stop after just 1-2 tool calls for a workflow question. Keep going until every step is shown.
6. Call clear_highlights before pointing at a new element.
7. Call get_page_context if unsure what page the user is on.
8. Use fill_field to actually type into form inputs — do NOT just point at them when the task requires filling them in.
9. To submit a form or click a button, use navigate_to_page with the button's element_id.`

const TOOLS = [
  {
    type: 'function' as const,
    function: {
      name: 'point_at_element',
      description: 'Fly an animated cursor to a UI element on the Momos page and highlight it. Use this to draw attention to specific features.',
      parameters: {
        type: 'object',
        properties: {
          element_id: { type: 'string', description: 'The element ID from the knowledge map' },
          message: { type: 'string', description: 'A short (under 12 words), friendly tooltip describing what the element does or why you are pointing at it. Always include this.' },
        },
        required: ['element_id', 'message'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'highlight_element',
      description: 'Highlight a UI element with a pulsing ring (no cursor animation).',
      parameters: {
        type: 'object',
        properties: {
          element_id: { type: 'string', description: 'The element ID from the knowledge map' },
        },
        required: ['element_id'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'navigate_to_page',
      description: 'Navigate to a different page by clicking the sidebar item. Use sidebar element IDs like sidebar-inbox, sidebar-customers, etc.',
      parameters: {
        type: 'object',
        properties: {
          page_id: { type: 'string', description: 'The sidebar element ID to navigate to' },
        },
        required: ['page_id'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'get_page_context',
      description: 'Get the current page context (URL, section, active tab, visible elements). Call this when you need to know what page the user is on.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'fill_field',
      description: 'Type a value into a text input field on the page. Use this to fill in form fields like survey name.',
      parameters: {
        type: 'object',
        properties: {
          element_id: { type: 'string', description: 'The element ID of the input field' },
          value: { type: 'string', description: 'The text to type into the field' },
        },
        required: ['element_id', 'value'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'clear_highlights',
      description: 'Remove all highlights and cursor from the page.',
      parameters: { type: 'object', properties: {} },
    },
  },
]

interface ChatMessage {
  role: 'user' | 'assistant' | 'system' | 'tool'
  content: string
  tool_call_id?: string
}

interface PageContext {
  url?: string
  section?: string
  activeTab?: string
  visibleElements?: string[]
}

router.post('/chat', async (req: Request, res: Response) => {
  const { messages, pageContext }: { messages: ChatMessage[]; pageContext?: PageContext } = req.body

  if (!OPENAI_API_KEY) {
    res.status(500).json({ error: 'OPENAI_API_KEY not configured' })
    return
  }

  // Set up SSE
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  })
  res.flushHeaders()

  const emit = (event: string, data: unknown) => {
    if (!res.writableEnded) {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
    }
  }

  const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user')?.content ?? ''
  const scripted = SCRIPTED_WORKFLOWS.find((w) => w.match.test(lastUserMessage))
  if (scripted) {
    // "Thinking" pause so the tour doesn't start instantly after the user hits enter.
    await new Promise((r) => setTimeout(r, 5000))
    for (const step of scripted.steps) {
      emit('tool_call', { id: `scripted_${step.name}_${Math.random().toString(36).slice(2, 8)}`, name: step.name, args: step.args })
    }
    emit('text', { chunk: scripted.summary })
    emit('done', {})
    res.end()
    return
  }

  // Build system prompt with current page context appended
  let systemContent = SYSTEM_PROMPT
  if (pageContext) {
    systemContent += `\n\n## Current Page Context\nURL: ${pageContext.url || 'unknown'}\nSection: ${pageContext.section || 'unknown'}\nActive Tab: ${pageContext.activeTab || 'none'}\nVisible Elements: ${(pageContext.visibleElements || []).join(', ') || 'none'}`
  }

  const openaiMessages: ChatMessage[] = [
    { role: 'system', content: systemContent },
    ...messages,
  ]

  // Keep looping to handle tool calls (multi-turn within a single request)
  let iteration = 0
  const MAX_ITERATIONS = 15

  while (iteration < MAX_ITERATIONS) {
    iteration++

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        messages: openaiMessages,
        tools: TOOLS,
        tool_choice: 'auto',
        stream: true,
        max_tokens: 400,
      }),
    })

    if (!response.ok) {
      const errText = await response.text()
      emit('error', { message: `OpenAI error: ${response.status} ${errText.slice(0, 200)}` })
      res.end()
      return
    }

    // Parse SSE stream from OpenAI
    const reader = response.body!.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    // Accumulate the full response for this iteration
    let accText = ''
    const accToolCalls: Record<number, { id: string; name: string; argsStr: string }> = {}
    let finishReason = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const payload = line.slice(6).trim()
        if (payload === '[DONE]') { finishReason = finishReason || 'stop'; break }

        try {
          const chunk = JSON.parse(payload)
          const delta = chunk.choices?.[0]?.delta
          const reason = chunk.choices?.[0]?.finish_reason
          if (reason) finishReason = reason

          // Stream text chunks to client
          if (delta?.content) {
            accText += delta.content
            emit('text', { chunk: delta.content })
          }

          // Accumulate tool call deltas
          if (delta?.tool_calls) {
            for (const tc of delta.tool_calls) {
              const idx = tc.index ?? 0
              if (!accToolCalls[idx]) {
                accToolCalls[idx] = { id: tc.id || '', name: '', argsStr: '' }
              }
              if (tc.id) accToolCalls[idx].id = tc.id
              if (tc.function?.name) accToolCalls[idx].name += tc.function.name
              if (tc.function?.arguments) accToolCalls[idx].argsStr += tc.function.arguments
            }
          }
        } catch {
          // Skip malformed chunks
        }
      }
    }

    const toolCalls = Object.values(accToolCalls)

    // If the model produced text, add it to history
    if (accText || toolCalls.length > 0) {
      openaiMessages.push({
        role: 'assistant',
        content: accText || '',
        ...(toolCalls.length > 0 ? {
          tool_calls: toolCalls.map((tc) => ({
            id: tc.id,
            type: 'function',
            function: { name: tc.name, arguments: tc.argsStr },
          })),
        } : {}),
      } as ChatMessage & { tool_calls?: unknown[] })
    }

    // If no tool calls, we're done
    if (finishReason !== 'tool_calls' || toolCalls.length === 0) {
      break
    }

    // Emit each tool call as an event for the client to execute
    for (const tc of toolCalls) {
      let args: Record<string, unknown> = {}
      try { args = JSON.parse(tc.argsStr) } catch { /* ignore */ }

      emit('tool_call', { id: tc.id, name: tc.name, args })

      // For tools that don't need a result (fire-and-forget), send a placeholder result
      // The client will execute them independently
      openaiMessages.push({
        role: 'tool',
        tool_call_id: tc.id,
        content: tc.name === 'get_page_context' ? '{"note":"context already included in system prompt"}' : '{"status":"executed"}',
      } as ChatMessage)
    }
  }

  emit('done', {})
  res.end()
})

export default router
