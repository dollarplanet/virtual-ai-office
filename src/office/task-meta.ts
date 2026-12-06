import {
  Armchair,
  Bean,
  Clapperboard,
  Code2,
  FileText,
  Image as ImageIcon,
  Monitor,
  Sofa,
  type LucideIcon,
} from 'lucide-react'
import type {
  EmployeeStatus,
  ProviderId,
  SeatType,
  TaskStatus,
  TaskType,
} from './types'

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
    description: 'Tulis kode, perbaiki bug, dan susun solusi',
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
  review: {
    label: 'Menunggu ACC',
    short: 'ACC',
    color: '#f59e0b',
    soft: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.3)',
    busy: false,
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

export const TASK_STATUS_META: Record<
  TaskStatus,
  { label: string; color: string; soft: string; border: string }
> = {
  backlog: {
    label: 'Backlog',
    color: '#94a3b8',
    soft: 'rgba(148, 163, 184, 0.12)',
    border: 'rgba(148, 163, 184, 0.28)',
  },
  assigned: {
    label: 'Di-assign',
    color: '#7dd3fc',
    soft: 'rgba(125, 211, 252, 0.12)',
    border: 'rgba(125, 211, 252, 0.28)',
  },
  waiting_seat: {
    label: 'Menunggu bangku',
    color: '#fbbf24',
    soft: 'rgba(251, 191, 36, 0.12)',
    border: 'rgba(251, 191, 36, 0.28)',
  },
  entering: {
    label: 'Masuk kantor',
    color: '#22d3ee',
    soft: 'rgba(34, 211, 238, 0.12)',
    border: 'rgba(34, 211, 238, 0.28)',
  },
  running: {
    label: 'Berjalan',
    color: '#a78bfa',
    soft: 'rgba(167, 139, 250, 0.12)',
    border: 'rgba(167, 139, 250, 0.28)',
  },
  review: {
    label: 'Menunggu ACC',
    color: '#f59e0b',
    soft: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.28)',
  },
  waiting_approval: {
    label: 'Menunggu persetujuan',
    color: '#fb7185',
    soft: 'rgba(251, 113, 133, 0.12)',
    border: 'rgba(251, 113, 133, 0.28)',
  },
  done: {
    label: 'Selesai',
    color: '#34d399',
    soft: 'rgba(52, 211, 153, 0.12)',
    border: 'rgba(52, 211, 153, 0.28)',
  },
  error: {
    label: 'Gagal',
    color: '#f87171',
    soft: 'rgba(248, 113, 113, 0.12)',
    border: 'rgba(248, 113, 113, 0.28)',
  },
  needs_action: {
    label: 'Gagal · perlu aksi',
    color: '#fb7185',
    soft: 'rgba(251, 113, 133, 0.14)',
    border: 'rgba(251, 113, 133, 0.32)',
  },
  cancelled: {
    label: 'Dibatalkan',
    color: '#64748b',
    soft: 'rgba(100, 116, 139, 0.12)',
    border: 'rgba(100, 116, 139, 0.28)',
  },
}

export const PROVIDER_META: Record<
  ProviderId,
  { label: string; short: string; description: string; color: string; soft: string }
> = {
  gemini: {
    label: 'Google Gemini',
    short: 'Gemini',
    description: 'Model Gemini untuk gambar, video, teks, dan koding',
    color: '#60a5fa',
    soft: 'rgba(96, 165, 250, 0.12)',
  },
  deepseek: {
    label: 'DeepSeek',
    short: 'DeepSeek',
    description: 'Model teks dan koding',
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
  beanbag: Bean,
}
