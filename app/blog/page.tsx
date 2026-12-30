import Link from 'next/link'
import PostList from '@/components/site/post-list'
import SiteLinks from '@/components/site/site-links'
import styles from '@/components/site/site.module.css'
import { getAllBlogPosts } from '@/lib/content'

export const metadata = {
  title: 'Yanpeng Qi — Writing',
  description: 'Notes on outages, evals and running AI systems.',
  openGraph: {
    title: 'Yanpeng Qi — Writing',
    description: 'Notes on outages, evals and running AI systems.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Yanpeng Qi — Writing',
    description: 'Notes on outages, evals and running AI systems.',
  },
}

export default async function BlogPage() {
  const posts = await getAllBlogPosts()

  return (
    <div className={styles.page}>
      <header className={styles.side}>
        <div>
          <Link href="/" className={styles.home}>
            Yanpeng Qi
          </Link>
          <h1 className={styles.title}>Writing</h1>
          <p className={styles.intro}>Notes on outages, evals and running AI systems.</p>
        </div>
        <SiteLinks current="/blog" />
      </header>
      <main className={styles.main}>
        <PostList posts={posts} />
      </main>
    </div>
  )
}
