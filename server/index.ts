import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import chatRouter from './routes/chat.js'

const app = express()
const PORT = process.env.PORT || 3200

app.use(cors())
app.use(express.json())

app.use('/api', chatRouter)

// Signed URL endpoint for secure ElevenLabs agent authentication
app.get('/api/signed-url', async (_req, res) => {
  const apiKey = process.env.ELEVENLABS_API_KEY
  const agentId = process.env.AGENT_ID

  if (!apiKey || !agentId) {
    res.status(500).json({ error: 'Missing ELEVENLABS_API_KEY or AGENT_ID' })
    return
  }

  try {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${agentId}`,
      {
        headers: {
          'xi-api-key': apiKey,
        },
      }
    )

    if (!response.ok) {
      const text = await response.text()
      console.error('ElevenLabs signed URL error:', response.status, text)
      res.status(response.status).json({ error: 'Failed to get signed URL' })
      return
    }

    const data = await response.json() as { signed_url: string }
    res.json({ signedUrl: data.signed_url })
  } catch (error) {
    console.error('Signed URL error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.listen(PORT, () => {
  console.log(`[Onboarder Server] Running on http://localhost:${PORT}`)
})
