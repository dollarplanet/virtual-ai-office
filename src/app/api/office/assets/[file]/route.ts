import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CONTENT_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
}

function notFound() {
  return new Response('Not found', { status: 404 })
}

export async function GET(
  request: Request,
  context: { params: Promise<{ file: string }> },
) {
  const { file } = await context.params

  if (!file || !/^[a-zA-Z0-9._-]+$/.test(file) || file.includes('..')) {
    return notFound()
  }

  const directory = path.join(process.cwd(), 'data', 'generated')
  const filePath = path.join(directory, file)

  if (!filePath.startsWith(`${directory}${path.sep}`)) {
    return notFound()
  }

  try {
    const info = await stat(filePath)
    if (!info.isFile()) return notFound()

    const contentType =
      CONTENT_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream'
    const range = request.headers.get('range')
    const baseHeaders = {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=31536000, immutable',
    }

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
