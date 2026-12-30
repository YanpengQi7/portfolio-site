import { execFileSync } from 'node:child_process'
import { readdir, readFile } from 'node:fs/promises'
import matter from 'gray-matter'
import { describe, expect, it } from 'vitest'
import sitemap from '@/app/sitemap'
import { getAllBlogPosts, getAllProjects } from '@/lib/content'
import { buildFeed } from '@/lib/feed'
import { nextPosts, postsAboutProject, projectsInPost } from '@/lib/related'

const link = (href: string) => ({ contentHtml: `<a href="${href}">x</a>` })

describe('sitemap and feed', () => {
  it('list every published post and no scheduled one', async () => {
    const [posts, scheduled] = await Promise.all([getAllBlogPosts(), readdir('content/scheduled')])
    const urls = (await sitemap()).map(entry => entry.url)
    const feed = buildFeed(posts)
    for (const { slug } of posts) {
      expect(urls).toContain(`https://yanpengqi.com/blog/${slug}`)
      expect(feed).toContain(`<link>https://yanpengqi.com/blog/${slug}</link>`)
    }
    for (const file of scheduled.filter(name => name.endsWith('.md'))) {
      expect(urls.join()).not.toContain(file.replace('.md', ''))
      expect(feed).not.toContain(file.replace('.md', ''))
    }
  })

  it('escapes titles and gives each post a valid date', () => {
    const feed = buildFeed([{ slug: 'a', title: 'R&D <now>', subtitle: 's', date: '2026-12-28', tags: [] }])
    expect(feed).toContain('<title>R&amp;D &lt;now&gt;</title>')
    expect(feed).toContain('<pubDate>Mon, 28 Dec 2026 17:00:00 GMT</pubDate>')
  })
})

describe('related pages', () => {
  const repoUrl = 'https://github.com/YanpengQi7/bowout'

  it('match a repository by its whole name', () => {
    expect(projectsInPost(link(`${repoUrl}#why`), [{ repoUrl }])).toHaveLength(1)
    expect(projectsInPost(link(`${repoUrl}-demo`), [{ repoUrl }])).toHaveLength(0)
    expect(projectsInPost(link(repoUrl), [{ repoUrl: undefined }])).toHaveLength(0)
  })

  it('connect the posts and projects of this site', async () => {
    const [posts, projects] = await Promise.all([getAllBlogPosts(), getAllProjects()])
    const tool = projects.find(({ slug }) => slug === 'flake8-tmo')!
    expect(postsAboutProject(tool, posts).map(({ slug }) => slug)).toContain('which-python-clients-wait-forever-by-default')
  })

  it('suggest other posts, the closest first', () => {
    const post = (slug: string, ...tags: string[]) => ({ slug, tags })
    const all = [post('new', 'x'), post('self', 'a', 'b'), post('one', 'a'), post('two', 'a', 'b')]
    expect(nextPosts(all[1], all, 2).map(({ slug }) => slug)).toEqual(['two', 'one'])
  })
})

// These go out on their own, so a mistake must show up before their day.
describe('scheduled posts', () => {
  it('can all be published', async () => {
    const files = (await readdir('content/scheduled')).filter(name => name.endsWith('.md'))
    const published = await readdir('content/blog')
    for (const file of files) {
      const { data, content } = matter(await readFile(`content/scheduled/${file}`, 'utf8'))
      expect(data, file).toMatchObject({ title: expect.any(String), subtitle: expect.any(String), tags: expect.any(Array) })
      expect(content, `${file}: the site does not render quotes that start with ">"`).not.toMatch(/^>/m)
      expect(published).not.toContain(file)
    }
  })

  it('all have a date that the publish script can read', () => {
    // On this day nothing is due, so the script only checks the files.
    const output = execFileSync('./scripts/publish-due-posts.sh', { env: { ...process.env, TODAY: '2000-01-01' }, encoding: 'utf8' })
    expect(output).not.toContain('published')
  })
})
