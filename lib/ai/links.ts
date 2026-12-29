import type { ContextPage } from '@/lib/ai/retrieval'

const lastPart = (address: string) => address.replace(/\/+$/, '').split('/').at(-1)

/**
 * Models sometimes get an address of this site slightly wrong. This finds the
 * page they meant. It returns null when there is no such page, so that the
 * visitor gets plain text instead of a dead link.
 */
export function resolveLink(
  href: string | undefined,
  text: string,
  pages: Pick<ContextPage, 'title' | 'url'>[],
): { href: string; text: string; external: boolean } | null {
  if (!href) return null
  if (/^(https?:\/\/|mailto:)/i.test(href)) return { href, text, external: true }

  const path = href.split(/[?#]/)[0]
  const page = pages.find(p => p.url === path) ?? pages.find(p => lastPart(p.url) === lastPart(path))
  if (!page) return null

  // Show a title in place of an address. /cv holds two pages, so it has no single title.
  const showsAddress = text.includes('/') || text === lastPart(page.url)
  const title = page.url === '/cv' ? 'CV' : page.title
  return { href: page.url, text: showsAddress ? title : text, external: false }
}
