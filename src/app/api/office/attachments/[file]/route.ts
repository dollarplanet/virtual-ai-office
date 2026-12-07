import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { deleteStoredAttachment } from '@/lib/attachment-storage'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const IMAGE_CONTENT_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
}

const TEXT_CONTENT_TYPES: Record<string, string> = {
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.markdown': 'text/plain; charset=utf-8',
  '.csv': 'text/plain; charset=utf-8',
  '.tsv': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.log': 'text/plain; charset=utf-8',
  '.yaml': 'text/plain; charset=utf-8',
  '.yml': 'text/plain; charset=utf-8',
}

function notFound() {
  return new Response('Not found', { status: 404 })
}

function resolveFile(file: string) {
  if (!file || !/^[a-zA-Z0-9._-]+$/.test(file) || file.includes('..')) {
    return null
  }
  const directory = path.join(process.cwd(), 'data', 'attachments')
  const filePath = path.join(directory, file)
  if (!filePath.startsWith(`${directory}${path.sep}`)) return null
  return filePath
}

export async function GET(
  request: Request,
  context: { params: Promise<{ file: string }> },
) {
  const { file } = await context.params
  const filePath = resolveFile(file)
  if (!filePath) return notFound()

  try {
    const info = await stat(filePath)
    if (!info.isFile()) return notFound()

    const extension = path.extname(file).toLowerCase()
    const contentType =
      IMAGE_CONTENT_TYPES[extension] ??
      TEXT_CONTENT_TYPES[extension] ??
      'text/plain; charset=utf-8'
    const baseHeaders = {
      'Content-Type': contentType,
      'Content-Disposition': 'inline',
      'X-Content-Type-Options': 'nosniff',
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=31536000, immutable',
    }

    const range = request.headers.get('range')
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range)
      if (!match) {
        return new Response('Range not satisfiable', {
          status: 416,
          headers: { 'Content-Range': `bytes */${info.size}` },
        })
      }

      const [, rawStart, rawEnd] = match
      let start = rawStart ? Number(rawStart) : 0
      let end = rawEnd ? Number(rawEnd) : info.size - 1

      if (!rawStart && rawEnd) {
        start = Math.max(0, info.size - Number(rawEnd))
        end = info.size - 1
      }

      if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        start < 0 ||
        start >= info.size ||
        start > end
      ) {
        return new Response('Range not satisfiable', {
          status: 416,
          headers: { 'Content-Range': `bytes */${info.size}` },
        })
      }

      end = Math.min(end, info.size - 1)
      const data = await readFile(filePath)
      const chunk = data.subarray(start, end + 1)

      return new Response(new Uint8Array(chunk), {
        status: 206,
        headers: {
          ...baseHeaders,
          'Content-Length': String(chunk.length),
          'Content-Range': `bytes ${start}-${end}/${info.size}`,
        },
      })
    }

    const data = await readFile(filePath)
    return new Response(new Uint8Array(data), {
      headers: {
        ...baseHeaders,
        'Content-Length': String(info.size),
      },
    })
  } catch {
    return notFound()
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ file: string }> },
) {
  const { file } = await context.params
  if (!resolveFile(file)) {
    return new Response('Not found', { status: 404 })
  }

  const deleted = await deleteStoredAttachment(file)
  return new Response(null, {
    status: deleted ? 204 : 404,
    headers: { 'Cache-Control': 'no-store' },
  })
}
