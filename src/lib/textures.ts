import * as THREE from 'three'
import type { TaskType } from '@/office/types'

type ScreenKind = TaskType | 'idle'

const cache = new Map<string, THREE.CanvasTexture>()

function makeCanvas(width: number, height: number) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function finalize(canvas: HTMLCanvasElement) {
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

function drawCodeScreen(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = '#0c1b28'
  ctx.fillRect(0, 0, width, height)

  ctx.fillStyle = '#14293a'
  ctx.fillRect(0, 0, width, 34)
  ctx.fillStyle = '#1f3344'
  ;[18, 34, 50].forEach((x, index) => {
    ctx.beginPath()
    ctx.arc(x, 17, 4, 0, Math.PI * 2)
    ctx.fillStyle = ['#f87171', '#fbbf24', '#34d399'][index]
    ctx.fill()
  })

  const colors = ['#34d399', '#7dd3fc', '#a78bfa', '#fbbf24', '#94a3b8']
  let y = 62
  for (let line = 0; line < 13; line += 1) {
    ctx.fillStyle = '#22384b'
    ctx.font = '11px monospace'
    ctx.fillText(String(line + 1).padStart(2, '0'), 14, y)

    let x = 42
    const pieces = 2 + ((line * 7) % 4)
    for (let piece = 0; piece < pieces; piece += 1) {
      const w = 20 + ((line * 31 + piece * 57) % 96)
      ctx.fillStyle = colors[(line + piece) % colors.length]
      ctx.globalAlpha = 0.82
      ctx.fillRect(x, y - 9, w, 7)
      ctx.globalAlpha = 1
      x += w + 8
      if (x > width - 26) break
    }
    y += 19
  }

  ctx.fillStyle = 'rgba(52, 211, 153, 0.12)'
  ctx.fillRect(0, height - 28, width, 28)
  ctx.fillStyle = '#34d399'
  ctx.font = 'bold 12px monospace'
  ctx.fillText('● build passing   tests 12/12', 18, height - 10)
}

function drawImageScreen(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const gradient = ctx.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, '#22122e')
  gradient.addColorStop(0.5, '#10222a')
  gradient.addColorStop(1, '#2a1a12')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  const blobs = [
    { x: width * 0.3, y: height * 0.35, r: 130, color: 'rgba(232,121,249,0.55)' },
    { x: width * 0.72, y: height * 0.25, r: 90, color: 'rgba(251,191,36,0.45)' },
    { x: width * 0.55, y: height * 0.78, r: 150, color: 'rgba(52,211,153,0.32)' },
    { x: width * 0.18, y: height * 0.85, r: 100, color: 'rgba(56,189,248,0.4)' },
  ]

  blobs.forEach((blob) => {
    const grd = ctx.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.r)
    grd.addColorStop(0, blob.color)
    grd.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = grd
    ctx.fillRect(0, 0, width, height)
  })

  ctx.globalAlpha = 0.24
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 1
  for (let x = 0; x < width; x += 32) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, height)
    ctx.stroke()
  }
  for (let y = 0; y < height; y += 32) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }
  ctx.globalAlpha = 1

  ctx.fillStyle = 'rgba(5, 8, 12, 0.55)'
  ctx.fillRect(16, height - 44, 168, 28)
  ctx.fillStyle = '#f5e9ff'
  ctx.font = 'bold 13px sans-serif'
  ctx.fillText('3 variasi · 4:5', 28, height - 25)
}

function drawVideoScreen(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const gradient = ctx.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, '#0a1521')
  gradient.addColorStop(0.55, '#211426')
  gradient.addColorStop(1, '#2a1d0d')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  const glow = ctx.createRadialGradient(width * 0.7, height * 0.3, 10, width * 0.7, height * 0.3, 180)
  glow.addColorStop(0, 'rgba(251, 191, 36, 0.34)')
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, width, height)

  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  ctx.beginPath()
  ctx.arc(width / 2, height / 2 - 18, 36, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#fff6dc'
  ctx.beginPath()
  ctx.moveTo(width / 2 - 8, height / 2 - 38)
  ctx.lineTo(width / 2 + 17, height / 2 - 18)
  ctx.lineTo(width / 2 - 8, height / 2 + 2)
  ctx.closePath()
  ctx.fill()

  const trackY = height - 52
  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  ctx.fillRect(18, trackY, width - 36, 6)
  ctx.fillStyle = '#fbbf24'
  ctx.fillRect(18, trackY, (width - 36) * 0.42, 6)
  ctx.beginPath()
  ctx.arc(18 + (width - 36) * 0.42, trackY + 3, 6, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = 'rgba(255,255,255,0.26)'
  for (let index = 0; index < 6; index += 1) {
    const w = (width - 36) / 8
    ctx.fillRect(18 + index * (w + 6), trackY + 16, w, 16)
  }

  ctx.fillStyle = '#f8e8c7'
  ctx.font = 'bold 12px sans-serif'
  ctx.fillText('00:15', width - 64, trackY - 10)
}

function drawTextScreen(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = '#0b1a22'
  ctx.fillRect(0, 0, width, height)

  const glow = ctx.createRadialGradient(width * 0.5, height * 0.4, 10, width * 0.5, height * 0.4, 260)
  glow.addColorStop(0, 'rgba(34, 211, 238, 0.22)')
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, width, height)

  ctx.fillStyle = '#e8eef2'
  ctx.fillRect(86, 26, 340, 268)
  ctx.fillStyle = '#d7e0e6'
  ctx.fillRect(86, 26, 340, 44)

  ctx.fillStyle = '#1f2937'
  ctx.font = 'bold 17px sans-serif'
  ctx.fillText('NASKAH', 108, 56)

  ctx.fillStyle = '#334155'
  ctx.font = 'bold 13px sans-serif'
  ctx.fillText('Bab 1 — Awal yang tenang', 108, 100)

  const colors = ['#94a3b8', '#a8b8c6', '#8fa3b3']
  let y = 124
  for (let line = 0; line < 9; line += 1) {
    const widthLine = line === 8 ? 210 : 280 - ((line * 23) % 50)
    ctx.fillStyle = colors[line % colors.length]
    ctx.fillRect(108, y, widthLine, 5)
    if (line % 3 === 1) {
      ctx.fillStyle = '#cbd5e1'
      ctx.fillRect(108, y + 9, widthLine - 42, 4)
      y += 10
    }
    y += 16
  }

  ctx.fillStyle = '#22d3ee'
  ctx.fillRect(108, 268, 8, 12)
}

function drawIdleScreen(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = '#0c1a26'
  ctx.fillRect(0, 0, width, height)
  const glow = ctx.createRadialGradient(width / 2, height / 2, 10, width / 2, height / 2, 220)
  glow.addColorStop(0, 'rgba(125, 211, 252, 0.24)')
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = 'rgba(138, 160, 182, 0.5)'
  ctx.font = '600 12px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('SLOT KOSONG', width / 2, height / 2 + 4)
  ctx.textAlign = 'start'
}

export function getScreenTexture(kind: ScreenKind) {
  if (typeof document === 'undefined') return null
  const cached = cache.get(`screen:${kind}`)
  if (cached) return cached

  const canvas = makeCanvas(512, 320)
  if (!canvas) return null
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  if (kind === 'coding') drawCodeScreen(ctx, 512, 320)
  else if (kind === 'image') drawImageScreen(ctx, 512, 320)
  else if (kind === 'video') drawVideoScreen(ctx, 512, 320)
  else if (kind === 'text') drawTextScreen(ctx, 512, 320)
  else drawIdleScreen(ctx, 512, 320)

  const texture = finalize(canvas)
  cache.set(`screen:${kind}`, texture)
  return texture
}

export function getCityTexture() {
  if (typeof document === 'undefined') return null
  const cached = cache.get('city')
  if (cached) return cached
  const canvas = makeCanvas(1024, 512)
  if (!canvas) return null
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const sky = ctx.createLinearGradient(0, 0, 0, 512)
  sky.addColorStop(0, '#0a1424')
  sky.addColorStop(0.52, '#2a2038')
  sky.addColorStop(0.72, '#7c4b4c')
  sky.addColorStop(1, '#1a171c')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 1024, 512)

  const sun = ctx.createRadialGradient(760, 330, 10, 760, 330, 200)
  sun.addColorStop(0, 'rgba(255, 196, 140, 0.58)')
  sun.addColorStop(1, 'rgba(255, 196, 140, 0)')
  ctx.fillStyle = sun
  ctx.fillRect(0, 0, 1024, 512)

  ctx.fillStyle = '#0a1119'
  for (let index = 0; index < 26; index += 1) {
    const w = 24 + ((index * 37) % 48)
    const h = 70 + ((index * 61) % 180)
    const x = index * 42 - 12
    ctx.fillRect(x, 430 - h, w, h)
  }

  ctx.fillStyle = 'rgba(255, 206, 150, 0.55)'
  for (let index = 0; index < 130; index += 1) {
    const x = 8 + ((index * 73) % 1000)
    const y = 260 + ((index * 47) % 160)
    ctx.fillRect(x, y, 2, 3)
  }

  ctx.fillStyle = 'rgba(5, 8, 12, 0.22)'
  ctx.fillRect(0, 0, 1024, 512)

  const texture = finalize(canvas)
  cache.set('city', texture)
  return texture
}

export function getWhiteboardTexture() {
  if (typeof document === 'undefined') return null
  const cached = cache.get('whiteboard')
  if (cached) return cached
  const canvas = makeCanvas(640, 360)
  if (!canvas) return null
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#e7ecef'
  ctx.fillRect(0, 0, 640, 360)
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.16)'
  ctx.lineWidth = 1
  for (let x = 40; x < 640; x += 40) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, 360)
    ctx.stroke()
  }
  for (let y = 40; y < 360; y += 40) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(640, y)
    ctx.stroke()
  }

  ctx.strokeStyle = 'rgba(15, 118, 110, 0.72)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(54, 244)
  ctx.bezierCurveTo(150, 130, 238, 286, 340, 156)
  ctx.stroke()

  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)'
  ctx.font = 'bold 24px sans-serif'
  ctx.fillText('Sprint minggu ini', 54, 64)
  ctx.font = '16px sans-serif'
  ctx.fillText('• Gambar: 3 konsep poster', 54, 104)
  ctx.fillText('• Video: storyboard 15 dtk', 54, 132)
  ctx.fillText('• Koding: endpoint tugas', 54, 160)

  const notes = [
    { x: 476, y: 68, color: '#fde68a', text: 'kirim' },
    { x: 536, y: 184, color: '#bbf7d0', text: 'test' },
    { x: 452, y: 256, color: '#fecdd3', text: 'review' },
  ]
  notes.forEach((note) => {
    ctx.save()
    ctx.translate(note.x, note.y)
    ctx.rotate(-0.06)
    ctx.fillStyle = note.color
    ctx.fillRect(0, 0, 58, 58)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)'
    ctx.font = 'bold 13px sans-serif'
    ctx.fillText(note.text, 10, 33)
    ctx.restore()
  })

  const texture = finalize(canvas)
  cache.set('whiteboard', texture)
  return texture
}

export function getFloorTexture() {
  if (typeof document === 'undefined') return null
  const cached = cache.get('floor')
  if (cached) return cached
  const canvas = makeCanvas(512, 512)
  if (!canvas) return null
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#6d5a45'
  ctx.fillRect(0, 0, 512, 512)
  const plank = 64
  for (let row = 0; row < 8; row += 1) {
    const offset = row % 2 === 0 ? 0 : -64
    for (let col = -1; col < 5; col += 1) {
      const x = offset + col * 128
      const y = row * plank
      const shade = 112 + ((row * 13 + col * 7) % 18)
      ctx.fillStyle = `rgb(${shade + 26}, ${shade + 12}, ${shade - 10})`
      ctx.fillRect(x + 2, y + 2, 124, plank - 4)
      ctx.strokeStyle = 'rgba(28, 18, 10, 0.35)'
      ctx.lineWidth = 2
      ctx.strokeRect(x + 1, y + 1, 126, plank - 2)
      ctx.strokeStyle = 'rgba(255, 240, 210, 0.05)'
      ctx.lineWidth = 1
      for (let line = 0; line < 3; line += 1) {
        ctx.beginPath()
        ctx.moveTo(x + 14, y + 16 + line * 14)
        ctx.bezierCurveTo(x + 46, y + 10 + line * 14, x + 82, y + 24 + line * 14, x + 112, y + 16 + line * 14)
        ctx.stroke()
      }
    }
  }

  ctx.fillStyle = 'rgba(20, 12, 6, 0.18)'
  ctx.fillRect(0, 0, 512, 512)

  const texture = finalize(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(4.5, 3.8)
  cache.set('floor', texture)
  return texture
}

export function getSignTexture(title: string, subtitle: string) {
  if (typeof document === 'undefined') return null
  const key = `sign:${title}:${subtitle}`
  const cached = cache.get(key)
  if (cached) return cached
  const canvas = makeCanvas(768, 192)
  if (!canvas) return null
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#0b141d'
  ctx.fillRect(0, 0, 768, 192)
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)'
  ctx.lineWidth = 2
  ctx.strokeRect(4, 4, 760, 184)

  ctx.fillStyle = '#e8f4ff'
  ctx.font = 'bold 46px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(title, 384, 88)
  ctx.fillStyle = 'rgba(138, 160, 182, 0.78)'
  ctx.font = '600 17px sans-serif'
  ctx.fillText(subtitle, 384, 126)
  ctx.textAlign = 'start'

  const texture = finalize(canvas)
  cache.set(key, texture)
  return texture
}

export function getRugTexture(color: string) {
  if (typeof document === 'undefined') return null
  const key = `rug:${color}`
  const cached = cache.get(key)
  if (cached) return cached
  const canvas = makeCanvas(512, 512)
  if (!canvas) return null
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = color
  ctx.fillRect(0, 0, 512, 512)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
  ctx.lineWidth = 2
  for (let index = 0; index < 18; index += 1) {
    ctx.strokeRect(16 + index * 10, 16 + index * 10, 480 - index * 20, 480 - index * 20)
  }
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)'
  ctx.lineWidth = 1
  for (let x = 0; x < 512; x += 16) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, 512)
    ctx.stroke()
  }
  for (let y = 0; y < 512; y += 16) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(512, y)
    ctx.stroke()
  }

  const texture = finalize(canvas)
  cache.set(key, texture)
  return texture
}
