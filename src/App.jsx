import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'

const STORAGE_KEY = 'kokoro-shiori-real-v1'

const feelingDictionary = [
  { label: 'うれしい', words: ['うれしい', '嬉しい', 'よかった', '助かった', '楽しかった', '安心した'] },
  { label: '不安', words: ['不安', '心配', '落ち着かない', 'こわい', '怖い'] },
  { label: '疲れ', words: ['疲れた', 'しんどい', 'だるい', 'へとへと', '眠い'] },
  { label: '焦り', words: ['焦る', '焦って', '間に合わない', '追われて', '急がないと'] },
  { label: '安心', words: ['安心', 'ほっとした', '落ち着いた'] },
  { label: '悲しい', words: ['悲しい', 'つらい', '寂しい', 'さみしい'] },
  { label: 'イライラ', words: ['イライラ', '腹が立つ', 'むかつく'] },
  { label: '迷い', words: ['迷う', '迷っている', '決められない'] },
]

const taskMarkers = ['しないと', 'したい', 'やる', 'やらなきゃ', 'やらないと', '返信', '予約', '提出', '買う', '連絡', '相談', '確認', '送る', '行く', '片付ける', '準備', '作る', '支払う', '払う']
const memoryMarkers = ['忘れたくない', '大切', '大事', '覚えておきたい', '残しておきたい', 'うれしかった', '嬉しかった', '助かった', '印象に残った']
const concernMarkers = ['気になる', '心配', '不安', '引っかかる', '迷っている', 'もやもや']
const happeningMarkers = ['行った', '会った', '話した', '言われた', '買った', '食べた', '見た', '聞いた', '起きた', 'あった', 'やった', '過ごした', '受けた', 'もらった', '参加した']
const relativeDateMarkers = ['今日', '明日', 'あした', '明後日', 'あさって', '今週', '来週', '再来週', '今月', '来月', '月曜', '火曜', '水曜', '木曜', '金曜', '土曜', '日曜', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日', '日曜日', '午前', '午後', '夜', '朝', '昼', 'まで', '締切', '期限']

function unique(list) {
  return [...new Set(list)]
}

function splitSentences(text) {
  return text
    .replace(/\r/g, '')
    .split(/[。！？\n]+/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function extractPeople(text) {
  const matches = text.match(/([一-龥ぁ-んァ-ヶーA-Za-z]+?(?:さん|くん|ちゃん|先生|先輩))/g) || []
  return unique(matches.map((name) => name.trim())).slice(0, 10)
}

function extractFeelings(text) {
  return feelingDictionary
    .filter((item) => item.words.some((word) => text.includes(word)))
    .map((item) => item.label)
}

function extractTasks(sentences) {
  return unique(sentences.filter((sentence) => taskMarkers.some((marker) => sentence.includes(marker)))).slice(0, 8)
}

function extractMemories(sentences) {
  return unique(sentences.filter((sentence) => memoryMarkers.some((marker) => sentence.includes(marker)))).slice(0, 8)
}

function extractConcerns(sentences) {
  return unique(sentences.filter((sentence) => concernMarkers.some((marker) => sentence.includes(marker)))).slice(0, 8)
}

function extractHappenings(sentences) {
  return unique(sentences.filter((sentence) => happeningMarkers.some((marker) => sentence.includes(marker)))).slice(0, 8)
}

function extractScheduleCandidates(sentences) {
  return unique(sentences.filter((sentence) => relativeDateMarkers.some((marker) => sentence.includes(marker)))).slice(0, 8)
}

function buildGoogleCalendarLink(text) {
  const base = 'https://calendar.google.com/calendar/render?action=TEMPLATE'
  return `${base}&text=${encodeURIComponent(text.slice(0, 80))}`
}

function buildSummary({ feelings, tasks, people, memories, concerns, happenings, scheduleCandidates }) {
  const parts = []
  if (feelings.length) parts.push(`気持ち: ${feelings.join('・')}`)
  if (happenings.length) parts.push(`起きたこと: ${happenings.length}件`)
  if (tasks.length) parts.push(`やること: ${tasks.length}件`)
  if (scheduleCandidates.length) parts.push(`予定候補: ${scheduleCandidates.length}件`)
  if (people.length) parts.push(`人: ${people.join('、')}`)
  if (memories.length) parts.push('忘れたくないことがあります')
  if (!parts.length && concerns.length) parts.push('気になっていることがあります')
  return parts[0] || '今日の記録を残しました'
}

function analyzeText(text) {
  const sentences = splitSentences(text)
  const feelings = extractFeelings(text)
  const tasks = extractTasks(sentences)
  const people = extractPeople(text)
  const memories = extractMemories(sentences)
  const concerns = extractConcerns(sentences)
  const happenings = extractHappenings(sentences)
  const scheduleCandidates = extractScheduleCandidates(sentences)
  return {
    feelings,
    tasks,
    people,
    memories,
    concerns,
    happenings,
    scheduleCandidates,
    summary: buildSummary({ feelings, tasks, people, memories, concerns, happenings, scheduleCandidates }),
  }
}

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveEntries(entries) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
}

function formatDate(value) {
  return new Intl.DateTimeFormat('ja-JP', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function formatDay(value) {
  return new Intl.DateTimeFormat('ja-JP', {
    month: 'numeric',
    day: 'numeric',
  }).format(new Date(value))
}

function formatDuration(seconds) {
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0')
  const remain = String(seconds % 60).padStart(2, '0')
  return `${minutes}:${remain}`
}

function StatCard({ label, value, hint }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {hint ? <div className="stat-hint">{hint}</div> : null}
    </div>
  )
}

function SectionCard({ title, children, muted = false }) {
  return (
    <section className={`section-card ${muted ? 'muted' : ''}`}>
      {title ? <div className="section-title">{title}</div> : null}
      {children}
    </section>
  )
}

function TagList({ items, emptyText, tone = 'soft' }) {
  if (!items.length) return <p className="empty-text">{emptyText}</p>
  return (
    <div className="tag-list">
      {items.map((item) => (
        <span className={`tag ${tone}`} key={item}>
          {item}
        </span>
      ))}
    </div>
  )
}

function App() {
  const [view, setView] = useState('home')
  const [entries, setEntries] = useState(() => loadEntries())
  const [draft, setDraft] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [recordSeconds, setRecordSeconds] = useState(0)
  const [speechMessage, setSpeechMessage] = useState('考えたことを、そのまま全部話してください。あとでこちらで整理します。')
  const [audioPreviewUrl, setAudioPreviewUrl] = useState('')
  const [audioBlob, setAudioBlob] = useState(null)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [serverStatus, setServerStatus] = useState('未確認')

  const mediaRecorderRef = useRef(null)
  const mediaChunksRef = useRef([])
  const timerRef = useRef(null)

  useEffect(() => {
    saveEntries(entries)
  }, [entries])

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        setServerStatus(data.transcription === 'enabled' ? '文字起こしサーバー接続中' : '録音は可能・文字起こし鍵未設定')
      })
      .catch(() => {
        setServerStatus('静的版: 文字起こしサーバー未接続')
      })
  }, [])

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl)
    }
  }, [audioPreviewUrl])

  const draftAnalysis = useMemo(() => analyzeText(draft), [draft])

  const peopleIndex = useMemo(() => {
    const map = new Map()
    entries.forEach((entry) => {
      entry.people.forEach((person) => {
        const current = map.get(person) || { name: person, count: 0, lastSeen: entry.createdAt, notes: [] }
        current.count += 1
        current.lastSeen = new Date(entry.createdAt) > new Date(current.lastSeen) ? entry.createdAt : current.lastSeen
        current.notes = unique([...current.notes, entry.summary])
        map.set(person, current)
      })
    })
    return [...map.values()].sort((a, b) => new Date(b.lastSeen) - new Date(a.lastSeen))
  }, [entries])

  const memoriesIndex = useMemo(() => {
    const items = []
    entries.forEach((entry) => {
      entry.memories.forEach((memory, index) => {
        items.push({ id: `${entry.id}-memory-${index}`, text: memory, date: entry.createdAt, summary: entry.summary })
      })
      if (entry.starred) {
        items.push({ id: `${entry.id}-star`, text: entry.summary, date: entry.createdAt, summary: '大切に残した記録' })
      }
    })
    return items.sort((a, b) => new Date(b.date) - new Date(a.date))
  }, [entries])

  const feelingCounts = useMemo(() => {
    const map = new Map()
    entries.forEach((entry) => {
      entry.feelings.forEach((feeling) => map.set(feeling, (map.get(feeling) || 0) + 1))
    })
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [entries])

  const weeklyCount = useMemo(() => {
    const sevenDaysAgo = Date.now() - 1000 * 60 * 60 * 24 * 7
    return entries.filter((entry) => new Date(entry.createdAt).getTime() >= sevenDaysAgo).length
  }, [entries])

  async function startRecording() {
    if (audioPreviewUrl) {
      URL.revokeObjectURL(audioPreviewUrl)
      setAudioPreviewUrl('')
    }
    setAudioBlob(null)
    setDraft('')
    setRecordSeconds(0)
    setIsRecording(true)
    setSpeechMessage('録音中です。思ったことを、そのまま長く話してください。')
    timerRef.current = window.setInterval(() => {
      setRecordSeconds((prev) => prev + 1)
    }, 1000)

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      mediaChunksRef.current = []
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) mediaChunksRef.current.push(event.data)
      }
      recorder.onstop = async () => {
        const blob = new Blob(mediaChunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        stream.getTracks().forEach((track) => track.stop())
        setAudioBlob(blob)
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob)
          setAudioPreviewUrl(url)
          await transcribeAudio(blob)
        }
      }
      recorder.start()
      mediaRecorderRef.current = recorder
    } catch {
      setSpeechMessage('マイクの許可が必要です。許可後にもう一度試してください。')
      setIsRecording(false)
      if (timerRef.current) window.clearInterval(timerRef.current)
    }
  }

  function stopRecording() {
    setIsRecording(false)
    if (timerRef.current) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
      setSpeechMessage('録音を止めました。文字起こしを進めています。')
    }
  }

  async function transcribeAudio(blob = audioBlob) {
    if (!blob) return
    setIsTranscribing(true)
    setSpeechMessage('文字起こし中です。少し待ってください。')
    try {
      const formData = new FormData()
      formData.append('audio', blob, 'recording.webm')
      const response = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || '文字起こしに失敗しました')
      setDraft(data.text || '')
      setSpeechMessage('文字起こしが終わりました。内容を確認して保存できます。')
    } catch (error) {
      setSpeechMessage(`文字起こしに失敗しました。${error.message}。手で直すこともできます。`)
    } finally {
      setIsTranscribing(false)
    }
  }

  function clearDraft() {
    setDraft('')
    setAudioBlob(null)
    setRecordSeconds(0)
    if (audioPreviewUrl) {
      URL.revokeObjectURL(audioPreviewUrl)
      setAudioPreviewUrl('')
    }
    setSpeechMessage('下書きを消しました。もう一度自由に話してください。')
  }

  function createEntry() {
    const finalText = draft.trim()
    if (!finalText) return
    const analysis = analyzeText(finalText)
    const entry = {
      id: `entry-${Date.now()}`,
      createdAt: new Date().toISOString(),
      text: finalText,
      starred: analysis.memories.length > 0,
      hasAudio: Boolean(audioBlob || audioPreviewUrl),
      ...analysis,
    }
    setEntries((prev) => [entry, ...prev])
    setDraft('')
    setAudioBlob(null)
    setRecordSeconds(0)
    if (audioPreviewUrl) {
      URL.revokeObjectURL(audioPreviewUrl)
      setAudioPreviewUrl('')
    }
    setSpeechMessage('記録を保存しました。')
    setView('records')
  }

  function toggleStar(id) {
    setEntries((prev) => prev.map((entry) => (entry.id === id ? { ...entry, starred: !entry.starred } : entry)))
  }

  function deleteEntry(id) {
    setEntries((prev) => prev.filter((entry) => entry.id !== id))
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `kokoro-shiori-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  function renderHome() {
    const latest = entries[0]
    const starredEntries = entries.filter((entry) => entry.starred).slice(0, 4)
    return (
      <div className="view-stack">
        <SectionCard>
          <p className="eyebrow">今の気持ちに消されないように、大切なことを残します</p>
          <h1 className="hero-title">こころのしおり</h1>
          <p className="hero-copy">考えたことを、そのまま全部話してください。録音のあとで文字にして、気持ち・出来事・やること・人・忘れたくないことに整理します。</p>
          <button className="primary-button large" onClick={() => setView('capture')}>話して記録する</button>
          <div className="server-status">{serverStatus}</div>
        </SectionCard>

        <div className="stats-grid">
          <StatCard label="今週の記録" value={`${weeklyCount}件`} hint="少しずつ残せます" />
          <StatCard label="人の記録" value={`${peopleIndex.length}人`} hint="名前をあとで見返せます" />
          <StatCard label="忘れたくないこと" value={`${memoriesIndex.length}件`} hint="別に守って残します" />
        </div>

        <SectionCard title="前回のまとめ" muted>
          {latest ? (
            <>
              <p className="summary-text">{latest.summary}</p>
              <div className="mini-meta">{formatDate(latest.createdAt)}</div>
              <TagList items={latest.feelings} emptyText="気持ちの言葉はまだありません" tone="rose" />
            </>
          ) : <p className="empty-text">まだ記録はありません。長めに話してかまいません。</p>}
        </SectionCard>

        <SectionCard title="大切に残した記録" muted>
          {starredEntries.length ? (
            <div className="simple-list">
              {starredEntries.map((entry) => (
                <button className="list-button" key={entry.id} onClick={() => setView('records')}>
                  <span>{entry.summary}</span>
                  <small>{formatDay(entry.createdAt)}</small>
                </button>
              ))}
            </div>
          ) : <p className="empty-text">「忘れたくない」「大切だった」と話した内容がここに残ります。</p>}
        </SectionCard>
      </div>
    )
  }

  function renderCapture() {
    return (
      <div className="view-stack">
        <SectionCard>
          <div className="capture-header">
            <div>
              <p className="eyebrow">録音してから、しっかり文字にします</p>
              <h2 className="section-heading">今日のことを残す</h2>
            </div>
            <div className={`mic-dot ${isRecording ? 'live' : ''}`}>{isRecording ? '録音中' : '待機中'}</div>
          </div>

          <div className="timer-box">録音時間 {formatDuration(recordSeconds)}</div>
          <p className="helper-text">考えたこと、起きたこと、人の名前、忘れたくないことを、そのまま全部話してください。あとでこちらで整理します。</p>

          <div className="button-row">
            <button className="primary-button" onClick={isRecording ? stopRecording : startRecording}>
              {isRecording ? '話し終わる' : '録音を始める'}
            </button>
            <button className="ghost-button" onClick={clearDraft}>下書きを消す</button>
            {audioBlob ? <button className="ghost-button" onClick={() => transcribeAudio()}>もう一度文字にする</button> : null}
          </div>

          <p className="speech-message">{speechMessage}</p>
          {isTranscribing ? <div className="interim-box">文字起こし中です…</div> : null}
          {audioPreviewUrl ? (
            <div className="sub-block">
              <div className="label-small">録音の確認</div>
              <audio controls className="audio-player" src={audioPreviewUrl} />
            </div>
          ) : null}

          <textarea
            className="entry-box"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="ここに文字起こし結果が入ります。必要なら手で直してください。"
          />

          <div className="button-row bottom-gap">
            <button className="primary-button large" onClick={createEntry}>この内容を残す</button>
          </div>
        </SectionCard>

        <SectionCard title="自動整理" muted>
          <p className="summary-text">{draft ? draftAnalysis.summary : '録音して止めると、ここに自動整理した結果が出ます。'}</p>
          <div className="analysis-grid">
            <div><div className="label-small">今の気持ち</div><TagList items={draftAnalysis.feelings} emptyText="まだ見つかっていません" tone="rose" /></div>
            <div><div className="label-small">起きたこと</div><TagList items={draftAnalysis.happenings} emptyText="まだ見つかっていません" tone="mint" /></div>
            <div><div className="label-small">やること</div><TagList items={draftAnalysis.tasks} emptyText="まだ見つかっていません" tone="sky" /></div>
            <div><div className="label-small">人の名前</div><TagList items={draftAnalysis.people} emptyText="まだ見つかっていません" tone="mint" /></div>
            <div><div className="label-small">忘れたくないこと</div><TagList items={draftAnalysis.memories} emptyText="まだ見つかっていません" tone="gold" /></div>
            <div><div className="label-small">気になっていること</div><TagList items={draftAnalysis.concerns} emptyText="まだ見つかっていません" tone="soft" /></div>
            <div><div className="label-small">予定候補</div><TagList items={draftAnalysis.scheduleCandidates} emptyText="まだ見つかっていません" tone="sky" /></div>
          </div>
        </SectionCard>
      </div>
    )
  }

  function renderRecords() {
    return (
      <div className="view-stack">
        <SectionCard>
          <h2 className="section-heading">記録一覧</h2>
          <p className="helper-text">録音後の文字起こし内容を保存して見返せます。</p>
        </SectionCard>
        {entries.length ? entries.map((entry) => (
          <SectionCard key={entry.id} muted>
            <div className="record-head">
              <div>
                <div className="record-date">{formatDate(entry.createdAt)}</div>
                <div className="summary-text">{entry.summary}</div>
              </div>
              <button className={`star-button ${entry.starred ? 'active' : ''}`} onClick={() => toggleStar(entry.id)}>
                {entry.starred ? '大切に残す中' : '大切に残す'}
              </button>
            </div>
            <div className="analysis-grid compact">
              <div><div className="label-small">今の気持ち</div><TagList items={entry.feelings} emptyText="なし" tone="rose" /></div>
              <div><div className="label-small">起きたこと</div><TagList items={entry.happenings || []} emptyText="なし" tone="mint" /></div>
              <div><div className="label-small">やること</div><TagList items={entry.tasks} emptyText="なし" tone="sky" /></div>
              <div><div className="label-small">人の名前</div><TagList items={entry.people} emptyText="なし" tone="mint" /></div>
              <div><div className="label-small">忘れたくないこと</div><TagList items={entry.memories} emptyText="なし" tone="gold" /></div>
              <div><div className="label-small">気になっていること</div><TagList items={entry.concerns} emptyText="なし" tone="soft" /></div>
              <div><div className="label-small">予定候補</div><TagList items={entry.scheduleCandidates || []} emptyText="なし" tone="sky" /></div>
            </div>
            {(entry.scheduleCandidates || []).length ? <div className="sub-block"><a className="calendar-link" href={buildGoogleCalendarLink(entry.scheduleCandidates[0])} target="_blank" rel="noreferrer">Googleカレンダーで予定候補を開く</a></div> : null}
            <div className="sub-block"><div className="label-small">話した内容</div><p className="record-body">{entry.text}</p></div>
            <div className="button-row end"><button className="ghost-button danger" onClick={() => deleteEntry(entry.id)}>この記録を消す</button></div>
          </SectionCard>
        )) : <SectionCard muted><p className="empty-text">まだ記録はありません。</p></SectionCard>}
      </div>
    )
  }

  function renderPeople() {
    return (
      <div className="view-stack">
        <SectionCard>
          <h2 className="section-heading">人の記録</h2>
          <p className="helper-text">話の中に出てきた人の名前を自動でまとめます。</p>
        </SectionCard>
        {peopleIndex.length ? peopleIndex.map((person) => (
          <SectionCard key={person.name} muted>
            <div className="record-head">
              <div>
                <div className="summary-text">{person.name}</div>
                <div className="mini-meta">最近の記録: {formatDay(person.lastSeen)}</div>
              </div>
              <span className="pill">{person.count}回</span>
            </div>
            <div className="simple-list">{person.notes.slice(0, 3).map((note) => <div className="list-card" key={`${person.name}-${note}`}>{note}</div>)}</div>
          </SectionCard>
        )) : <SectionCard muted><p className="empty-text">「田中さん」「山田先生」のように話すとここに残ります。</p></SectionCard>}
      </div>
    )
  }

  function renderMemories() {
    return (
      <div className="view-stack">
        <SectionCard>
          <h2 className="section-heading">忘れたくないこと</h2>
          <p className="helper-text">今の気持ちとは別に、大切なことだけをまとめて守ります。</p>
        </SectionCard>
        {memoriesIndex.length ? memoriesIndex.map((memory) => (
          <SectionCard key={memory.id} muted>
            <div className="record-head">
              <div className="summary-text">{memory.text}</div>
              <span className="mini-meta">{formatDay(memory.date)}</span>
            </div>
            <p className="record-body small">{memory.summary}</p>
          </SectionCard>
        )) : <SectionCard muted><p className="empty-text">「忘れたくない」「大切だった」と話した内容がここに残ります。</p></SectionCard>}
      </div>
    )
  }

  function renderTrends() {
    return (
      <div className="view-stack">
        <SectionCard>
          <h2 className="section-heading">振り返り</h2>
          <p className="helper-text">自分の流れを、やさしく見返すための画面です。</p>
        </SectionCard>
        <div className="stats-grid">
          <StatCard label="記録の合計" value={`${entries.length}件`} hint="少しずつ積み重ねた分" />
          <StatCard label="やることの合計" value={`${entries.reduce((sum, item) => sum + item.tasks.length, 0)}件`} hint="行動につながる言葉" />
          <StatCard label="予定候補" value={`${entries.reduce((sum, item) => sum + (item.scheduleCandidates?.length || 0), 0)}件`} hint="締切や予定を拾います" />
        </div>
        <SectionCard title="よく出た気持ち" muted>
          {feelingCounts.length ? <div className="simple-list">{feelingCounts.map(([label, count]) => <div className="list-card two-line" key={label}><strong>{label}</strong><small>{count}回出てきました</small></div>)}</div> : <p className="empty-text">記録が増えると、ここに流れが見えてきます。</p>}
        </SectionCard>
        <SectionCard title="最近の予定候補" muted>
          {entries.some((entry) => (entry.scheduleCandidates || []).length) ? <div className="simple-list">{entries.filter((entry) => (entry.scheduleCandidates || []).length).slice(0, 5).map((entry) => <div className="list-card two-line" key={`${entry.id}-schedule`}><strong>{entry.scheduleCandidates[0]}</strong><a className="calendar-link inline" href={buildGoogleCalendarLink(entry.scheduleCandidates[0])} target="_blank" rel="noreferrer">カレンダー</a></div>)}</div> : <p className="empty-text">日付や締切が出てくると、ここに予定候補が出ます。</p>}
        </SectionCard>
        <SectionCard title="データを書き出す" muted>
          <p className="helper-text">記録をJSONで保存して、あとで別の場所でも扱えます。</p>
          <button className="primary-button" onClick={exportData}>記録を書き出す</button>
        </SectionCard>
      </div>
    )
  }

  const navigationItems = [
    { key: 'home', label: 'ホーム' },
    { key: 'capture', label: '話す' },
    { key: 'records', label: '記録' },
    { key: 'people', label: '人' },
    { key: 'memories', label: '大切' },
    { key: 'trends', label: '振り返り' },
  ]

  const views = {
    home: renderHome(),
    capture: renderCapture(),
    records: renderRecords(),
    people: renderPeople(),
    memories: renderMemories(),
    trends: renderTrends(),
  }

  return (
    <div className="app-shell">
      <main className="phone-frame">{views[view]}</main>
      <nav className="bottom-nav">
        {navigationItems.map((item) => (
          <button key={item.key} className={`nav-button ${view === item.key ? 'active' : ''}`} onClick={() => setView(item.key)}>
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  )
}

export default App
