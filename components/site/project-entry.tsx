import Image from 'next/image'
import Link from 'next/link'
import type { Project } from '@/lib/content'
import { PROJECT_SUMMARIES } from '@/lib/project-summaries'
import styles from './site.module.css'

export default function ProjectEntry({
  project,
  headingLevel = 3,
}: {
  project: Project
  headingLevel?: 2 | 3
}) {
  const { slug, title, subtitle, demoUrl, repoUrl } = project
  const summary = PROJECT_SUMMARIES[slug]
  const Heading = headingLevel === 2 ? 'h2' : 'h3'

  return (
    <article className={styles.project}>
      {summary && (
        <Image
          src={`/project-images/${slug}.webp`}
          alt={summary.alt}
          width={640}
          height={400}
          sizes="(max-width: 520px) 100vw, 220px"
        />
      )}
      <div>
        <Heading>
          <Link href={`/projects/${slug}`}>{title}</Link>
        </Heading>
        <p>{subtitle}.</p>
        {summary && <p>{summary.text}</p>}
        <p className={styles.actions}>
          {summary?.href &&
            (summary.href.startsWith('/') ? (
              <Link href={summary.href}>{summary.link}</Link>
            ) : (
              <a href={summary.href}>{summary.link}</a>
            ))}
          {demoUrl && <a href={demoUrl}>Demo</a>}
          {repoUrl && <a href={repoUrl}>Code</a>}
        </p>
      </div>
    </article>
  )
}
