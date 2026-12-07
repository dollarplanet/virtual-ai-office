import { NextResponse } from 'next/server'
import type { Db } from 'mongodb'
import { getDb } from '@/lib/mongodb'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const EMPLOYEES_COLLECTION = 'employees'
const TASKS_COLLECTION = 'tasks'
const META_COLLECTION = 'office_meta'
const LEGACY_COLLECTION = 'office_state'
const META_ID = 'workflow'

type Entity = { id: string } & Record<string, unknown>
type StoredDocument = Entity & { _id: string }

type WorkflowBody = {
  employees?: unknown
  tasks?: unknown
}

type MetaDocument = {
  _id: string
  initialized?: boolean
  updatedAt?: Date
}

type LegacyDocument = {
  _id: string
  employees?: unknown
  tasks?: unknown
  seats?: unknown
}

function noStoreHeaders() {
  return { 'Cache-Control': 'no-store' }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function takeDocuments(value: unknown): Entity[] {
  if (!Array.isArray(value)) return []
  return value
    .filter(
      (item): item is Entity =>
        isRecord(item) && typeof item.id === 'string' && item.id.length > 0,
    )
    .map((item) => ({ ...item }))
}

function toDocument(entity: Entity): StoredDocument {
  const { _id: _ignored, ...rest } = entity
  return { ...rest, _id: entity.id } as StoredDocument
}

function fromDocument(document: StoredDocument): Entity {
  const { _id: _ignored, ...rest } = document
  return rest as Entity
}

function deriveSeats(tasks: Entity[]): Record<string, string> {
  const seats: Record<string, string> = {}
  for (const task of tasks) {
    const assignedEmployeeId = task.assignedEmployeeId
    const seatId = task.seatId
    if (
      typeof assignedEmployeeId === 'string' &&
      typeof seatId === 'string' &&
      seatId.length > 0
    ) {
      seats[assignedEmployeeId] = seatId
    }
  }
  return seats
}

async function readEntities(
  db: Db,
  collectionName: string,
): Promise<Entity[]> {
  const documents = await db
    .collection<StoredDocument>(collectionName)
    .find({})
    .sort({ createdAt: 1 })
    .toArray()
  return documents.map(fromDocument)
}

async function syncCollection(
  db: Db,
  collectionName: string,
  entities: Entity[],
) {
  const documents = entities.map(toDocument)
  const ids = documents.map((document) => document._id)

  if (documents.length > 0) {
    await db.collection<StoredDocument>(collectionName).bulkWrite(
      documents.map((document) => ({
        replaceOne: {
          filter: { _id: document._id },
          replacement: document,
          upsert: true,
        },
      })),
      { ordered: false },
    )
  }

  await db
    .collection<StoredDocument>(collectionName)
    .deleteMany(ids.length > 0 ? { _id: { $nin: ids } } : {})
}

async function persistWorkflow(db: Db, employees: Entity[], tasks: Entity[]) {
  await Promise.all([
    syncCollection(db, EMPLOYEES_COLLECTION, employees),
    syncCollection(db, TASKS_COLLECTION, tasks),
  ])

  await db.collection<MetaDocument>(META_COLLECTION).updateOne(
    { _id: META_ID },
    { $set: { initialized: true, updatedAt: new Date() } },
    { upsert: true },
  )

  await db.collection(LEGACY_COLLECTION).drop().catch(() => {})
}

async function migrateLegacyOfficeState(db: Db) {
  const meta = await db.collection<MetaDocument>(META_COLLECTION).findOne({ _id: META_ID })
  let employees = await readEntities(db, EMPLOYEES_COLLECTION)
  let tasks = await readEntities(db, TASKS_COLLECTION)

  if (meta || employees.length > 0 || tasks.length > 0) {
    if (!meta) {
      await db.collection<MetaDocument>(META_COLLECTION).updateOne(
        { _id: META_ID },
        { $set: { initialized: true, updatedAt: new Date() } },
        { upsert: true },
      )
    }
    return { initialized: true, employees, tasks }
  }

  const legacy = await db.collection<LegacyDocument>(LEGACY_COLLECTION).findOne({ _id: META_ID })
  if (!legacy) {
    return { initialized: false, employees: [], tasks: [] }
  }

  employees = takeDocuments(legacy.employees)
  tasks = takeDocuments(legacy.tasks)

  const legacySeats = isRecord(legacy.seats) ? legacy.seats : {}
  tasks = tasks.map((task) => {
    if (task.seatId || typeof task.assignedEmployeeId !== 'string') return task
    const seatId = legacySeats[task.assignedEmployeeId]
    return typeof seatId === 'string' ? { ...task, seatId } : task
  })

  await persistWorkflow(db, employees, tasks)
  return { initialized: true, employees, tasks }
}

export async function GET() {
  try {
    const db = await getDb()
    const { initialized, employees, tasks } = await migrateLegacyOfficeState(db)

    return NextResponse.json(
      {
        ok: true,
        initialized,
        employees,
        tasks,
        seats: deriveSeats(tasks),
      },
      { headers: noStoreHeaders() },
    )
  } catch (error) {
    console.error(
      '[office-state] gagal membaca MongoDB:',
      error instanceof Error ? error.message : error,
    )
    return NextResponse.json(
      { ok: false, message: 'Gagal membaca data kantor dari MongoDB.' },
      { status: 503, headers: noStoreHeaders() },
    )
  }
}

async function saveWorkflow(request: Request) {
  let body: WorkflowBody

  try {
    body = (await request.json()) as WorkflowBody
  } catch {
    return NextResponse.json(
      { ok: false, message: 'Body JSON tidak valid.' },
      { status: 400, headers: noStoreHeaders() },
    )
  }

  if (!Array.isArray(body.employees) || !Array.isArray(body.tasks)) {
    return NextResponse.json(
      { ok: false, message: 'employees dan tasks harus berupa array.' },
      { status: 400, headers: noStoreHeaders() },
    )
  }

  for (const item of [...body.employees, ...body.tasks]) {
    if (!isRecord(item) || typeof item.id !== 'string' || item.id.length === 0) {
      return NextResponse.json(
        { ok: false, message: 'Setiap karyawan dan task wajib punya id.' },
        { status: 400, headers: noStoreHeaders() },
      )
    }
  }

  const employees = takeDocuments(body.employees)
  const tasks = takeDocuments(body.tasks)

  try {
    const db = await getDb()
    await persistWorkflow(db, employees, tasks)
    const updatedAt = new Date()

    return NextResponse.json(
      {
        ok: true,
        employees: employees.length,
        tasks: tasks.length,
        seats: deriveSeats(tasks),
        updatedAt: updatedAt.toISOString(),
      },
      { headers: noStoreHeaders() },
    )
  } catch (error) {
    console.error(
      '[office-state] gagal menyimpan MongoDB:',
      error instanceof Error ? error.message : error,
    )
    return NextResponse.json(
      { ok: false, message: 'Gagal menyimpan data kantor ke MongoDB.' },
      { status: 503, headers: noStoreHeaders() },
    )
  }
}

export async function POST(request: Request) {
  return saveWorkflow(request)
}

export async function PUT(request: Request) {
  return saveWorkflow(request)
}

export async function DELETE() {
  try {
    const db = await getDb()
    await Promise.all([
      db.collection(EMPLOYEES_COLLECTION).deleteMany({}),
      db.collection(TASKS_COLLECTION).deleteMany({}),
    ])
    await db.collection<MetaDocument>(META_COLLECTION).updateOne(
      { _id: META_ID },
      { $set: { initialized: true, updatedAt: new Date() } },
      { upsert: true },
    )
    await db.collection(LEGACY_COLLECTION).drop().catch(() => {})
    return NextResponse.json({ ok: true }, { headers: noStoreHeaders() })
  } catch (error) {
    console.error(
      '[office-state] gagal menghapus MongoDB:',
      error instanceof Error ? error.message : error,
    )
    return NextResponse.json(
      { ok: false, message: 'Gagal menghapus data kantor dari MongoDB.' },
      { status: 503, headers: noStoreHeaders() },
    )
  }
}
