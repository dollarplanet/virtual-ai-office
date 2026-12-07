import { NextResponse } from 'next/server'
import { getDb } from '@/lib/mongodb'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const COLLECTION = 'office_state'
const DOCUMENT_ID = 'workflow'

type WorkflowBody = {
  employees?: unknown
  tasks?: unknown
}

type WorkflowDocument = {
  _id: string
  employees: unknown[]
  tasks: unknown[]
  seats?: Record<string, string>
  updatedAt?: Date
}

function deriveSeats(tasks: unknown[]): Record<string, string> {
  const seats: Record<string, string> = {}
  for (const item of tasks) {
    if (!item || typeof item !== 'object') continue
    const task = item as {
      assignedEmployeeId?: unknown
      seatId?: unknown
    }
    if (
      typeof task.assignedEmployeeId === 'string' &&
      typeof task.seatId === 'string' &&
      task.seatId.length > 0
    ) {
      seats[task.assignedEmployeeId] = task.seatId
    }
  }
  return seats
}

function noStoreHeaders() {
  return { 'Cache-Control': 'no-store' }
}

export async function GET() {
  try {
    const db = await getDb()
    const document = await db
      .collection<WorkflowDocument>(COLLECTION)
      .findOne({ _id: DOCUMENT_ID })
    const employees = Array.isArray(document?.employees) ? document.employees : []
    const tasks = Array.isArray(document?.tasks) ? document.tasks : []
    const seats =
      document?.seats && typeof document.seats === 'object'
        ? document.seats
        : deriveSeats(tasks)

    return NextResponse.json(
      {
        ok: true,
        initialized: Boolean(document),
        employees,
        tasks,
        seats,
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

  try {
    const db = await getDb()
    const updatedAt = new Date()
    const seats = deriveSeats(body.tasks)
    await db.collection<WorkflowDocument>(COLLECTION).updateOne(
      { _id: DOCUMENT_ID },
      {
        $set: {
          employees: body.employees,
          tasks: body.tasks,
          seats,
          updatedAt,
        },
      },
      { upsert: true },
    )

    return NextResponse.json(
      {
        ok: true,
        employees: body.employees.length,
        tasks: body.tasks.length,
        seats,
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
    await db.collection<WorkflowDocument>(COLLECTION).deleteOne({ _id: DOCUMENT_ID })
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
