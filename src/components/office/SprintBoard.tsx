'use client'

import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { TASK_META, TASK_STATUS_META } from '@/office/task-meta'
import type { SprintTaskSummary } from '@/office/types'

const BOARD_WIDTH = 960
const BOARD_HEIGHT = 486

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + width, y, x + width, y + height, r)
  ctx.arcTo(x + width, y + height, x, y + height, r)
  ctx.arcTo(x, y + height, x, y, r)
  ctx.arcTo(x, y, x + width, y, r)
  ctx.closePath()
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
) {
  const words = text.replace(/\s+/g, ' ').trim().split(' ')
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate
      continue
    }
    lines.push(current)
    current = word
    if (lines.length === maxLines - 1) break
  }

  if (current && lines.length < maxLines) lines.push(current)
  if (lines.length === maxLines) {
    let last = lines[maxLines - 1]
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 0) {
      last = last.slice(0, -1)
    }
    lines[maxLines - 1] = `${last}…`
  }
  return lines
}

function drawBoard(
  ctx: CanvasRenderingContext2D,
  task: SprintTaskSummary | undefined,
  index: number,
  total: number,
) {
  const width = BOARD_WIDTH
  const height = BOARD_HEIGHT

  const background = ctx.createLinearGradient(0, 0, width, height)
  background.addColorStop(0, '#f7f4ea')
  background.addColorStop(1, '#e9e4d6')
  ctx.fillStyle = background
  ctx.fillRect(0, 0, width, height)

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.05)'
  ctx.lineWidth = 1
  for (let x = 40; x < width; x += 48) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, height)
    ctx.stroke()
  }
  for (let y = 30; y < height; y += 48) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }

  ctx.fillStyle = '#0f766e'
  ctx.fillRect(0, 0, width, 8)

  ctx.fillStyle = '#0f172a'
  ctx.font = '700 25px sans-serif'
  ctx.fillText('TASK ONGOING', 44, 54)
  ctx.fillStyle = '#64748b'
  ctx.font = '600 14px sans-serif'
  ctx.fillText('RUANG KERJA BERSAMA · LIVE BOARD', 44, 78)

  ctx.fillStyle = '#0f172a'
  ctx.font = '700 16px sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText(
    total > 0 ? `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}` : '—',
    width - 44,
    56,
  )
  ctx.textAlign = 'left'

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(44, 100)
  ctx.lineTo(width - 44, 100)
  ctx.stroke()

  if (!task) {
    ctx.fillStyle = '#0f172a'
    ctx.font = '700 38px sans-serif'
    ctx.fillText('Belum ada task berjalan', 44, 206)
    ctx.fillStyle = '#64748b'
    ctx.font = '19px sans-serif'
    ctx.fillText(
      'Buat task lalu assign ke karyawan. Ringkasan task akan tampil di sini.',
      44,
      244,
    )
    ctx.fillStyle = '#94a3b8'
    ctx.font = '600 14px sans-serif'
    ctx.fillText('MENUNGGU TASK BERIKUTNYA', 44, 308)
    return
  }

  const skill = TASK_META[task.skillType]
  const status = TASK_STATUS_META[task.status]

  const chip = `${skill.label.toUpperCase()} · ${status.label.toUpperCase()}`
  ctx.font = '700 15px sans-serif'
  const chipWidth = ctx.measureText(chip).width + 34
  ctx.fillStyle = skill.soft
  roundRect(ctx, 44, 124, chipWidth, 34, 17)
  ctx.fill()
  ctx.fillStyle = skill.color
  ctx.fillText(chip, 61, 146)

  const titleLines = wrapText(ctx, task.title, width - 120, 2)
  ctx.fillStyle = '#0f172a'
  ctx.font = '700 40px sans-serif'
  titleLines.forEach((line, lineIndex) => {
    ctx.fillText(line, 44, 214 + lineIndex * 44)
  })

  const titleBottom = 214 + (titleLines.length - 1) * 44
  ctx.fillStyle = '#475569'
  ctx.font = '600 18px sans-serif'
  ctx.fillText(
    task.employeeName ? `Dikerjakan oleh ${task.employeeName}` : 'Belum di-assign',
    44,
    titleBottom + 38,
  )

  ctx.fillStyle = '#64748b'
  ctx.font = '17px sans-serif'
  const lines = wrapText(ctx, task.instruction, width - 120, 2)
  lines.forEach((line, lineIndex) => {
    ctx.fillText(line, 44, titleBottom + 76 + lineIndex * 24)
  })

  const progress = Math.max(0, Math.min(100, task.progress))
  ctx.fillStyle = '#334155'
  ctx.font = '700 13px sans-serif'
  ctx.fillText('PROGRESS', 44, 410)
  ctx.fillStyle = status.color
  ctx.font = '700 26px sans-serif'
  ctx.fillText(`${Math.round(progress)}%`, 44, 440)

  ctx.fillStyle = '#d6d0c2'
  roundRect(ctx, 144, 418, width - 188, 14, 7)
  ctx.fill()
  if (progress > 0) {
    ctx.fillStyle = skill.color
    roundRect(ctx, 144, 418, Math.max(14, (width - 188) * (progress / 100)), 14, 7)
    ctx.fill()
  }

  ctx.fillStyle = '#94a3b8'
  ctx.font = '600 13px sans-serif'
  ctx.fillText('ROTASI OTOMATIS · 5 DETIK', 44, 470)

  const dotTotal = Math.min(total, 9)
  const startX = width - 50 - (dotTotal - 1) * 18
  for (let dot = 0; dot < dotTotal; dot += 1) {
    ctx.beginPath()
    ctx.arc(startX + dot * 18, 466, 5, 0, Math.PI * 2)
    ctx.fillStyle = dot === index % dotTotal ? skill.color : '#c4beb0'
    ctx.fill()
  }
}

export function SprintBoard({ tasks }: { tasks: SprintTaskSummary[] }) {
  const [index, setIndex] = useState(0)
  const activeIndex = tasks.length ? index % tasks.length : 0
  const task = tasks[activeIndex]

  const canvas = useMemo(() => {
    const element = document.createElement('canvas')
    element.width = BOARD_WIDTH
    element.height = BOARD_HEIGHT
    return element
  }, [])

  const texture = useMemo(() => {
    const result = new THREE.CanvasTexture(canvas)
    result.colorSpace = THREE.SRGBColorSpace
    result.anisotropy = 4
    return result
  }, [canvas])

  useEffect(() => {
    setIndex(0)
  }, [tasks.length])

  useEffect(() => {
    if (tasks.length <= 1) return
    const interval = window.setInterval(() => {
      setIndex((current) => (current + 1) % tasks.length)
    }, 5000)
    return () => window.clearInterval(interval)
  }, [tasks.length])

  useEffect(() => {
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    drawBoard(ctx, task, activeIndex, tasks.length)
    texture.needsUpdate = true
  }, [activeIndex, canvas, task, tasks.length, texture])

  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  return (
    <group position={[-4.65, 2.42, -5.9]}>
      <mesh castShadow>
        <boxGeometry args={[4.7, 2.5, 0.08]} />
        <meshStandardMaterial color="#18222b" roughness={0.42} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.05]}>
        <planeGeometry args={[4.45, 2.25]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <mesh position={[0, -1.3, 0.08]} castShadow>
        <boxGeometry args={[4.3, 0.05, 0.12]} />
        <meshStandardMaterial color="#33404c" roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[1.55, -1.27, 0.1]}>
        <boxGeometry args={[0.22, 0.025, 0.035]} />
        <meshStandardMaterial color="#e8e2d2" roughness={0.7} />
      </mesh>
      <mesh position={[1.28, -1.27, 0.1]}>
        <boxGeometry args={[0.18, 0.025, 0.035]} />
        <meshStandardMaterial color="#9b3b34" roughness={0.7} />
      </mesh>
    </group>
  )
}
