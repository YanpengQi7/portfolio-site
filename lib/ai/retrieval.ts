import { readdir, readFile } from 'fs/promises'
import path from 'path'
import matter from 'gray-matter'
import { CONTENT_ROOT, isPublishedPath } from '@/lib/published-content'

export type PageKind = 'profile' | 'skills' | 'project' | 'blog'

export type Page = {
  source: string
  kind: PageKind
  title: string
  subtitle: string
  /** Where the visitor can read it. The profile and skills are shown on the CV page. */
  url: string
  body: string
}

export type ContextPage = Pick<Page, 'title' | 'url' | 'kind'>

export type SiteContext = {
  text: string
  pages: ContextPage[]
  allPages: boolean
}

// The published site is small enough to send to the model whole. Nothing can be
// missed that way, whatever words or language the question uses. Only a model
// with a small limit gets a selection, made by keyword. There are no embeddings.
export function buildContext(pages: Page[], query: string, maxChars: number): SiteContext {
  const everything = pages.map(renderPage).join(PAGE_BREAK)
  if (everything.length <= maxChars) {
    return { text: everything, pages: pages.map(toContextPage), allPages: true }
  }
  return selectContext(pages, query, maxChars)
}

const PAGE_BREAK = '\n\n=====\n\n'

function selectContext(pages: Page[], query: string, maxChars: number): SiteContext {
  // The profile and skills answer most questions about the person, and the list
  // of the other pages answers "what else is there".
  const others = pages.filter(page => page.kind !== 'profile' && page.kind !== 'skills')
  // The list of pull requests keeps growing, so it competes with the other
  // sections instead of taking room in every answer.
  const contributions: Page[] = []
  const core = pages.filter(page => !others.includes(page)).map(page => {
    const sections = page.body.split(/\n(?=## )/)
    const isContributions = (section: string) => section.startsWith('## Open Source Contributions')
    if (!sections.some(isContributions)) return page
    contributions.push({ ...page, body: sections.filter(isContributions).join('\n') })
    return { ...page, body: sections.filter(section => !isContributions(section)).join('\n') }
  })
  const list = others
    .map(page => (page.kind === 'project'
      ? `- Project: ${page.title}. ${page.subtitle} (${page.url})`
      : `- Post: ${page.title} (${page.url})`))
    .concat(contributions.map(page => `- CV: open source contributions, merged and open pull requests (${page.url})`))
    .join('\n')

  const blocks = [...core.map(renderPage), `All projects and posts on the site:\n${list}`]
  let used = blocks.join(PAGE_BREAK).length
  const picked = new Map<Page, string[]>()

  for (const { page, text } of rankSections([...others, ...contributions], query)) {
    const cost = text.length + (picked.has(page) ? 2 : renderHeader(page).length + PAGE_BREAK.length)
    if (used + cost > maxChars) continue
    used += cost
    picked.set(page, [...(picked.get(page) ?? []), text])
  }

  for (const [page, sections] of picked) {
    blocks.push(`${renderHeader(page)}${sections.join('\n\n')}`)
  }

  return {
    text: blocks.join(PAGE_BREAK).slice(0, maxChars),
    pages: [...core, ...picked.keys()].map(toContextPage),
    allPages: false,
  }
}

type Section = { page: Page; text: string }

/** Sections that share words with the question, best first. Rare words count more. */
export function rankSections(pages: Page[], query: string): Array<Section & { score: number }> {
  const terms = queryTerms(query)
  if (terms.length === 0) return []

  const sections = pages.flatMap(page =>
    splitSections(page.body).map(text => {
      const heading = words(`${page.title} ${page.subtitle} ${page.source}`)
      return { page, text, heading: new Set(heading), body: words(text) }
    }),
  )
  const weights = new Map(terms.map(term => {
    const hits = sections.filter(s => s.heading.has(term) || s.body.includes(term)).length
    return [term, hits === 0 ? 0 : Math.log(1 + sections.length / hits)] as const
  }))

  return sections
    .map(({ page, text, heading, body }) => ({
      page,
      text,
      score: terms.reduce((score, term) => {
        const count = Math.min(body.filter(word => word === term).length, 3)
        return score + (count + (heading.has(term) ? 2 : 0)) * weights.get(term)!
      }, 0),
    }))
    .filter(section => section.score > 0)
    .sort((a, b) => b.score - a.score)
}

function splitSections(body: string): string[] {
  return body.split(/\n(?=#{1,3} )/).map(section => section.trim()).filter(Boolean)
}

function words(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).map(stem)
}

// "crashes", "crashed" and "crash" should match each other. This is only for
// comparing words, so it does not matter that some results are not real words.
function stem(word: string): string {
  if (word.length <= 4) return word.length === 4 && word.endsWith('s') ? word.slice(0, -1) : word
  return word.replace(/(ing|ed|es|s|e)$/, '')
}

export function queryTerms(query: string): string[] {
  const english = Object.entries(CHINESE_TERMS)
    .filter(([chinese]) => query.includes(chinese))
    .map(([, translation]) => translation)
    .join(' ')
  const kept = (`${query} ${english}`.toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .filter(word => word.length > 1 && !STOPWORDS.has(word))
  return Array.from(new Set(kept.map(stem)))
}

// The pages are in English, so a Chinese question shares no words with them.
// This covers the topics on the site. It is only used for a selection.
const CHINESE_TERMS: Record<string, string> = {
  数据库: 'database postgresql',
  断连: 'outage connection refused',
  断开: 'outage connection',
  卡住: 'stuck silent hang waiting',
  超时: 'timeout',
  宕机: 'outage crash down',
  崩溃: 'crash',
  故障: 'outage incident failure',
  事故: 'incident outage postmortem',
  可靠性: 'reliability',
  监控: 'monitoring metrics alert',
  告警: 'alert',
  网关: 'gateway',
  推理: 'inference serving',
  模型: 'model',
  路由: 'routing',
  检索: 'retrieval rag',
  评估: 'eval rubric',
  评测: 'eval rubric',
  提示词: 'prompt',
  智能体: 'agent',
  代码审查: 'code review',
  容量: 'capacity traffic',
  流量: 'traffic',
  开源: 'open source contributions',
  贡献: 'open source contributions',
  合并: 'merged pull requests',
  PR: 'pull requests',
  留学: 'graduate admissions study abroad',
  申请: 'admissions application',
  插件: 'plugin',
  缓存: 'redis cache',
  容器: 'kubernetes fargate container',
  云: 'aws lambda',
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'you', 'are', 'was', 'will', 'can', 'could', 'would', 'an', 'in', 'on', 'of',
  'to', 'is', 'at', 'by', 'or', 'as', 'be', 'if', 'do', 'he', 'we', 'so', 'any', 'all', 'had', 'not',
  'what', 'which', 'about', 'have', 'has', 'with', 'from', 'into', 'than', 'that',
  'this', 'those', 'their', 'them', 'they', 'your', 'were', 'been', 'being',
  'does', 'did', 'done', 'use', 'used', 'tell', 'how', 'its', 'it', 'me', 'my', 'his',
  'her', 'him', 'she', 'who', 'why', 'when', 'where', 'yanpeng', 'qi',
])

function renderHeader(page: Page): string {
  const title = page.subtitle ? `${page.title}: ${page.subtitle}` : page.title
  return `PAGE ${page.url} (${page.kind})\n${title}\n\n`
}

function renderPage(page: Page): string {
  return `${renderHeader(page)}${page.body}`
}

function toContextPage({ title, url, kind }: Page): ContextPage {
  return { title, url, kind }
}

let cached: Promise<Page[]> | undefined

/** All published pages: profile, skills, projects, then posts from new to old. */
export function loadPages(): Promise<Page[]> {
  // A deployment never changes its content, so read the files once per server.
  if (process.env.NODE_ENV !== 'production') return readPages()
  cached ??= readPages().catch(error => {
    cached = undefined
    throw error
  })
  return cached
}

// The file reads below are marked turbopackIgnore because their paths are not
// static. Without it the build copies the whole project into the function.
// next.config.ts lists the content files to include.
async function readPages(): Promise<Page[]> {
  const [projects, posts] = await Promise.all([readFolder('projects'), readFolder('blog')])
  projects.sort((a, b) => a.order - b.order)
  posts.sort((a, b) => b.date.localeCompare(a.date))
  const core = await Promise.all([readPage('profile.md', 'profile'), readPage('skills.md', 'skills')])
  return [...core, ...projects, ...posts].map(({ source, kind, title, subtitle, url, body }) => ({
    source, kind, title, subtitle, url, body,
  }))
}

/**
 * Repeats the job on every line of the work history. The model once moved a line
 * from the earlier job to the current one, because the heading was far above it.
 */
export function labelJobs(profile: string): string {
  let job = ''
  return profile
    .split('\n')
    .map(line => {
      if (/^#{1,2} /.test(line)) job = ''
      if (line.startsWith('### ')) job = line.slice(4).split('|')[0].trim()
      return job && line.startsWith('- ') ? `- (${job}) ${line.slice(2)}` : line
    })
    .join('\n')
}

async function readFolder(folder: 'projects' | 'blog') {
  const files = await readdir(path.join(/*turbopackIgnore: true*/ CONTENT_ROOT, folder))
  return Promise.all(
    files
      .filter(file => file.endsWith('.md'))
      .sort()
      .map(file => readPage(`${folder}/${file}`, folder === 'projects' ? 'project' : 'blog')),
  )
}

async function readPage(source: string, kind: PageKind): Promise<Page & { order: number; date: string }> {
  const fullPath = path.join(/*turbopackIgnore: true*/ CONTENT_ROOT, source)
  if (!isPublishedPath(fullPath)) throw new Error(`${source} is not published`)

  const { data, content } = matter(await readFile(/*turbopackIgnore: true*/ fullPath, 'utf-8'))
  const slug = data.slug || path.basename(source, '.md')
  const date = data.date ? new Date(data.date).toISOString().slice(0, 10) : ''
  const facts = [
    data.status && `Status: ${data.status}`,
    data.year && `Year: ${data.year}`,
    date && `Published: ${date}`,
    Array.isArray(data.tech) && `Tech: ${data.tech.join(', ')}`,
    data.repoUrl && `Code: ${data.repoUrl}`,
    data.demoUrl && `Demo: ${data.demoUrl}`,
  ].filter(Boolean)

  return {
    source,
    kind,
    title: data.title ?? slug,
    subtitle: data.subtitle ?? '',
    url: kind === 'project' ? `/projects/${slug}` : kind === 'blog' ? `/blog/${slug}` : '/cv',
    body: [facts.join('\n'), kind === 'profile' ? labelJobs(content.trim()) : content.trim()].filter(Boolean).join('\n\n'),
    order: data.order ?? 1000,
    date,
  }
}
