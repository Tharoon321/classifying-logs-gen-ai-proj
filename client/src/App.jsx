import { useState } from 'react'
import './App.css'

const normalizeBase = (baseUrl) => {
  const trimmed = baseUrl.trim()
  if (!trimmed) return ''
  return trimmed.endsWith('/') ? trimmed.slice(0, -1) : trimmed
}

const getContentType = (response) =>
  response.headers.get('content-type') || ''

const parseCsvRows = (text) => {
  const rows = []
  let row = []
  let cell = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (char === '"') {
      if (inQuotes && text[i + 1] === '"') {
        cell += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
      continue
    }

    if (!inQuotes && (char === '\n' || char === '\r')) {
      if (char === '\r' && text[i + 1] === '\n') {
        i += 1
      }
      row.push(cell)
      cell = ''
      if (row.some((value) => value.trim() !== '')) {
        rows.push(row)
      }
      row = []
      continue
    }

    if (!inQuotes && char === ',') {
      row.push(cell)
      cell = ''
      continue
    }

    cell += char
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell)
    if (row.some((value) => value.trim() !== '')) {
      rows.push(row)
    }
  }

  return rows
}

const parseCsvRecords = (text) => {
  const rows = parseCsvRows(text)
  if (!rows.length) return []
  const headers = rows[0].map((value) =>
    value.replace(/^\uFEFF/, '').trim(),
  )

  return rows.slice(1).map((row) => {
    const record = {}
    headers.forEach((header, index) => {
      if (header) {
        record[header] = (row[index] || '').trim()
      }
    })
    return record
  })
}

const readSuccessPayload = async (response) => {
  const contentType = getContentType(response)
  if (contentType.includes('application/json')) {
    const payload = await response.json()
    return { results: payload.results || [] }
  }
  const text = await response.text()
  const records = parseCsvRecords(text)
  if (!records.length) {
    const snippet = text.trim().slice(0, 140)
    throw new Error(
      snippet
        ? `Unexpected response: ${snippet}`
        : 'Unexpected response from the API.',
    )
  }
  return { results: records }
}

const readErrorMessage = async (response) => {
  const contentType = getContentType(response)
  if (contentType.includes('application/json')) {
    const payload = await response.json().catch(() => ({}))
    return payload.detail || 'Request failed.'
  }
  const text = await response.text().catch(() => '')
  const snippet = text.trim().slice(0, 140)
  return snippet ? `Request failed: ${snippet}` : 'Request failed.'
}

const CSV_HEADERS = ['source', 'log_message', 'target_label']

const escapeCsvValue = (value) => {
  const text = String(value ?? '')
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

const buildCsv = (rows) => {
  const lines = [CSV_HEADERS.join(',')]
  rows.forEach((row) => {
    const line = CSV_HEADERS.map((header) =>
      escapeCsvValue(row?.[header]),
    )
    lines.push(line.join(','))
  })
  return lines.join('\r\n')
}

function App() {
  const [selectedFile, setSelectedFile] = useState(null)
  const [results, setResults] = useState([])
  const [error, setError] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [inputKey, setInputKey] = useState(0)

  const apiBase = normalizeBase(import.meta.env.VITE_API_BASE_URL || '')
  const buildApiUrl = (path) => (apiBase ? `${apiBase}${path}` : path)

  const hasResults = results.length > 0
  const isBusy = isUploading || isDownloading

  const handleFileChange = (event) => {
    const nextFile = event.target.files?.[0] || null
    setSelectedFile(nextFile)
    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!selectedFile) {
      setError('Choose a CSV file to classify.')
      return
    }

    if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
      setError('File must be a .csv.')
      return
    }

    setIsUploading(true)
    setError('')

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)

      const response = await fetch(buildApiUrl('/classify/'), {
        method: 'POST',
        headers: {
          Accept: 'application/json',
        },
        body: formData,
      })

      if (!response.ok) {
        const message = await readErrorMessage(response)
        throw new Error(message)
      }

      const payload = await readSuccessPayload(response)
      setResults(payload.results || [])
      setSelectedFile(null)
      setInputKey((prev) => prev + 1)
    } catch (err) {
      if (err instanceof TypeError) {
        setError(
          apiBase
            ? `Failed to reach ${apiBase}.`
            : 'Failed to reach the API.',
        )
      } else {
        setError(err?.message || 'Something went wrong while classifying.')
      }
    } finally {
      setIsUploading(false)
    }
  }

  const handleDownload = async () => {
    setIsDownloading(true)
    setError('')

    try {
      if (!hasResults) {
        throw new Error('Upload a CSV first.')
      }

      const csv = buildCsv(results)
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'classified_output.csv'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      setError(err?.message || 'Unable to download the file.')
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <div className="app">
      <header className="title-bar">
        <h1>GenAI log classification with Regex, BERT, and LLM</h1>
      </header>
      <section className="chat-shell">
        <div className="chat-feed" role="log" aria-live="polite">
          {results.map((row, index) => (
            <div key={`${row.source}-${index}`} className="chat-group">
              <div className="bubble user">
                <div className="bubble-text">{row.log_message}</div>
              </div>
              <div className="bubble bot">
                <div className="bubble-text">
                  {row.target_label || 'Unclassified'}
                </div>
              </div>
            </div>
          ))}
          {error && (
            <div className="bubble bot error" role="alert">
              <div className="bubble-text">{error}</div>
            </div>
          )}
        </div>
        <form className="chat-input" onSubmit={handleSubmit}>
          <label className="file-pill" aria-label="Select CSV file">
            <input
              key={inputKey}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              disabled={isBusy}
            />
            <span className="file-name">
              {selectedFile?.name || 'Select CSV'}
            </span>
          </label>
          <button
            className="action upload"
            type="submit"
            disabled={isBusy || !selectedFile}
          >
            {isUploading ? 'Uploading...' : 'Upload'}
          </button>
          <button
            className="action download"
            type="button"
            onClick={handleDownload}
            disabled={!hasResults || isDownloading}
          >
            {isDownloading ? 'Preparing...' : 'Download'}
          </button>
        </form>
      </section>
    </div>
  )
}

export default App
