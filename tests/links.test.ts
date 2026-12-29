import { expect, it } from 'vitest'
import { linkCitations, resolveLink } from '@/lib/ai/links'

const pages = [
  { title: 'Profile', url: '/cv' },
  { title: 'Skills', url: '/cv' },
  { title: 'outage-proof', url: '/projects/outage-proof' },
  { title: 'The Outage Nobody Noticed', url: '/blog/the-outage-nobody-noticed' },
]
const resolve = (href: string, text: string) => {
  const link = resolveLink(href, text, pages)
  return link && [link.href, link.text]
}

it('keeps a correct link', () => {
  expect(resolve('/projects/outage-proof', 'the tool')).toEqual(['/projects/outage-proof', 'the tool'])
})

it('repairs an address that is slightly wrong', () => {
  expect(resolve('/blog/blog/the-outage-nobody-noticed', 'this post')).toEqual(['/blog/the-outage-nobody-noticed', 'this post'])
})

it('shows the title when the text is an address', () => {
  expect(resolve('/blog/the-outage-nobody-noticed', 'blog/the-outage-nobody-noticed')?.[1]).toBe('The Outage Nobody Noticed')
  expect(resolve('/cv', '/cv')?.[1]).toBe('CV')
})

it('drops a link to a page that does not exist', () => {
  expect(resolve('/projects/made-up', 'made-up')).toBeNull()
  expect(resolve('javascript:alert(1)', 'x')).toBeNull()
})

it('keeps links to other sites', () => {
  expect(resolve('https://github.com/a/b', 'a/b')).toEqual(['https://github.com/a/b', 'a/b'])
})

it('turns page names in brackets into links', () => {
  expect(linkCitations('See [cv].', pages)).toBe('See [CV](/cv).')
  expect(linkCitations('[outage-proof, blog/the-outage-nobody-noticed]', pages)).toBe(
    '[outage-proof](/projects/outage-proof), [The Outage Nobody Noticed](/blog/the-outage-nobody-noticed)',
  )
  expect(linkCitations('[outage-proof /projects/outage-proof]', pages)).toBe('[outage-proof](/projects/outage-proof)')
})

it('leaves other brackets and real links alone', () => {
  for (const text of ['an array [1, 2]', '[the tool](/projects/outage-proof)', '[outage-proof, something else]']) {
    expect(linkCitations(text, pages)).toBe(text)
  }
})
