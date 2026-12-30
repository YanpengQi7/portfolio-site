import { escapeHtml } from '@/lib/content'
import type { BlogPost } from '@/lib/content'
import { FEED_PATH, SITE_NAME, SITE_URL } from '@/lib/site'

type FeedPost = Pick<BlogPost, 'slug' | 'title' | 'subtitle' | 'date' | 'tags'>

// Posts have a day but no time. At 17:00 UTC it is the same day in most of the world.
function toRssDate(day: string): string {
  return new Date(`${day}T17:00:00Z`).toUTCString()
}

export function buildFeed(posts: FeedPost[]): string {
  const items = posts.map(({ slug, title, subtitle, date, tags }) => {
    const url = `${SITE_URL}/blog/${slug}`
    return [
      '<item>',
      `<title>${escapeHtml(title)}</title>`,
      `<link>${url}</link>`,
      `<guid>${url}</guid>`,
      `<pubDate>${toRssDate(date)}</pubDate>`,
      `<description>${escapeHtml(subtitle)}</description>`,
      ...tags.map(tag => `<category>${escapeHtml(tag)}</category>`),
      '</item>',
    ].join('\n')
  })

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '<channel>',
    `<title>${SITE_NAME}</title>`,
    `<link>${SITE_URL}/blog</link>`,
    `<atom:link href="${SITE_URL}${FEED_PATH}" rel="self" type="application/rss+xml"/>`,
    '<description>Notes on outages, evals and running AI systems.</description>',
    '<language>en</language>',
    ...items,
    '</channel>',
    '</rss>',
    '',
  ].join('\n')
}
