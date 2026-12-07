export interface EnvironmentLighting {
  background: string
  fog: string
  fogNear: number
  fogFar: number
  ambientColor: string
  ambientIntensity: number
  hemiSky: string
  hemiGround: string
  hemiIntensity: number
  sunColor: string
  sunIntensity: number
  sunPosition: [number, number, number]
  exposure: number
}

type EnvironmentKeyframe = EnvironmentLighting & { hour: number }

const KEYFRAMES: EnvironmentKeyframe[] = [
  {
    hour: 0,
    background: '#040811',
    fog: '#040811',
    fogNear: 28,
    fogFar: 74,
    ambientColor: '#8398c4',
    ambientIntensity: 0.58,
    hemiSky: '#7188bb',
    hemiGround: '#241a12',
    hemiIntensity: 0.7,
    sunColor: '#b7caff',
    sunIntensity: 1.8,
    sunPosition: [-11, 17, 13],
    exposure: 1.18,
  },
  {
    hour: 4.5,
    background: '#050a12',
    fog: '#050a12',
    fogNear: 28,
    fogFar: 74,
    ambientColor: '#8398c4',
    ambientIntensity: 0.58,
    hemiSky: '#7188bb',
    hemiGround: '#241a12',
    hemiIntensity: 0.7,
    sunColor: '#b7caff',
    sunIntensity: 1.6,
    sunPosition: [-11, 17, 13],
    exposure: 1.18,
  },
  {
    hour: 6,
    background: '#2b2638',
    fog: '#2b2638',
    fogNear: 30,
    fogFar: 78,
    ambientColor: '#9a8ea6',
    ambientIntensity: 0.75,
    hemiSky: '#9b87a8',
    hemiGround: '#3a2a22',
    hemiIntensity: 0.75,
    sunColor: '#ff9d6b',
    sunIntensity: 1.1,
    sunPosition: [-18, 7, 14],
    exposure: 1.24,
  },
  {
    hour: 7.5,
    background: '#8196ad',
    fog: '#8196ad',
    fogNear: 34,
    fogFar: 92,
    ambientColor: '#dce9fb',
    ambientIntensity: 1.25,
    hemiSky: '#e1efff',
    hemiGround: '#6a5642',
    hemiIntensity: 1.2,
    sunColor: '#ffdcb5',
    sunIntensity: 2.6,
    sunPosition: [-13, 13, 14],
    exposure: 1.34,
  },
  {
    hour: 11,
    background: '#a6c6de',
    fog: '#a6c6de',
    fogNear: 44,
    fogFar: 110,
    ambientColor: '#f2f7ff',
    ambientIntensity: 1.55,
    hemiSky: '#e8f3ff',
    hemiGround: '#8a755b',
    hemiIntensity: 1.45,
    sunColor: '#fffaf0',
    sunIntensity: 3.4,
    sunPosition: [-6, 18, 13],
    exposure: 1.42,
  },
  {
    hour: 14,
    background: '#a6c6de',
    fog: '#a6c6de',
    fogNear: 44,
    fogFar: 110,
    ambientColor: '#f2f7ff',
    ambientIntensity: 1.55,
    hemiSky: '#e8f3ff',
    hemiGround: '#8a755b',
    hemiIntensity: 1.45,
    sunColor: '#fff5e0',
    sunIntensity: 3.3,
    sunPosition: [4, 18, 13],
    exposure: 1.42,
  },
  {
    hour: 17,
    background: '#95848d',
    fog: '#95848d',
    fogNear: 36,
    fogFar: 94,
    ambientColor: '#e5d7d0',
    ambientIntensity: 1.1,
    hemiSky: '#d8c8d5',
    hemiGround: '#6a5040',
    hemiIntensity: 1.0,
    sunColor: '#ffc18c',
    sunIntensity: 2.1,
    sunPosition: [13, 10, 14],
    exposure: 1.32,
  },
  {
    hour: 18.5,
    background: '#4a3b4c',
    fog: '#4a3b4c',
    fogNear: 32,
    fogFar: 80,
    ambientColor: '#9a8a9f',
    ambientIntensity: 0.7,
    hemiSky: '#8e7a9a',
    hemiGround: '#3a2a24',
    hemiIntensity: 0.7,
    sunColor: '#ff8a5c',
    sunIntensity: 1.2,
    sunPosition: [17, 6, 14],
    exposure: 1.24,
  },
  {
    hour: 20,
    background: '#101827',
    fog: '#101827',
    fogNear: 30,
    fogFar: 76,
    ambientColor: '#7f92bb',
    ambientIntensity: 0.6,
    hemiSky: '#6f86b4',
    hemiGround: '#241a12',
    hemiIntensity: 0.65,
    sunColor: '#93aee6',
    sunIntensity: 1.5,
    sunPosition: [10, 17, 13],
    exposure: 1.18,
  },
  {
    hour: 22,
    background: '#040811',
    fog: '#040811',
    fogNear: 28,
    fogFar: 74,
    ambientColor: '#8398c4',
    ambientIntensity: 0.58,
    hemiSky: '#7188bb',
    hemiGround: '#241a12',
    hemiIntensity: 0.7,
    sunColor: '#b7caff',
    sunIntensity: 1.8,
    sunPosition: [-11, 17, 13],
    exposure: 1.18,
  },
  {
    hour: 24,
    background: '#040811',
    fog: '#040811',
    fogNear: 28,
    fogFar: 74,
    ambientColor: '#8398c4',
    ambientIntensity: 0.58,
    hemiSky: '#7188bb',
    hemiGround: '#241a12',
    hemiIntensity: 0.7,
    sunColor: '#b7caff',
    sunIntensity: 1.8,
    sunPosition: [-11, 17, 13],
    exposure: 1.18,
  },
]

function clamp(value: number) {
  return Math.min(1, Math.max(0, value))
}

function parseHex(color: string): [number, number, number] {
  const value = Number.parseInt(color.replace('#', ''), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

function mixColor(from: string, to: string, t: number): string {
  const a = parseHex(from)
  const b = parseHex(to)
  const channel = (index: number) =>
    Math.round(a[index] + (b[index] - a[index]) * t)
      .toString(16)
      .padStart(2, '0')
  return `#${channel(0)}${channel(1)}${channel(2)}`
}

function mixNumber(from: number, to: number, t: number) {
  return from + (to - from) * t
}

function mixPosition(
  from: [number, number, number],
  to: [number, number, number],
  t: number,
): [number, number, number] {
  return [
    mixNumber(from[0], to[0], t),
    mixNumber(from[1], to[1], t),
    mixNumber(from[2], to[2], t),
  ]
}

export function getEnvironmentLighting(date = new Date()): EnvironmentLighting {
  const hour =
    date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600

  let before = KEYFRAMES[0]
  let after = KEYFRAMES[KEYFRAMES.length - 1]

  for (let index = 0; index < KEYFRAMES.length - 1; index += 1) {
    if (hour >= KEYFRAMES[index].hour && hour <= KEYFRAMES[index + 1].hour) {
      before = KEYFRAMES[index]
      after = KEYFRAMES[index + 1]
      break
    }
  }

  const span = after.hour - before.hour
  const t = span > 0 ? clamp((hour - before.hour) / span) : 0

  return {
    background: mixColor(before.background, after.background, t),
    fog: mixColor(before.fog, after.fog, t),
    fogNear: mixNumber(before.fogNear, after.fogNear, t),
    fogFar: mixNumber(before.fogFar, after.fogFar, t),
    ambientColor: mixColor(before.ambientColor, after.ambientColor, t),
    ambientIntensity: mixNumber(
      before.ambientIntensity,
      after.ambientIntensity,
      t,
    ),
    hemiSky: mixColor(before.hemiSky, after.hemiSky, t),
    hemiGround: mixColor(before.hemiGround, after.hemiGround, t),
    hemiIntensity: mixNumber(before.hemiIntensity, after.hemiIntensity, t),
    sunColor: mixColor(before.sunColor, after.sunColor, t),
    sunIntensity: mixNumber(before.sunIntensity, after.sunIntensity, t),
    sunPosition: mixPosition(before.sunPosition, after.sunPosition, t),
    exposure: mixNumber(before.exposure, after.exposure, t),
  }
}
