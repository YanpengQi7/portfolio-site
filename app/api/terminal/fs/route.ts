import { readdir, readFile, stat } from 'fs/promises'
import path from 'path'
import { CONTENT_ROOT, isPublishedPath } from '@/lib/published-content'

const MAX_FILE_BYTES = 50_000

function notFound() {
  return Response.json({ error: 'No such file or directory' }, { status: 404 })
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const op = searchParams.get('op')
  const targetPath = path.resolve(CONTENT_ROOT, path.normalize(searchParams.get('path') || '.'))

  // An unpublished path gets the same answer as one that does not exist.
  if (!isPublishedPath(targetPath)) return notFound()

  try {
    if (op === 'list') {
      const targetStat = await stat(targetPath)
      if (!targetStat.isDirectory()) {
        return Response.json({ error: 'Path is not a directory' }, { status: 400 })
      }

      const entries = await readdir(targetPath, { withFileTypes: true })
      return Response.json({
        entries: entries
          .filter(entry => isPublishedPath(path.join(targetPath, entry.name)))
          .filter(entry => entry.isDirectory() || entry.name.endsWith('.md'))
          .map(entry => (entry.isDirectory() ? `${entry.name}/` : entry.name))
          .sort(),
      })
    }

    if (op === 'read') {
      const fileStat = await stat(targetPath)
      if (!fileStat.isFile() || fileStat.size > MAX_FILE_BYTES) {
        return Response.json({ error: 'File not allowed' }, { status: 400 })
      }

      const content = await readFile(targetPath, 'utf-8')
      return Response.json({ content })
    }

    return Response.json({ error: 'Unknown operation' }, { status: 400 })
  } catch {
    return notFound()
  }
}
