import { useEffect, useRef, useState } from 'react'
import {
  Check,
  Copy,
  Flame,
  Loader2,
  RefreshCw,
  Sparkles,
  Square,
  TvMinimalPlay,
  Volume2,
} from 'lucide-react'
import { API_BASE_URL } from '#/lib/auth-client'

export interface RoastApiResponse {
  success: boolean
  message?: string
  videos?: unknown
  roast?: unknown
}

interface VideoEvidence {
  id: string
  title: string
  channelTitle?: string
  thumbnailUrl?: string
}

/**
 * Extracts readable roast text from the OpenAI Responses API output item
 * or plain string returned by POST /roast.
 */
export function extractRoastText(roast: unknown): string {
  if (!roast) return ''
  if (typeof roast === 'string') return roast.trim()

  if (typeof roast === 'object') {
    const record = roast as Record<string, unknown>

    if (Array.isArray(record.content)) {
      const parts = record.content
        .map((item) => {
          if (typeof item === 'string') return item
          if (item && typeof item === 'object') {
            const c = item as Record<string, unknown>
            if (typeof c.text === 'string') return c.text
            if (typeof c.value === 'string') return c.value
          }
          return ''
        })
        .filter(Boolean)

      if (parts.length > 0) return parts.join('\n\n').trim()
    }

    if (typeof record.output_text === 'string') return record.output_text.trim()
    if (typeof record.text === 'string') return record.text.trim()
    if (typeof record.message === 'string') return record.message.trim()
  }

  return ''
}

/**
 * Extracts YouTube video metadata if the YouTube Data API items array is present.
 */
function extractVideoEvidence(videos: unknown): VideoEvidence[] {
  if (!videos || typeof videos !== 'object') return []

  const rawItems = Array.isArray(videos)
    ? videos
    : (videos as Record<string, unknown>).items

  if (!Array.isArray(rawItems)) return []

  const results: VideoEvidence[] = []
  for (let i = 0; i < rawItems.length && results.length < 6; i++) {
    const item = rawItems[i]
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    const snippet =
      rec.snippet && typeof rec.snippet === 'object'
        ? (rec.snippet as Record<string, unknown>)
        : null

    const title =
      (snippet && typeof snippet.title === 'string' && snippet.title) ||
      (typeof rec.title === 'string' ? rec.title : '')

    if (!title) continue

    const thumbnails =
      snippet?.thumbnails && typeof snippet.thumbnails === 'object'
        ? (snippet.thumbnails as Record<string, unknown>)
        : null
    const thumbObj = (thumbnails?.medium ??
      thumbnails?.high ??
      thumbnails?.default) as Record<string, unknown> | undefined

    results.push({
      id: typeof rec.id === 'string' ? rec.id : `video-${i}`,
      title,
      channelTitle:
        snippet && typeof snippet.channelTitle === 'string'
          ? snippet.channelTitle
          : undefined,
      thumbnailUrl:
        thumbObj && typeof thumbObj.url === 'string' ? thumbObj.url : undefined,
    })
  }

  return results
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = []
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong
          key={match.index}
          className="font-semibold text-[#ffffff]"
        >
          {token.slice(2, -2)}
        </strong>,
      )
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={match.index} className="italic text-[#f7d8d2]">
          {token.slice(1, -1)}
        </em>,
      )
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={match.index}
          className="rounded bg-[#26262c] px-1.5 py-0.5 text-[0.9em] text-[#ffb4a8]"
        >
          {token.slice(1, -1)}
        </code>,
      )
    }
    lastIndex = match.index + token.length
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex))
  }

  return nodes
}

type RoastBlock =
  | { type: 'heading'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'paragraph'; text: string }

function parseRoastBlocks(rawText: string): RoastBlock[] {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n')
  const blocks: RoastBlock[] = []
  let paragraphLines: string[] = []
  let listItems: string[] = []
  let listOrdered = false

  function flushParagraph() {
    if (paragraphLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paragraphLines.join(' ') })
      paragraphLines = []
    }
  }

  function flushList() {
    if (listItems.length > 0) {
      blocks.push({ type: 'list', ordered: listOrdered, items: listItems })
      listItems = []
    }
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()

    if (!line) {
      flushParagraph()
      flushList()
      continue
    }

    const headingMatch = line.match(/^#{1,3}\s+(.+)$/)
    if (headingMatch) {
      flushParagraph()
      flushList()
      blocks.push({ type: 'heading', text: headingMatch[1] })
      continue
    }

    const quoteMatch = line.match(/^>\s+(.+)$/)
    if (quoteMatch) {
      flushParagraph()
      flushList()
      blocks.push({ type: 'quote', text: quoteMatch[1] })
      continue
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/)
    const orderedMatch = line.match(/^\d+[.)]\s+(.+)$/)
    if (bulletMatch || orderedMatch) {
      flushParagraph()
      const isOrdered = Boolean(orderedMatch)
      if (listItems.length > 0 && listOrdered !== isOrdered) {
        flushList()
      }
      listOrdered = isOrdered
      listItems.push((bulletMatch?.[1] ?? orderedMatch?.[1] ?? '').trim())
      continue
    }

    flushList()
    paragraphLines.push(line)
  }

  flushParagraph()
  flushList()

  return blocks
}

export function RoastResult({
  data,
  onRoastAgain,
  isRoasting,
}: {
  data: RoastApiResponse
  onRoastAgain: () => void
  isRoasting: boolean
}) {
  const [copied, setCopied] = useState(false)
  const [speakingState, setSpeakingState] = useState<
    'idle' | 'loading' | 'playing'
  >('idle')
  const [speakError, setSpeakError] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audioUrlRef = useRef<string | null>(null)

  const roastText = extractRoastText(data.roast)
  const blocks = parseRoastBlocks(roastText)
  const evidence = extractVideoEvidence(data.videos)

  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current = null
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current)
      audioUrlRef.current = null
    }
    setSpeakingState('idle')
  }

  useEffect(() => {
    stopAudio()
    setSpeakError(null)
    return () => {
      stopAudio()
    }
  }, [data])

  async function handleSpeak() {
    if (!roastText) return

    if (speakingState === 'playing') {
      stopAudio()
      return
    }

    setSpeakError(null)
    setSpeakingState('loading')

    try {
      const response = await fetch(`${API_BASE_URL}/speak`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: roastText }),
      })

      if (!response.ok) {
        const errData = (await response.json().catch(() => null)) as {
          message?: string
        } | null
        setSpeakError(errData?.message || 'Could not generate roast audio.')
        setSpeakingState('idle')
        return
      }

      const audioBlob = await response.blob()
      const audioUrl = URL.createObjectURL(audioBlob)
      audioUrlRef.current = audioUrl

      const audio = new Audio(audioUrl)
      audioRef.current = audio

      audio.onended = () => stopAudio()
      audio.onerror = () => {
        stopAudio()
        setSpeakError('Failed to play roast audio.')
      }

      await audio.play()
      setSpeakingState('playing')
    } catch {
      stopAudio()
      setSpeakError('Could not reach the speak service.')
    }
  }

  async function handleCopy() {
    if (!roastText) return
    try {
      await navigator.clipboard.writeText(roastText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <article
      aria-live="polite"
      className="roast-reveal mt-8 overflow-hidden rounded-2xl border border-[#e63926]/35 bg-[#141418] shadow-[0_20px_50px_-20px_rgba(230,57,38,0.28)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#26262c] bg-[#1a1517] px-6 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#e63926] text-white shadow-[0_6px_18px_-4px_rgba(230,57,38,0.65)]">
            <Flame className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight text-[#f7f5f0]">
              The Roast Verdict
            </h2>
            <p className="text-xs text-[#d6b6b0]">
              Based on your YouTube liked videos
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSpeak}
            disabled={!roastText || speakingState === 'loading'}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#2f2f37] bg-[#16161b] px-3 py-1.5 text-xs font-medium text-[#f7f5f0] transition-colors hover:border-[#464652] hover:bg-[#1e1e24] disabled:opacity-50"
          >
            {speakingState === 'loading' ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#ffb4a8]" />
                <span>Generating...</span>
              </>
            ) : speakingState === 'playing' ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current text-[#e63926]" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5 text-[#a6a29a]" />
                <span>Speak</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!roastText}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#2f2f37] bg-[#16161b] px-3 py-1.5 text-xs font-medium text-[#f7f5f0] transition-colors hover:border-[#464652] hover:bg-[#1e1e24] disabled:opacity-50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#a6a29a]" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRoastAgain}
            disabled={isRoasting}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#e63926]/40 bg-[#e63926]/15 px-3 py-1.5 text-xs font-semibold text-[#ffb4a8] transition-colors hover:bg-[#e63926]/25 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRoasting ? 'animate-spin' : ''}`}
            />
            <span>Roast Again</span>
          </button>
        </div>
      </div>

      <div className="px-6 py-6 sm:px-8 sm:py-7">
        {speakError ? (
          <p className="mb-4 rounded-lg border border-[#e63926]/35 bg-[#e63926]/10 px-3 py-2 text-xs text-[#f0b9b1]">
            {speakError}
          </p>
        ) : null}
        {blocks.length > 0 ? (
          <div className="max-w-[68ch] space-y-4 text-[15px] leading-relaxed text-[#ece8e1]">
            {blocks.map((block, index) => {
              if (block.type === 'heading') {
                return (
                  <h3
                    key={index}
                    className="pt-2 font-display text-lg font-bold tracking-tight text-[#ffffff]"
                  >
                    {renderInlineFormatting(block.text)}
                  </h3>
                )
              }

              if (block.type === 'quote') {
                return (
                  <blockquote
                    key={index}
                    className="rounded-xl border border-[#e63926]/25 bg-[#1b1517] px-4 py-3 text-[#f7d8d2] italic"
                  >
                    {renderInlineFormatting(block.text)}
                  </blockquote>
                )
              }

              if (block.type === 'list') {
                const ListTag = block.ordered ? 'ol' : 'ul'
                return (
                  <ListTag
                    key={index}
                    className={`space-y-2.5 pl-5 ${
                      block.ordered ? 'list-decimal' : 'list-disc'
                    } marker:text-[#e63926]`}
                  >
                    {block.items.map((item, itemIdx) => (
                      <li key={itemIdx} className="pl-1">
                        {renderInlineFormatting(item)}
                      </li>
                    ))}
                  </ListTag>
                )
              }

              return (
                <p
                  key={index}
                  className={
                    index === 0
                      ? 'text-base font-medium leading-relaxed text-[#ffffff]'
                      : ''
                  }
                >
                  {renderInlineFormatting(block.text)}
                </p>
              )
            })}
          </div>
        ) : (
          <div className="flex items-center gap-2.5 rounded-xl border border-[#2f2f37] bg-[#1a1a20] p-4 text-sm text-[#a6a29a]">
            <Sparkles className="h-4 w-4 shrink-0 text-[#e63926]" />
            <span>
              The roaster stayed silent this time. Try clicking Roast Again.
            </span>
          </div>
        )}

        {evidence.length > 0 ? (
          <div className="mt-7 border-t border-[#26262c] pt-5">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#a6a29a]">
              <TvMinimalPlay className="h-3.5 w-3.5 text-[#e63926]" />
              <span>Evidence pulled from your likes</span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {evidence.map((video) => (
                <div
                  key={video.id}
                  className="flex items-center gap-3 rounded-xl border border-[#26262c] bg-[#18181d] p-2.5"
                >
                  {video.thumbnailUrl ? (
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      className="h-11 w-18 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-11 w-14 shrink-0 items-center justify-center rounded-lg bg-[#222229] text-[#a6a29a]">
                      <TvMinimalPlay className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#f7f5f0]">
                      {video.title}
                    </p>
                    {video.channelTitle ? (
                      <p className="mt-0.5 truncate text-[11px] text-[#a6a29a]">
                        {video.channelTitle}
                      </p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </article>
  )
}
