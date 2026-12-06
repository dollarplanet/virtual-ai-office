import type { AppearanceProfile } from './types'

const SKIN_TONES = ['#f2c9a0', '#e0b48a', '#d9a066', '#c68642', '#b97a4e', '#8d5524', '#6f4326']
const HAIR_COLORS = ['#1f2937', '#111827', '#3b2a20', '#4b2e1e', '#6b4f3a', '#7c2d12', '#0f172a']
const SHIRTS = ['#334155', '#3f3f5f', '#4a2c52', '#4b3a22', '#1e3a32', '#2d5f73', '#5a3a3a', '#3b4b6b']
const ACCENTS = ['#7dd3fc', '#a78bfa', '#34d399', '#fbbf24', '#f472b6', '#22d3ee', '#fb923c']
const HAIR_STYLES: AppearanceProfile['hairStyle'][] = ['short', 'bob', 'bun', 'curl']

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

export function createAppearance(seed = randomAppearanceSeed()): AppearanceProfile {
  const random = mulberry32(seed)
  return {
    seed,
    skin: pick(random, SKIN_TONES),
    hair: pick(random, HAIR_COLORS),
    hairStyle: pick(random, HAIR_STYLES),
    shirt: pick(random, SHIRTS),
    accent: pick(random, ACCENTS),
  }
}

export function appearanceFromSeed(seed: number): AppearanceProfile {
  return createAppearance(seed)
}
