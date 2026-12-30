import Link from 'next/link'
import { notFound } from 'next/navigation'
import SiteLinks from '@/components/site/site-links'
import styles from '@/components/site/site.module.css'
import { getAllBlogPosts, getBlogPost, withoutTitle } from '@/lib/content'
import { formatDate } from '@/lib/format-date'

export async function generateStaticParams() {
  const posts = await getAllBlogPosts()
  return posts.map(post => ({ slug: post.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getBlogPost(slug)
  if (!post) {
    return {}
  }

  return {
    title: `${post.title} — Yanpeng Qi`,
    description: post.subtitle,
    openGraph: {
      title: post.title,
      description: post.subtitle,
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.subtitle,
    },
  }
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getBlogPost(slug)
  if (!post) notFound()

  return (
    <div className={styles.page}>
      <header className={styles.side}>
        <div>
          <Link href="/blog" className={styles.home}>
            All posts
          </Link>
          <h1 className={`${styles.title} ${styles.postTitle}`}>{post.title}</h1>
          <p className={styles.intro}>{post.subtitle}</p>
          <p className={`${styles.intro} ${styles.muted}`}>
            <time dateTime={post.date}>{formatDate(post.date)}</time>, {post.readingTime}
            {post.updated && (
              <>
                <br />
                Updated <time dateTime={post.updated}>{formatDate(post.updated)}</time>
              </>
            )}
          </p>
        </div>
        <SiteLinks />
      </header>
      <main className={styles.main}>
        <article
          className={`prose-custom ${styles.article}`}
          dangerouslySetInnerHTML={{ __html: withoutTitle(post.contentHtml) }}
        />
      </main>
    </div>
  )
}
