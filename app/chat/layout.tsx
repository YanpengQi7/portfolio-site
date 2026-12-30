import { pageMetadata } from '@/lib/site'

// The page itself runs in the browser, so it cannot export metadata.
export const metadata = pageMetadata({
  path: '/chat',
  title: 'Yanpeng Qi — Ask my AI',
  description: 'Ask about the work, projects and posts of Yanpeng Qi. The answers come from the text of this site.',
  image: '/opengraph-image',
})

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return children
}
