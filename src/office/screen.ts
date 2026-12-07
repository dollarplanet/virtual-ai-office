export type ScreenPlayback = 'once' | 'loop'

export type ScreenSource =
  | { mode: 'tasks' }
  | { mode: 'youtube'; videoId: string; playback: ScreenPlayback }

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/

/**
 * Terima URL YouTube (watch, youtu.be, shorts, embed, live) atau ID video
 * langsung. Hanya domain YouTube yang diterima supaya layar tidak bisa
 * dipakai untuk menampilkan iframe sembarangan.
 */
export function parseYouTubeId(input: string): string | null {
  const value = input.trim()
  if (!value) return null
  if (YOUTUBE_ID.test(value)) return value

  let url: URL
  try {
    url = new URL(
      value.startsWith('http://') || value.startsWith('https://')
        ? value
        : `https://${value}`,
    )
  } catch {
    return null
  }

  const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '')

  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0]
    return id && YOUTUBE_ID.test(id) ? id : null
  }

  const isYouTube =
    host === 'youtube.com' ||
    host.endsWith('.youtube.com') ||
    host === 'youtube-nocookie.com' ||
    host.endsWith('.youtube-nocookie.com')
  if (!isYouTube) return null

  const fromQuery = url.searchParams.get('v')
  if (fromQuery && YOUTUBE_ID.test(fromQuery)) return fromQuery

  const segments = url.pathname.split('/').filter(Boolean)
  if (
    segments.length >= 2 &&
    ['embed', 'shorts', 'live', 'v'].includes(segments[0])
  ) {
    const id = segments[1]
    return YOUTUBE_ID.test(id) ? id : null
  }

  return null
}
