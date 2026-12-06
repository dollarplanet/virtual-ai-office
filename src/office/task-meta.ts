import {
  Armchair,
  Clapperboard,
  Code2,
  FileText,
  Image as ImageIcon,
  Monitor,
  Sofa,
  type LucideIcon,
} from 'lucide-react'
import type { EmployeeStatus, ProviderId, SeatType, TaskType } from './types'

export const TASK_META: Record<
  TaskType,
  {
    label: string
    short: string
    description: string
    color: string
    soft: string
    border: string
    icon: LucideIcon
    defaultRole: string
  }
> = {
  image: {
    label: 'Gambar',
    short: 'Gambar',
    description: 'Buat konsep visual, poster, dan aset gambar',
    color: '#e879f9',
    soft: 'rgba(232, 121, 249, 0.12)',
    border: 'rgba(232, 121, 249, 0.28)',
    icon: ImageIcon,
    defaultRole: 'Desainer Visual',
  },
  video: {
    label: 'Video',
    short: 'Video',
    description: 'Susun storyboard, shot list, dan video pendek',
    color: '#fbbf24',
    soft: 'rgba(251, 191, 36, 0.12)',
    border: 'rgba(251, 191, 36, 0.28)',
    icon: Clapperboard,
    defaultRole: 'Editor Video',
  },
  text: {
    label: 'Teks',
    short: 'Teks',
    description: 'Tulis naskah, cerita, artikel, dan dokumen',
    color: '#22d3ee',
    soft: 'rgba(34, 211, 238, 0.12)',
    border: 'rgba(34, 211, 238, 0.28)',
    icon: FileText,
    defaultRole: 'Penulis',
  },
  coding: {
    label: 'Koding',
    short: 'Koding',
    description: 'Tulis kode, perbaiki bug, dan jalankan test',
    color: '#34d399',
    soft: 'rgba(52, 211, 153, 0.12)',
    border: 'rgba(52, 211, 153, 0.28)',
    icon: Code2,
    defaultRole: 'Software Engineer',
  },
}

export const TASK_ORDER: TaskType[] = ['image', 'video', 'text', 'coding']

export const STATUS_META: Record<
  EmployeeStatus,
  {
    label: string
    short: string
    color: string
    soft: string
    border: string
    busy: boolean
  }
> = {
  entering: {
    label: 'Masuk kantor',
    short: 'Masuk',
    color: '#7dd3fc',
    soft: 'rgba(125, 211, 252, 0.14)',
    border: 'rgba(125, 211, 252, 0.3)',
    busy: true,
  },
  thinking: {
    label: 'Berpikir',
    short: 'Berpikir',
    color: '#a78bfa',
    soft: 'rgba(167, 139, 250, 0.14)',
    border: 'rgba(167, 139, 250, 0.3)',
    busy: true,
  },
  using_tool: {
    label: 'Menggunakan tool',
    short: 'Tool',
    color: '#38bdf8',
    soft: 'rgba(56, 189, 248, 0.14)',
    border: 'rgba(56, 189, 248, 0.3)',
    busy: true,
  },
  generating: {
    label: 'Membuat hasil',
    short: 'Generate',
    color: '#fbbf24',
    soft: 'rgba(251, 191, 36, 0.14)',
    border: 'rgba(251, 191, 36, 0.3)',
    busy: true,
  },
  waiting_approval: {
    label: 'Menunggu persetujuan',
    short: 'Persetujuan',
    color: '#fb7185',
    soft: 'rgba(251, 113, 133, 0.14)',
    border: 'rgba(251, 113, 133, 0.3)',
    busy: false,
  },
  done: {
    label: 'Selesai',
    short: 'Selesai',
    color: '#34d399',
    soft: 'rgba(52, 211, 153, 0.14)',
    border: 'rgba(52, 211, 153, 0.3)',
    busy: false,
  },
  error: {
    label: 'Gagal',
    short: 'Gagal',
    color: '#f87171',
    soft: 'rgba(248, 113, 113, 0.14)',
    border: 'rgba(248, 113, 113, 0.3)',
    busy: false,
  },
  left: {
    label: 'Keluar',
    short: 'Keluar',
    color: '#94a3b8',
    soft: 'rgba(148, 163, 184, 0.14)',
    border: 'rgba(148, 163, 184, 0.3)',
    busy: false,
  },
}

export const PROVIDER_META: Record<
  ProviderId,
  { label: string; short: string; description: string; color: string; soft: string }
> = {
  gemini: {
    label: 'Google Gemini',
    short: 'Gemini',
    description: 'Model media Gemini untuk gambar dan video',
    color: '#60a5fa',
    soft: 'rgba(96, 165, 250, 0.12)',
  },
  deepseek: {
    label: 'DeepSeek',
    short: 'DeepSeek',
    description: 'Khusus sektor Koding',
    color: '#34d399',
    soft: 'rgba(52, 211, 153, 0.12)',
  },
  pending: {
    label: 'Provider menyusul',
    short: 'Menyusul',
    description: 'Provider media belum dikonfigurasi',
    color: '#94a3b8',
    soft: 'rgba(148, 163, 184, 0.12)',
  },
}

export const SEAT_ICON: Record<SeatType, LucideIcon> = {
  desk: Monitor,
  bench: Armchair,
  sofa: Sofa,
}
