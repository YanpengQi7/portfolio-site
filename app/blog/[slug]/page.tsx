import Link from 'next/link'
import { notFound } from 'next/navigation'
import JsonLd from '@/components/json-ld'
import PostList from '@/components/site/post-list'
import ProjectEntry from '@/components/site/project-entry'
import SiteLinks from '@/components/site/site-links'
import styles from '@/components/site/site.module.css'
import { getAllBlogPosts, getAllProjects, getBlogPost, withoutTitle } from '@/lib/content'
import { formatDate } from '@/lib/format-date'
import { nextPosts, projectsInPost } from '@/lib/related'
import { PERSON, SITE_URL, pageMetadata } from '@/lib/site'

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

  return pageMetadata({
    path: `/blog/${slug}`,
    title: `${post.title} — Yanpeng Qi`,
    shareTitle: post.title,
    description: post.subtitle,
    article: { published: post.date, modified: post.updated, tags: post.tags },
  })
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getBlogPost(slug)
  if (!post) notFound()

  const [allProjects, allPosts] = await Promise.all([getAllProjects(), getAllBlogPosts()])
  const projects = projectsInPost(post, allProjects)

  return (
    <div className={styles.page}>
      <JsonLd
        data={{
          '@type': 'BlogPosting',
          headline: post.title,
          description: post.subtitle,
          datePublished: post.date,
          dateModified: post.updated ?? post.date,
          keywords: post.tags,
          url: `${SITE_URL}/blog/${slug}`,
          image: `${SITE_URL}/blog/${slug}/opengraph-image`,
          author: PERSON,
        }}
      />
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
        {projects.length > 0 && (
          <section className={styles.section} aria-labelledby="projects-title">
            <h2 id="projects-title">Projects in this post</h2>
            {projects.map(project => (
              <ProjectEntry key={project.slug} project={project} />
            ))}
          </section>
        )}
        <section className={styles.section} aria-labelledby="next-title">
          <h2 id="next-title">Read next</h2>
          <PostList posts={nextPosts(post, allPosts)} />
        </section>
      </main>
    </div>
  )
}
