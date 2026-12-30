import Link from 'next/link'
import ProjectEntry from '@/components/site/project-entry'
import SiteLinks from '@/components/site/site-links'
import styles from '@/components/site/site.module.css'
import { getAllProjects } from '@/lib/content'

export const metadata = {
  title: 'Yanpeng Qi — Projects',
  description: 'Open source reliability tools and AI products by Yanpeng Qi.',
  openGraph: {
    title: 'Yanpeng Qi — Projects',
    description: 'Open source reliability tools and AI products by Yanpeng Qi.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Yanpeng Qi — Projects',
    description: 'Open source reliability tools and AI products by Yanpeng Qi.',
  },
}

export default async function ProjectsPage() {
  const projects = await getAllProjects()

  return (
    <div className={styles.page}>
      <header className={styles.side}>
        <div>
          <Link href="/" className={styles.home}>
            Yanpeng Qi
          </Link>
          <h1 className={styles.title}>Projects</h1>
          <p className={styles.intro}>
            Tools that show what happens when a service fails, and AI products. The first five are open source.
          </p>
        </div>
        <SiteLinks current="/projects" />
      </header>
      <main className={styles.main}>
        {projects.map(project => (
          <ProjectEntry key={project.slug} project={project} headingLevel={2} />
        ))}
      </main>
    </div>
  )
}
