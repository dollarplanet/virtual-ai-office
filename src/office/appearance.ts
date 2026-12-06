import type { AppearanceProfile, Gender } from './types'

const MALE_SKIN_TONES = ['#c68642', '#b97a4e', '#a86d45', '#8d5524', '#d29a63', '#9c6239']
const FEMALE_SKIN_TONES = ['#f2c9a0', '#f5d7b5', '#e8c39e', '#fbe0c4', '#e6bd95']
const MALE_HAIR_COLORS = ['#1f2937', '#111827', '#3b2a20', '#4b2e1e', '#6b4f3a', '#3a2a1c']
const FEMALE_HAIR_COLORS = ['#141416', '#1f1d1a', '#2a211b', '#3b2a20', '#4b2e1e', '#5a3a28']
const SHIRTS = ['#3d6ea5', '#a23b35', '#4f7d3a', '#e8e6df', '#6b4a8a', '#2f6f6a', '#c46a2b', '#6d7480']
const ACCENTS = ['#2f4f6b', '#3f5d3a', '#6b3b3b', '#4b3b6b', '#2f5d5d', '#7a5a2a', '#5d3f5d']

function mulberry32(seed: number) {
  let value = seed >>> 0
  return () => {
    value += 0x6d2b79f5
    let t = value
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(random: () => number, values: T[]): T {
  return values[Math.floor(random() * values.length) % values.length]
}

export function randomAppearanceSeed(): number {
  if (typeof crypto !== 'undefined' && 'getRandomValues' in crypto) {
    const buffer = new Uint32Array(1)
    crypto.getRandomValues(buffer)
    return buffer[0] >>> 0
  }
  return Math.floor(Math.random() * 0xffffffff) >>> 0
}

export function createAppearance(
  seed = randomAppearanceSeed(),
  gender: Gender = 'male',
): AppearanceProfile {
  const random = mulberry32(seed)
  const isFemale = gender === 'female'
  return {
    seed,
    gender,
    skin: pick(random, isFemale ? FEMALE_SKIN_TONES : MALE_SKIN_TONES),
    hair: pick(random, isFemale ? FEMALE_HAIR_COLORS : MALE_HAIR_COLORS),
    hairStyle: isFemale ? 'long' : 'short',
    shirt: pick(random, SHIRTS),
    accent: pick(random, ACCENTS),
  }
}

export function appearanceFromSeed(
  seed: number,
  gender: Gender = 'male',
): AppearanceProfile {
  return createAppearance(seed, gender)
}
