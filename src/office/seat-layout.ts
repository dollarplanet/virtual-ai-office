import type { BenchSpec, DeskSpec, Seat, SeatType, SofaSpec } from './types'

export const ROOM = {
  width: 20,
  depth: 16,
  back: -8,
  front: 8,
  left: -10,
  right: 10,
  door: [0, 0, 6.5] as [number, number, number],
  camera: [0, 11.0, 17.5] as [number, number, number],
  target: [0, 0.9, 0.8] as [number, number, number],
}

export const SEATS: Seat[] = [
  {
    id: 'seat-01',
    type: 'desk',
    position: [-7.4, 0, -2.15],
    rotation: Math.PI,
    seatHeight: 0.46,
    groupId: 'desk-1',
    label: 'Meja 01',
  },
  {
    id: 'seat-02',
    type: 'desk',
    position: [-5.0, 0, -2.15],
    rotation: Math.PI,
    seatHeight: 0.46,
    groupId: 'desk-2',
    label: 'Meja 02',
  },
  {
    id: 'seat-03',
    type: 'desk',
    position: [-2.6, 0, -2.15],
    rotation: Math.PI,
    seatHeight: 0.46,
    groupId: 'desk-3',
    label: 'Meja 03',
  },
  {
    id: 'seat-04',
    type: 'desk',
    position: [-7.4, 0, 1.55],
    rotation: Math.PI,
    seatHeight: 0.46,
    groupId: 'desk-4',
    label: 'Meja 04',
  },
  {
    id: 'seat-05',
    type: 'desk',
    position: [-5.0, 0, 1.55],
    rotation: Math.PI,
    seatHeight: 0.46,
    groupId: 'desk-5',
    label: 'Meja 05',
  },
  {
    id: 'seat-06',
    type: 'bench',
    position: [2.05, 0, -2.12],
    rotation: Math.PI,
    seatHeight: 0.7,
    groupId: 'bench-1',
    label: 'Bangku 01',
  },
  {
    id: 'seat-07',
    type: 'bench',
    position: [3.35, 0, -2.12],
    rotation: Math.PI,
    seatHeight: 0.7,
    groupId: 'bench-1',
    label: 'Bangku 02',
  },
  {
    id: 'seat-08',
    type: 'sofa',
    position: [6.0, 0, 2.72],
    rotation: 0,
    seatHeight: 0.43,
    groupId: 'sofa-1',
    label: 'Sofa 01',
  },
  {
    id: 'seat-09',
    type: 'sofa',
    position: [7.2, 0, 2.72],
    rotation: 0,
    seatHeight: 0.43,
    groupId: 'sofa-1',
    label: 'Sofa 02',
  },
]

export const DESKS: DeskSpec[] = [
  { id: 'desk-1', position: [-7.4, 0, -3.1], rotation: 0, seatId: 'seat-01' },
  { id: 'desk-2', position: [-5.0, 0, -3.1], rotation: 0, seatId: 'seat-02' },
  { id: 'desk-3', position: [-2.6, 0, -3.1], rotation: 0, seatId: 'seat-03' },
  { id: 'desk-4', position: [-7.4, 0, 0.6], rotation: 0, seatId: 'seat-04' },
  { id: 'desk-5', position: [-5.0, 0, 0.6], rotation: 0, seatId: 'seat-05' },
]

export const BENCHES: BenchSpec[] = [
  {
    id: 'bench-1',
    position: [2.7, 0, -3.2],
    rotation: 0,
    seatIds: ['seat-06', 'seat-07'],
  },
]

export const SOFAS: SofaSpec[] = [
  {
    id: 'sofa-1',
    position: [6.6, 0, 2.55],
    rotation: Math.PI,
    seatIds: ['seat-08', 'seat-09'],
  },
]

/**
 * Urutan alokasi otomatis. Sengaja diselang-seling agar meja, bangku, dan sofa
 * terisi merata dan ruangan langsung terlihat hidup.
 */
export const SEAT_ALLOCATION_ORDER = [
  'seat-01',
  'seat-06',
  'seat-08',
  'seat-02',
  'seat-03',
  'seat-07',
  'seat-09',
  'seat-04',
  'seat-05',
]

export const SEAT_COUNTS = SEATS.reduce(
  (acc, seat) => {
    acc[seat.type] += 1
    return acc
  },
  { desk: 0, bench: 0, sofa: 0 } satisfies Record<SeatType, number>,
)

export function getSeat(seatId: string): Seat | undefined {
  return SEATS.find((seat) => seat.id === seatId)
}

export function getNextFreeSeat(occupiedSeatIds: Set<string>): Seat | null {
  for (const seatId of SEAT_ALLOCATION_ORDER) {
    if (occupiedSeatIds.has(seatId)) continue
    const seat = getSeat(seatId)
    if (seat) return seat
  }
  return null
}

export const SEAT_TYPE_META: Record<
  SeatType,
  { label: string; short: string; description: string; color: string }
> = {
  desk: {
    label: 'Meja Kerja',
    short: 'Meja',
    description: 'Workstation dengan monitor dan keyboard',
    color: '#7dd3fc',
  },
  bench: {
    label: 'Bangku Panjang',
    short: 'Bangku',
    description: 'Meja komunal dengan stool dan laptop',
    color: '#fbbf24',
  },
  sofa: {
    label: 'Sofa Santai',
    short: 'Sofa',
    description: 'Lounge dengan sofa dan meja kopi',
    color: '#e879f9',
  },
}

export const SEAT_TYPE_ORDER: SeatType[] = ['desk', 'bench', 'sofa']
