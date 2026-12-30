import Link from 'next/link'
import { notFound } from 'next/navigation'
import JsonLd from '@/components/json-ld'
import PostList from '@/components/site/post-list'
import SiteLinks from '@/components/site/site-links'
import styles from '@/components/site/site.module.css'
import { getAllBlogPosts, getAllProjects, getProject, withoutTitle } from '@/lib/content'
import { postsAboutProject } from '@/lib/related'
import { PERSON, SITE_URL, pageMetadata } from '@/lib/site'

export async function generateStaticParams() {
  const projects = await getAllProjects()
  return projects.map(p => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const project = await getProject(slug)
  if (!project) {
    return {}
  }

  return pageMetadata({
    path: `/projects/${slug}`,
    title: `${project.title} — Yanpeng Qi`,
    shareTitle: project.title,
    description: project.subtitle,
  })
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const project = await getProject(slug)
  if (!project) notFound()

  const posts = postsAboutProject(project, await getAllBlogPosts())

  return (
    <div className={styles.page}>
      {project.repoUrl && (
        <JsonLd
          data={{
            '@type': 'SoftwareSourceCode',
            name: project.title,
            description: project.subtitle,
            codeRepository: project.repoUrl,
            keywords: project.tech,
            url: `${SITE_URL}/projects/${slug}`,
            author: PERSON,
          }}
        />
      )}
      <header className={styles.side}>
        <div>
          <Link href="/projects" className={styles.home}>
            All projects
          </Link>
          <h1 className={styles.title} style={{ viewTransitionName: `project-title-${slug}` }}>
            {project.title}
          </h1>
          <p className={styles.intro}>{project.subtitle}</p>
          <p className={styles.actions}>
            {project.demoUrl && <a href={project.demoUrl}>Demo</a>}
            {project.repoUrl && <a href={project.repoUrl}>Code</a>}
          </p>
          <p className={`${styles.intro} ${styles.muted}`}>
            {project.year}. {project.tech.join(', ')}.
          </p>
        </div>
        <SiteLinks />
      </header>
      <main className={styles.main}>
        <div
          className={`prose-custom ${styles.article}`}
          dangerouslySetInnerHTML={{ __html: withoutTitle(project.contentHtml) }}
        />
        {posts.length > 0 && (
          <section className={styles.section} aria-labelledby="posts-title">
            <h2 id="posts-title">Posts about it</h2>
            <PostList posts={posts} />
          </section>
        )}
      </main>
    </div>
  )
}
