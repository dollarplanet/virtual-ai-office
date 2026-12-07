export type WallThemeId =
  | 'lavender'
  | 'sage'
  | 'terracotta'
  | 'slate'
  | 'midnight'
  | 'sand'

export interface WallTheme {
  id: WallThemeId
  label: string
  upper: string
  upperAlt: string
  lower: string
  lowerAlt: string
  trim: string
  base: string
}

export const WALL_THEMES: WallTheme[] = [
  {
    id: 'lavender',
    label: 'Lavender',
    upper: '#8589a8',
    upperAlt: '#7c809e',
    lower: '#3f5f84',
    lowerAlt: '#3a587a',
    trim: '#1f2c3c',
    base: '#1a2431',
  },
  {
    id: 'sage',
    label: 'Sage',
    upper: '#8e9c8e',
    upperAlt: '#84927f',
    lower: '#4a6656',
    lowerAlt: '#43604f',
    trim: '#23342b',
    base: '#1b2a22',
  },
  {
    id: 'terracotta',
    label: 'Terracotta',
    upper: '#b08d7b',
    upperAlt: '#a58372',
    lower: '#7d4e3f',
    lowerAlt: '#73483a',
    trim: '#3a2620',
    base: '#2c1d18',
  },
  {
    id: 'slate',
    label: 'Slate',
    upper: '#8791a0',
    upperAlt: '#7d8796',
    lower: '#4a5568',
    lowerAlt: '#444f61',
    trim: '#252d3a',
    base: '#1c232e',
  },
  {
    id: 'midnight',
    label: 'Midnight',
    upper: '#4f5b7a',
    upperAlt: '#485371',
    lower: '#2a3b58',
    lowerAlt: '#263550',
    trim: '#141d2b',
    base: '#101723',
  },
  {
    id: 'sand',
    label: 'Pasir',
    upper: '#b3a58f',
    upperAlt: '#a99b85',
    lower: '#7a674f',
    lowerAlt: '#715f49',
    trim: '#3b2f22',
    base: '#2b2219',
  },
]

export const DEFAULT_WALL_THEME_ID: WallThemeId = 'lavender'

export function isWallThemeId(value: unknown): value is WallThemeId {
  return (
    typeof value === 'string' &&
    WALL_THEMES.some((theme) => theme.id === value)
  )
}

export function getWallTheme(value: unknown): WallTheme {
  return (
    WALL_THEMES.find((theme) => theme.id === value) ??
    WALL_THEMES.find((theme) => theme.id === DEFAULT_WALL_THEME_ID) ??
    WALL_THEMES[0]
  )
}
