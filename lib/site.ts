import type { Metadata } from 'next'

export const SITE_URL = 'https://yanpengqi.com'
export const SITE_NAME = 'Yanpeng Qi'
export const FEED_PATH = '/rss.xml'

type PageInfo = {
  /** The address of the page on this site, such as /blog. */
  path: string
  /** For the browser tab and search results. */
  title: string
  description: string
  /** For link previews, when it should differ from `title`. */
  shareTitle?: string
  /** Only for pages that have no opengraph-image file next to them. */
  image?: string
  article?: { published: string; modified?: string; tags: string[] }
}

/**
 * The site also answers on www and on its vercel.app address, so every page
 * names the one address that counts. Next.js replaces nested fields such as
 * `openGraph` and `alternates` as a whole, so each page needs all of them.
 */
export function pageMetadata({ path, title, description, shareTitle = title, image, article }: PageInfo): Metadata {
  const images = image ? { images: [{ url: image, width: 1200, height: 630 }] } : {}
  const shared = { url: path, siteName: SITE_NAME, title: shareTitle, description, ...images }
  return {
    title,
    description,
    alternates: { canonical: path, types: { 'application/rss+xml': FEED_PATH } },
    openGraph: article
      ? {
          ...shared,
          type: 'article',
          publishedTime: article.published,
          modifiedTime: article.modified ?? article.published,
          authors: [SITE_URL],
          tags: article.tags,
        }
      : { ...shared, type: 'website' },
    twitter: { card: 'summary_large_image', title: shareTitle, description, ...images },
  }
}

export const HOME: PageInfo = {
  path: '/',
  title: 'Yanpeng Qi — Senior SRE & AI Builder',
  description: 'Senior SRE at Instacart. AI tools for incident response, tested with evals, and experiments on how AI systems fail.',
  image: '/opengraph-image',
}

// Search engines read this. Everything in it is also visible on the site.
export const PERSON = {
  '@type': 'Person',
  '@id': `${SITE_URL}/#person`,
  name: SITE_NAME,
  url: SITE_URL,
  jobTitle: 'Senior Site Reliability Engineer',
  worksFor: { '@type': 'Organization', name: 'Instacart' },
  sameAs: ['https://github.com/YanpengQi7', 'https://www.linkedin.com/in/yanpeng-qi/'],
}
