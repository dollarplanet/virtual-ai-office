'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2, Play, RotateCcw, TriangleAlert } from 'lucide-react'
import type { ScreenPlayback } from '@/office/screen'

type YouTubePlayerInstance = {
  playVideo: () => void
  seekTo: (seconds: number, allowSeekAhead: boolean) => void
  setPlaybackQuality?: (quality: string) => void
  destroy: () => void
}

type YouTubePlayerEvent = {
  target: YouTubePlayerInstance
  data?: number
}

type YouTubePlayerOptions = {
  videoId: string
  width: number
  height: number
  playerVars: Record<string, string | number>
  events: {
    onReady: (event: YouTubePlayerEvent) => void
    onStateChange: (event: YouTubePlayerEvent) => void
    onError: (event: YouTubePlayerEvent) => void
  }
}

type YouTubeApi = {
  Player: new (
    element: HTMLElement | string,
    options: YouTubePlayerOptions,
  ) => YouTubePlayerInstance
}

declare global {
  interface Window {
    YT?: YouTubeApi
    onYouTubeIframeAPIReady?: () => void
  }
}

const PLAYER_WIDTH = 356
const PLAYER_HEIGHT = 200
const PLAYER_SCALE = 1.125

const ERROR_MESSAGES: Record<number, string> = {
  2: 'URL video tidak valid.',
  5: 'Video tidak bisa diputar di browser ini.',
  100: 'Video tidak ditemukan atau sudah dihapus.',
  101: 'Pemilik video tidak mengizinkan pemutaran di embed.',
  150: 'Pemilik video tidak mengizinkan pemutaran di embed.',
}

let youtubeApiPromise: Promise<YouTubeApi> | null = null

function loadYouTubeApi(): Promise<YouTubeApi> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('YouTube hanya tersedia di browser.'))
  }
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (youtubeApiPromise) return youtubeApiPromise

  youtubeApiPromise = new Promise<YouTubeApi>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      if (window.YT?.Player) resolve(window.YT)
      else reject(new Error('YouTube API tidak tersedia.'))
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]',
    )
    if (existing) return

    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.async = true
    script.onerror = () => reject(new Error('Gagal memuat pemutar YouTube.'))
    document.head.appendChild(script)
  })

  youtubeApiPromise.catch(() => {
    youtubeApiPromise = null
  })

  return youtubeApiPromise
}

function applyLowestQuality(player: YouTubePlayerInstance) {
  // YouTube sudah membuat pemaksaan kualitas lewat API menjadi no-op, tetapi
  // tetap dipanggil sebagai upaya terbaik. Player sengaja dirender kecil agar
  // YouTube cenderung memilih 144p.
  try {
    player.setPlaybackQuality?.('tiny')
  } catch {
    // Diabaikan: YouTube tetap menentukan kualitas akhir.
  }
}

export function YouTubePlayer({
  videoId,
  playback,
  onOpenScreen,
}: {
  videoId: string
  playback: ScreenPlayback
  onOpenScreen: () => void
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<YouTubePlayerInstance | null>(null)
  const loopRef = useRef(playback === 'loop')
  const [phase, setPhase] = useState<'loading' | 'ready' | 'ended' | 'error'>(
    'loading',
  )
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    loopRef.current = playback === 'loop'
  }, [playback])

  useEffect(() => {
    let cancelled = false
    const host = hostRef.current
    if (!host) return

    setPhase('loading')
    setErrorMessage(null)

    const mount = document.createElement('div')
    mount.style.width = `${PLAYER_WIDTH}px`
    mount.style.height = `${PLAYER_HEIGHT}px`
    host.replaceChildren(mount)

    loadYouTubeApi()
      .then((api) => {
        if (cancelled) return

        playerRef.current = new api.Player(mount, {
          videoId,
          width: PLAYER_WIDTH,
          height: PLAYER_HEIGHT,
          playerVars: {
            autoplay: 1,
            controls: 1,
            rel: 0,
            playsinline: 1,
            modestbranding: 1,
            iv_load_policy: 3,
            vq: 'tiny',
            loop: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return
              setPhase('ready')
              applyLowestQuality(event.target)
            },
            onStateChange: (event) => {
              if (cancelled) return
              if (event.data === 1) {
                applyLowestQuality(event.target)
                setPhase('ready')
              }
              if (event.data === 0) {
                if (loopRef.current) {
                  event.target.seekTo(0, true)
                  event.target.playVideo()
                } else {
                  setPhase('ended')
                }
              }
            },
            onError: (event) => {
              if (cancelled) return
              setErrorMessage(
                (event.data !== undefined && ERROR_MESSAGES[event.data]) ||
                  'Video gagal diputar.',
              )
              setPhase('error')
            },
          },
        })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setErrorMessage(
          error instanceof Error ? error.message : 'Gagal memuat YouTube.',
        )
        setPhase('error')
      })

    return () => {
      cancelled = true
      try {
        playerRef.current?.destroy()
      } catch {
        // Player bisa saja belum selesai dibuat.
      }
      playerRef.current = null
      host.replaceChildren()
    }
  }, [videoId])

  function replay() {
    const player = playerRef.current
    if (!player) return
    setPhase('ready')
    try {
      player.seekTo(0, true)
      player.playVideo()
    } catch {
      setPhase('error')
      setErrorMessage('Video gagal diputar ulang.')
    }
  }

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#000',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: PLAYER_WIDTH,
          height: PLAYER_HEIGHT,
          transform: `translate(-50%, -50%) scale(${PLAYER_SCALE})`,
          transformOrigin: 'center',
        }}
      >
        <div ref={hostRef} style={{ width: PLAYER_WIDTH, height: PLAYER_HEIGHT }} />
      </div>

      {phase === 'loading' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#03070c]/95 text-slate-300">
          <Loader2 size={22} className="animate-spin text-sky-300" />
          <span className="text-[10px] font-medium">Menyiapkan video...</span>
        </div>
      )}

      {phase === 'error' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#03070c]/95 px-8 text-center text-slate-300">
          <TriangleAlert size={20} className="text-amber-300" />
          <p className="text-[10px] font-semibold text-slate-100">
            Video tidak bisa diputar
          </p>
          <p className="text-[9px] leading-relaxed text-slate-400">
            {errorMessage}
          </p>
          <button
            type="button"
            onClick={onOpenScreen}
            className="btn-ghost mt-1 h-7 px-2 text-[9px]"
          >
            Ganti tampilan
          </button>
        </div>
      )}

      {phase === 'ended' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#03070c]/92 px-8 text-center text-slate-300">
          <p className="text-[10px] font-semibold text-slate-100">
            Video selesai
          </p>
          <p className="text-[9px] text-slate-400">
            Mode pemutaran sekali sudah berakhir.
          </p>
          <div className="mt-1 flex items-center gap-1.5">
            <button
              type="button"
              onClick={replay}
              className="btn-primary h-7 px-2 text-[9px]"
            >
              <RotateCcw size={11} />
              Putar ulang
            </button>
            <button
              type="button"
              onClick={onOpenScreen}
              className="btn-ghost h-7 px-2 text-[9px]"
            >
              <Play size={11} />
              Ganti tampilan
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
