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

/**
 * Models sometimes name a page in square brackets without a link, such as
 * [outage-proof] or [blog/a, blog/b]. This turns those into Markdown links.
 * Brackets that do not name pages of this site stay as they are.
 */
export function linkCitations(text: string, pages: Pick<ContextPage, 'title' | 'url'>[]): string {
  return text.replace(/\[([^[\]]+)\](?![([:])/g, (whole, inner: string) => {
    const links = inner.split(/[,，、]\s*/).map(part => {
      const address = part.trim().split(/\s+/).at(-1) ?? ''
      return address && resolveLink(address.startsWith('/') ? address : `/${address}`, address, pages)
    })
    if (!links.every(link => link)) return whole
    return links.map(link => link && `[${link.text}](${link.href})`).join(', ')
  })
}
