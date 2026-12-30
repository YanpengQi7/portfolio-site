import type { MetadataRoute } from 'next'
import { getAllBlogPosts, getAllProjects } from '@/lib/content'
import { SITE_URL } from '@/lib/site'

const PAGES = ['', '/projects', '/blog', '/cv', '/repositories', '/chat']

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, posts] = await Promise.all([getAllProjects(), getAllBlogPosts()])
  return [
    ...PAGES.map(path => ({ url: `${SITE_URL}${path}` })),
    ...projects.map(({ slug }) => ({ url: `${SITE_URL}/projects/${slug}` })),
    ...posts.map(({ slug, date, updated }) => ({ url: `${SITE_URL}/blog/${slug}`, lastModified: updated ?? date })),
  ]
}
