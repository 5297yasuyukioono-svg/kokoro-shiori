import express from 'express'
import multer from 'multer'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const app = express()
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } })
const PORT = process.env.PORT || 3000
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || ''
const TRANSCRIBE_MODEL = process.env.TRANSCRIBE_MODEL || 'gpt-4o-mini-transcribe'

app.use(express.json({ limit: '2mb' }))

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    transcription: OPENAI_API_KEY ? 'enabled' : 'disabled',
    model: OPENAI_API_KEY ? TRANSCRIBE_MODEL : null,
  })
})

app.post('/api/transcribe', upload.single('audio'), async (req, res) => {
  try {
    if (!OPENAI_API_KEY) {
      return res.status(503).json({ error: '文字起こしサーバーの鍵が未設定です' })
    }
    if (!req.file) {
      return res.status(400).json({ error: '音声ファイルが見つかりません' })
    }

    const form = new FormData()
    const audioFile = new File([req.file.buffer], req.file.originalname || 'recording.webm', {
      type: req.file.mimetype || 'audio/webm',
    })
    form.append('file', audioFile)
    form.append('model', TRANSCRIBE_MODEL)
    form.append('language', 'ja')
    form.append('response_format', 'json')

    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: form,
    })

    const data = await response.json()
    if (!response.ok) {
      return res.status(response.status).json({ error: data?.error?.message || '文字起こしAPIで失敗しました' })
    }

    return res.json({ text: data.text || '' })
  } catch (error) {
    return res.status(500).json({ error: error.message || '文字起こし中にエラーが起きました' })
  }
})

const distPath = path.join(__dirname, 'dist')
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath))
  app.use((_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'))
  })
}

app.listen(PORT, () => {
  console.log(`kokoro-shiori server listening on http://localhost:${PORT}`)
})
