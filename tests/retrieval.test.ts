import { readdir } from 'node:fs/promises'
import { beforeAll, describe, expect, it } from 'vitest'
import { buildContext, labelJobs, loadPages } from '@/lib/ai/retrieval'
import type { Page } from '@/lib/ai/retrieval'

// Questions and the page that answers each one.
const QUESTIONS: Array<[question: string, page: string]> = [
  ['What does outage-proof do?', '/projects/outage-proof'],
  ['What happens to an app when its database goes away?', '/projects/outage-proof'],
  ['Did any open source apps crash when Redis went away?', '/projects/outage-proof'],
  ['How does the RAG pipeline in Admitly work?', '/projects/admitly'],
  ['How does the incident copilot find the cause of an alert?', '/projects/ai-reliability-copilot'],
  ['What has Yanpeng learned about LLM serving and batching?', '/blog/continuous-batching-changes-how-i-think-about-llm-serving'],
  ['When does Yanpeng pick Fargate over Lambda?', '/blog/kubernetes-lambda-and-fargate-are-different-abstractions-not-just-different-services'],
  ['Yanpeng 研究过数据库断连或者卡住会怎样吗？', '/projects/outage-proof'],
  ['Admitly 的检索是怎么做的？', '/projects/admitly'],
  ['有没有做过推理服务故障的实验？', '/projects/inference-outage-lab'],
  ['怎么评估事故报告的质量？', '/blog/i-scored-my-llm-incident-reports-against-a-rubric'],
  ['留学申请方面做了什么产品？', '/projects/admitly'],
]

let pages: Page[]
beforeAll(async () => {
  pages = await loadPages()
})

describe('loadPages', () => {
  it('reads every published page and nothing that is only scheduled', async () => {
    const published = (await Promise.all(['blog', 'projects'].map(dir => readdir(`content/${dir}`)))).flat()
    expect(pages).toHaveLength(published.filter(file => file.endsWith('.md')).length + 2)
    expect(pages.filter(page => page.source.includes('scheduled'))).toEqual([])
  })
})

describe('labelJobs', () => {
  it('names the job on each line of the work history, and nowhere else', () => {
    const profile = '## Work\n### SRE — A (2026) | Seattle\n- one\n### SDE — B (2021 – 2026)\n**Team**\n- two\n## Contact\n- Email'
    expect(labelJobs(profile).split('\n').filter(line => line.startsWith('- '))).toEqual([
      '- (SRE — A (2026)) one',
      '- (SDE — B (2021 – 2026)) two',
      '- Email',
    ])
  })

  it('does not put the earlier work under the current job', () => {
    const profile = pages.find(page => page.kind === 'profile')!.body
    const assistant = profile.split('\n').find(line => line.includes('internal AI knowledge assistant'))
    expect(assistant).toContain('2021')
    expect(assistant).not.toContain('Instacart')
  })
})

describe('buildContext', () => {
  it('sends the whole site to a model that has room for it', () => {
    const { text, allPages } = buildContext(pages, 'anything', 200_000)
    expect(allPages).toBe(true)
    for (const page of pages) expect(text).toContain(page.body)
  })

  it.each(QUESTIONS)('selects the right page for a small model: %s', (question, url) => {
    const { text, allPages, pages: used } = buildContext(pages, question, 16_000)
    expect(allPages).toBe(false)
    expect(text.length).toBeLessThanOrEqual(16_000)
    expect(used.map(page => page.url)).toContain(url)
  })

  it.each([
    'Which of his pull requests were merged?',
    'What open source contributions has he made?',
    '他给哪些开源项目做过贡献？',
    '有哪些 PR 已经合并了？',
  ])('gives a small model the list of pull requests when asked: %s', question => {
    expect(buildContext(pages, question, 16_000).text).toContain('github.com/NodeBB/NodeBB/pull/15278')
  })

  it('has room for the right page when more posts are published', () => {
    const post = pages.find(page => page.kind === 'blog')!
    const more = Array.from({ length: 10 }, (_, i): Page => ({
      ...post, title: `A new post with a title of a usual length, number ${i}`, url: `/blog/new-post-${i}`, body: 'New.',
    }))
    for (const [question, url] of QUESTIONS) {
      expect(buildContext([...pages, ...more], question, 16_000).pages.map(page => page.url), question).toContain(url)
    }
  })

  it('always gives a small model the profile and the list of all projects', () => {
    const { text } = buildContext(pages, 'zzz', 16_000)
    expect(text).toContain('Instacart')
    for (const page of pages.filter(p => p.kind === 'project')) expect(text).toContain(page.url)
  })
})
