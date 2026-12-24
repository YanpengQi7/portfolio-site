import path from 'path'

// The only parts of content/ that the site may show. This is an allowlist on
// purpose: anything else in the folder, such as content/scheduled/ with posts
// that are not out yet, stays unreadable however its path is spelled.
const PUBLISHED_DIRS = ['blog', 'projects']
const PUBLISHED_FILES = ['profile.md', 'skills.md']

export const CONTENT_ROOT = path.join(process.cwd(), 'content')

/** Takes an absolute path that is already resolved (no `..` left in it). */
export function isPublishedPath(fullPath: string): boolean {
  const relative = path.relative(CONTENT_ROOT, fullPath)
  if (relative === '') return true

  const [first, ...rest] = relative.split(path.sep)
  if (PUBLISHED_DIRS.includes(first)) return true
  return rest.length === 0 && PUBLISHED_FILES.includes(first)
}

/** A slug from a URL may contain an encoded slash, so it must not become a path. */
export function isSafeSlug(slug: string): boolean {
  return /^[a-z0-9-]+$/i.test(slug)
}
