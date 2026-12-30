import Link from 'next/link'
import { notFound } from 'next/navigation'
import SiteLinks from '@/components/site/site-links'
import styles from '@/components/site/site.module.css'
import { getProject, getAllProjects } from '@/lib/content'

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

  return {
    title: `${project.title} — Yanpeng Qi`,
    description: project.subtitle,
    openGraph: {
      title: project.title,
      description: project.subtitle,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: project.title,
      description: project.subtitle,
    },
  }
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const project = await getProject(slug)
  if (!project) notFound()

  // The file starts with its own title, which the page already shows.
  const content = project.contentHtml.replace(/^\s*<h1[^>]*>.*?<\/h1>/, '')

  return (
    <div className={styles.page}>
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
          dangerouslySetInnerHTML={{ __html: content }}
        />
      </main>
    </div>
  )
}
