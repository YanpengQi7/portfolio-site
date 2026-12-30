import { getAllBlogPosts } from '@/lib/content'
import { buildFeed } from '@/lib/feed'

// Built once per deploy. Publishing a post is a push, and that is a deploy.
export const dynamic = 'force-static'

export async function GET() {
  return new Response(buildFeed(await getAllBlogPosts()), {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  })
}
