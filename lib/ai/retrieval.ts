import { readdir, readFile } from 'fs/promises'
import path from 'path'
import matter from 'gray-matter'
import { CONTENT_ROOT, isPublishedPath } from '@/lib/published-content'

export interface Chunk {
  source: string
  text: string
  score: number
  kind: 'project' | 'profile' | 'skills' | 'blog' | 'other'
}

export interface RagResult {
  context: string
  chunks: Chunk[]
  fallback: boolean
}

// Keyword retrieval: paragraphs are scored by how often the query words appear
// in them. There are no embeddings and no vector search.
export async function retrieveContext(query: string, topK = 4): Promise<string> {
  const { context } = await retrieveRag(query, topK)
  return context
}

// The profile and skills pages are short (~700 words) and answer most
// questions about the person ("strengths", "why hire", "experience"), whose
// wording rarely matches them keyword-for-keyword. Always send them in full,
// then add the best-matching project/blog chunks on top.
const CORE_SOURCES = ['profile.md', 'skills.md']

export async function retrieveRag(query: string, topK = 4): Promise<RagResult> {
  const chunks = await loadChunks(CONTENT_ROOT)
  const core = await loadCoreDocs(CONTENT_ROOT)

  const queryTerms = tokenize(query)

  const scored: Chunk[] = chunks
    .filter(chunk => !CORE_SOURCES.includes(chunk.source))
    .map(chunk => ({
      ...chunk,
      score: scoreChunk(chunk, queryTerms),
    }))

  const top = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .filter(c => c.score > 0)

  const coreContext = core.map(c => `[${c.source}]\n${c.text}`).join('\n\n---\n\n')
  const coreChunks: Chunk[] = core.map(c => ({ ...c, score: 0 }))

  if (top.length === 0) {
    // No keyword match: the core profile alone still grounds the answer, plus
    // a compact list of projects so "what has he built?" style questions work.
    const projectLeads = Array.from(
      new Map(
        chunks
          .filter(c => c.kind === 'project')
          .map(c => [c.source, `[${c.source}]\n${c.text}`] as const),
      ).values(),
    )
    return {
      context: [coreContext, ...projectLeads].join('\n\n---\n\n'),
      chunks: coreChunks,
      fallback: true,
    }
  }

  return {
    context: [coreContext, ...top.map(c => `[${c.source}]\n${c.text}`)].join('\n\n---\n\n'),
    chunks: [...top, ...coreChunks],
    fallback: false,
  }
}

// The file reads below are marked turbopackIgnore because their paths are not
// static. Without it the build copies the whole project into the function.
// next.config.ts lists the content files to include.
async function loadCoreDocs(dir: string): Promise<Omit<Chunk, 'score'>[]> {
  const docs: Omit<Chunk, 'score'>[] = []
  for (const source of CORE_SOURCES) {
    try {
      const raw = await readFile(path.join(/*turbopackIgnore: true*/ dir, source), 'utf-8')
      docs.push({ source, text: matter(raw).content.trim(), kind: inferKind(source) })
    } catch {
      // Missing core doc: retrieval still works from the remaining content.
    }
  }
  return docs
}

async function loadChunks(dir: string): Promise<Omit<Chunk, 'score'>[]> {
  const chunks: Omit<Chunk, 'score'>[] = []

  async function walk(currentDir: string) {
    const entries = await readdir(/*turbopackIgnore: true*/ currentDir, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name)
      if (!isPublishedPath(fullPath)) continue
      if (entry.isDirectory()) {
        await walk(fullPath)
      } else if (entry.name.endsWith('.md')) {
        const raw = await readFile(/*turbopackIgnore: true*/ fullPath, 'utf-8')
        const { data, content } = matter(raw)
        // Split into paragraphs as chunks
        const paragraphs = content.split(/\n\n+/).filter(p => p.trim().length > 50)
        const source = path.relative(process.cwd(), fullPath).replace(/^content\//, '')
        const kind = inferKind(source)
        const title = typeof data.title === 'string' ? data.title : ''
        const subtitle = typeof data.subtitle === 'string' ? data.subtitle : ''
        const tech = Array.isArray(data.tech) ? data.tech.join(' ') : ''
        const lead = [title, subtitle, tech].filter(Boolean).join('\n')

        for (const para of paragraphs) {
          const text = [lead, para.trim()].filter(Boolean).join('\n')
          chunks.push({ source, text, kind })
        }
      }
    }
  }

  await walk(dir)
  return chunks
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/\W+/)
    .filter(t => t.length > 2)
    .filter(t => !STOPWORDS.has(t))
}

function scoreChunk(chunk: Omit<Chunk, 'score'>, queryTerms: string[]): number {
  const lowerText = chunk.text.toLowerCase()
  const lowerSource = chunk.source.toLowerCase()
  const leadText = lowerText.slice(0, 240)
  const phraseBoost = lowerText.includes('what it is') ? 1 : 0
  const projectBoost =
    chunk.kind === 'project' && queryTerms.some(term => term === 'project' || term === 'projects' || term === 'built')
      ? 3
      : 0
  const experienceBoost =
    chunk.kind === 'profile' && queryTerms.some(term => term === 'amazon' || term === 'experience' || term === 'work')
      ? 12
      : 0
  const sourceBoost = queryTerms.reduce(
    (score, term) => score + (lowerSource.includes(term) ? 5 : 0),
    0,
  )
  const leadBoost = queryTerms.reduce(
    (score, term) => score + (leadText.includes(term) ? 2 : 0),
    0,
  )

  const keywordScore = queryTerms.reduce((score, term) => {
    const escaped = escapeRegExp(term)
    const matches = lowerText.match(new RegExp(`\\b${escaped}\\b`, 'g')) || []
    return score + Math.min(matches.length, 3)
  }, 0)

  return keywordScore + sourceBoost + leadBoost + phraseBoost + projectBoost + experienceBoost
}

function inferKind(source: string): Chunk['kind'] {
  if (source.startsWith('projects/')) return 'project'
  if (source === 'profile.md') return 'profile'
  if (source === 'skills.md') return 'skills'
  if (source.startsWith('blog/')) return 'blog'
  return 'other'
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'you', 'are', 'was', 'will', 'can', 'could', 'would',
  'what', 'which', 'about', 'have', 'has', 'with', 'from', 'into', 'than', 'that',
  'this', 'those', 'their', 'them', 'they', 'your', 'were', 'been', 'being', 'build',
  'does', 'did', 'done', 'involved', 'use', 'used', 'tell', 'how', 'its', 'it', 'me', 'my', 'his',
  'her', 'him', 'she', 'who', 'why', 'when', 'where', 'yanpeng',
])
