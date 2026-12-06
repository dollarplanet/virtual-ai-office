import type { BeanBagSpec, BenchSpec, DeskSpec, Seat, SeatType, SofaSpec } from './types'

export const ROOM = {
  width: 14,
  depth: 12,
  back: -6,
  front: 6,
  left: -7,
  right: 7,
  door: [0, 0, 8.2] as [number, number, number],
  camera: [-20.5, 20.5, 20.5] as [number, number, number],
  target: [0, 0.7, 0] as [number, number, number],
}

/** Jarak duduk ke depan dari pusat bean bag agar tidak terlihat tenggelam. */
export const BEANBAG_SIT_OFFSET = 0.26

export const SEATS: Seat[] = [
  {
    id: 'seat-01',
    type: 'desk',
    position: [-4.7, 0, -3.55],
    rotation: Math.PI,
    seatHeight: 0.46,
    groupId: 'desk-1',
    label: 'Meja 01',
  },
  {
    id: 'seat-02',
    type: 'desk',
    position: [-2.4, 0, -3.55],
    rotation: Math.PI,
    seatHeight: 0.46,
    groupId: 'desk-2',
    label: 'Meja 02',
  },
  {
    id: 'seat-03',
    type: 'beanbag',
    position: [-4.6, 0, 0.35],
    rotation: 0.55,
    seatHeight: 0.66,
    groupId: 'beanbag-1',
    label: 'Bean Bag 01',
  },
  {
    id: 'seat-04',
    type: 'beanbag',
    position: [-2.45, 0, 1.65],
    rotation: -0.4,
    seatHeight: 0.66,
    groupId: 'beanbag-2',
    label: 'Bean Bag 02',
  },
  {
    id: 'seat-05',
    type: 'beanbag',
    position: [-0.35, 0, 0.6],
    rotation: 0.25,
    seatHeight: 0.66,
    groupId: 'beanbag-3',
    label: 'Bean Bag 03',
  },
  {
    id: 'seat-06',
    type: 'bench',
    position: [2.45, 0, -3.15],
    rotation: Math.PI,
    seatHeight: 0.7,
    groupId: 'bench-1',
    label: 'Bangku 01',
  },
  {
    id: 'seat-07',
    type: 'bench',
    position: [3.75, 0, -3.15],
    rotation: Math.PI,
    seatHeight: 0.7,
    groupId: 'bench-1',
    label: 'Bangku 02',
  },
  {
    id: 'seat-08',
    type: 'sofa',
    position: [0.8, 0, 3.77],
    rotation: 0,
    seatHeight: 0.53,
    groupId: 'sofa-1',
    label: 'Sofa 01',
  },
  {
    id: 'seat-09',
    type: 'sofa',
    position: [2.0, 0, 3.77],
    rotation: 0,
    seatHeight: 0.53,
    groupId: 'sofa-1',
    label: 'Sofa 02',
  },
]

export const DESKS: DeskSpec[] = [
  { id: 'desk-1', position: [-4.7, 0, -4.5], rotation: 0, seatId: 'seat-01' },
  { id: 'desk-2', position: [-2.4, 0, -4.5], rotation: 0, seatId: 'seat-02' },
]

export const BEANBAGS: BeanBagSpec[] = [
  {
    id: 'beanbag-1',
    position: [-4.6, 0, 0.35],
    rotation: 0.55,
    seatId: 'seat-03',
    color: '#4b4f58',
  },
  {
    id: 'beanbag-2',
    position: [-2.45, 0, 1.65],
    rotation: -0.4,
    seatId: 'seat-04',
    color: '#575c66',
  },
  {
    id: 'beanbag-3',
    position: [-0.35, 0, 0.6],
    rotation: 0.25,
    seatId: 'seat-05',
    color: '#414852',
  },
]

export const BENCHES: BenchSpec[] = [
  {
    id: 'bench-1',
    position: [3.1, 0, -4.3],
    rotation: 0,
    seatIds: ['seat-06', 'seat-07'],
  },
]

export const SOFAS: SofaSpec[] = [
  {
    id: 'sofa-1',
    position: [1.4, 0, 3.6],
    rotation: Math.PI,
    seatIds: ['seat-08', 'seat-09'],
  },
]

export const SEAT_COUNTS = SEATS.reduce(
  (acc, seat) => {
    acc[seat.type] += 1
    return acc
  },
  { desk: 0, bench: 0, sofa: 0, beanbag: 0 } satisfies Record<SeatType, number>,
)

export function getSeat(seatId: string): Seat | undefined {
  return SEATS.find((seat) => seat.id === seatId)
}

/**
 * Pilih bangku kosong secara acak. Tidak memakai urutan tetap supaya posisi
 * duduk karyawan berbeda setiap kali task dimulai.
 */
export function getRandomFreeSeat(occupiedSeatIds: Set<string>): Seat | null {
  const freeSeats = SEATS.filter((seat) => !occupiedSeatIds.has(seat.id))
  if (freeSeats.length === 0) return null

  let index = 0
  if (typeof crypto !== 'undefined' && 'getRandomValues' in crypto) {
    const buffer = new Uint32Array(1)
    crypto.getRandomValues(buffer)
    index = buffer[0] % freeSeats.length
  } else {
    index = Math.floor(Math.random() * freeSeats.length)
  }

  return freeSeats[index]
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
  beanbag: {
    label: 'Bean Bag',
    short: 'Beanbag',
    description: 'Bean bag empuk untuk kerja santai',
    color: '#94a3b8',
  },
}

export const SEAT_TYPE_ORDER: SeatType[] = ['desk', 'bench', 'sofa', 'beanbag']
