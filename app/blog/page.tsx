import Link from 'next/link'
import PostList from '@/components/site/post-list'
import SiteLinks from '@/components/site/site-links'
import styles from '@/components/site/site.module.css'
import { getAllBlogPosts } from '@/lib/content'
import { FEED_PATH, pageMetadata } from '@/lib/site'

export const metadata = pageMetadata({
  path: '/blog',
  title: 'Yanpeng Qi — Writing',
  description: 'Notes on outages, evals and running AI systems.',
})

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
          <p className={`${styles.intro} ${styles.actions}`}>
            <a href={FEED_PATH}>RSS feed</a>
          </p>
        </div>
        <SiteLinks current="/blog" />
      </header>
      <main className={styles.main}>
        <PostList posts={posts} />
      </main>
    </div>
  )
}
