import type { TaskType } from './types'

export const FALLBACK_NAMES = [
  'Raka',
  'Nadia',
  'Fajar',
  'Ayu',
  'Dimas',
  'Sari',
  'Reza',
  'Maya',
  'Tegar',
  'Intan',
  'Bayu',
  'Laras',
]

export const DEFAULT_ROLE: Record<TaskType, string> = {
  image: 'Desainer Visual',
  video: 'Editor Video',
  text: 'Penulis',
  coding: 'Software Engineer',
}
