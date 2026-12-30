import Image from 'next/image'
import Link from 'next/link'
import SectionNav from '@/components/home/section-nav'
import { getAllBlogPosts, getAllProjects } from '@/lib/content'
import styles from './home.module.css'

// The projects on the home page. Every number must be in the page or report it links to.
const SHOWN: Record<string, { alt: string; text: string; href?: string; link?: string }> = {
  'ai-reliability-copilot': {
    alt: 'A diagnosis from the copilot, marked SEV1, with a summary of the evidence',
    text: 'It ranked the right cause first in 24 of 29 runs on simulated faults. One model call with all the evidence did as well, and it was faster and cheaper.',
    href: 'https://github.com/YanpengQi7/ai-reliability-copilot/blob/main/notes/reports/live-fault-eval.md',
    link: 'Read the report',
  },
  'inference-outage-lab': {
    alt: 'With /health as the readiness check 48% of requests failed, with /health_generate 5%',
    text: 'When a model server got stuck on Kubernetes, 48% of requests failed with the usual health check and 5% with a better one.',
    href: 'https://github.com/YanpengQi7/inference-outage-lab#does-kubernetes-notice',
    link: 'See the data',
  },
  'outage-proof': {
    alt: 'Terminal output of outage-proof, reporting that an app crashes when a service goes down',
    text: 'Two of the five open source apps I tested crashed when their database or cache went away. My fix for NodeBB is released.',
    href: '/blog/i-took-the-database-away-from-five-open-source-apps',
    link: 'Read the post',
  },
  bowout: {
    alt: 'Drawing of a shop at closing time, stamped Killed because it had no time limit',
    text: 'A stuck step cannot hold up the others, and the log says which one it was.',
  },
  'flake8-tmo': {
    alt: 'Terminal output of flake8-tmo, finding a connection without a timeout',
    text: 'It found six calls in Apache Airflow that were still blocked after 10 minutes.',
  },
}

const MERGED = [
  {
    project: 'NodeBB',
    text: 'It restarts after a crash again, and it survives a PostgreSQL restart. Released in 4.17.2.',
    href: 'https://github.com/NodeBB/NodeBB/pull/15278',
  },
  {
    project: 'pg-boss',
    text: 'Stopping the job queue no longer waits forever when PostgreSQL goes silent.',
    href: 'https://github.com/timgit/pg-boss/pull/1084',
  },
  {
    project: 'AIBrix',
    text: 'The deployment guide now shows a probe that notices a stuck vLLM engine.',
    href: 'https://github.com/vllm-project/aibrix/pull/3990',
  },
  {
    project: 'RealtimeSTT',
    text: 'Cancelling a transcription can no longer freeze the whole server.',
    href: 'https://github.com/KoljaB/RealtimeSTT/pull/361',
  },
  {
    project: 'devbox',
    text: 'Several installs at the same time no longer delete each other\u2019s work.',
    href: 'https://github.com/jetify-com/devbox/pull/3214',
  },
]

const JOBS = [
  {
    period: '2026 to now',
    role: 'Senior Site Reliability Engineer, Instacart',
    points: ['Working on production reliability.'],
  },
  {
    period: '2021 to 2026',
    role: 'Software Development Engineer, large-scale consumer platform',
    points: [
      'Led engineering on a product with over a million users and about 1,000 requests per second at peak.',
      'Cut capacity planning from four months to two with a Python pipeline that forecasts traffic.',
      'Moved a Redis-backed service to another EU region with dual writes and phased traffic.',
    ],
  },
  {
    period: '2018 to 2020',
    role: 'M.S. in Computer and Information Technology, University of Pennsylvania',
    points: ['After a B.S. in Material Physics at Sun Yat-Sen University.'],
  },
]

const formatDate = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })

export default async function HomePage() {
  const [projects, posts] = await Promise.all([getAllProjects(), getAllBlogPosts()])
  const shown = projects.filter(p => p.slug in SHOWN)
  const recentPosts = posts.filter(p => p.featured).slice(0, 5)

  return (
    <div className={styles.page}>
      <header className={styles.side}>
        <div>
          <h1 className={styles.name}>Yanpeng Qi</h1>
          <p className={styles.role}>Senior SRE at Instacart</p>
          <p className={styles.tagline}>
            I break servers and databases on purpose to see what users get.
          </p>
          <SectionNav />
        </div>
        <div className={styles.links}>
          <p>
            <Link href="/chat">Ask my AI</Link>
            <Link href="/cv">CV</Link>
            <Link href="/game">Game</Link>
          </p>
          <p>
            <a href="https://github.com/YanpengQi7">GitHub</a>
            <a href="https://www.linkedin.com/in/yanpeng-qi/">LinkedIn</a>
            <a href="mailto:qyanpeng1995@gmail.com">Email</a>
          </p>
        </div>
      </header>

      <main className={styles.main}>
        <section id="about" className={styles.section} aria-labelledby="about-title">
          <h2 id="about-title">About</h2>
          <div className={styles.prose}>
            <p>
              A server that dies is easy to notice. One that freezes can keep its connections open,
              still pass its health check, and leave people waiting. I build tools that cause these failures,
              measure them and help fix them.
            </p>
            <p>
              I test open source projects this way, report what breaks and send fixes. Eight of my pull
              requests have been merged, in seven projects.
            </p>
            <p>
              I also build AI tools for incident response. I live in Greater Seattle and I am open to
              opportunities.
            </p>
          </div>
        </section>

        <section id="experience" className={styles.section} aria-labelledby="experience-title">
          <h2 id="experience-title">Experience</h2>
          {JOBS.map(job => (
            <article key={job.period} className={styles.job}>
              <p className={styles.period}>{job.period}</p>
              <div>
                <h3>{job.role}</h3>
                {job.points.map(point => (
                  <p key={point}>{point}</p>
                ))}
              </div>
            </article>
          ))}
          <p className={styles.more}>
            <Link href="/cv">Full CV</Link>
          </p>
        </section>

        <section id="open-source" className={styles.section} aria-labelledby="open-source-title">
          <h2 id="open-source-title">Open source</h2>
          <ul className={styles.list}>
            {MERGED.map(({ project, text, href }) => (
              <li key={href}>
                <a href={href}>
                  <span className={styles.itemTitle}>{project}</span>
                  <span className={styles.itemText}>{text}</span>
                  <span className={styles.itemNote}>Merged</span>
                </a>
              </li>
            ))}
          </ul>
          <p className={styles.reported}>
            I also reported that{' '}
            <a href="https://github.com/BerriAI/litellm/issues/60657">LiteLLM</a> loses spending records
            when its database is down, that{' '}
            <a href="https://github.com/directus/directus/issues/28634">Directus</a> crashes when Redis goes
            away, and that <a href="https://github.com/taskforcesh/bullmq/issues/5399">BullMQ</a> and{' '}
            <a href="https://github.com/n8n-io/n8n/issues/48549">n8n</a> hang on shutdown when a dependency
            stops answering.
          </p>
          <p className={styles.more}>
            <a href="https://github.com/search?q=author%3AYanpengQi7+-user%3AYanpengQi7+is%3Amerged&type=pullrequests">
              All merged pull requests
            </a>
            <a href="https://github.com/search?q=author%3AYanpengQi7+-user%3AYanpengQi7&type=issues">All reports</a>
          </p>
        </section>

        <section id="projects" className={styles.section} aria-labelledby="projects-title">
          <h2 id="projects-title">Projects</h2>
          {shown.map(p => {
            const { alt, text, href, link } = SHOWN[p.slug]
            return (
              <article key={p.slug} className={styles.project}>
                <Image src={`/projects/${p.slug}.webp`} alt={alt} width={640} height={400} sizes="(max-width: 520px) 100vw, 220px" />
                <div>
                  <h3>
                    <Link href={`/projects/${p.slug}`}>{p.title}</Link>
                  </h3>
                  <p>{p.subtitle}.</p>
                  <p>{text}</p>
                  <p className={styles.actions}>
                    {href && (href.startsWith('/') ? <Link href={href}>{link}</Link> : <a href={href}>{link}</a>)}
                    {p.demoUrl && <a href={p.demoUrl}>Demo</a>}
                    {p.repoUrl && <a href={p.repoUrl}>Code</a>}
                  </p>
                </div>
              </article>
            )
          })}
          <p className={styles.more}>
            <Link href="/projects">All projects</Link>
            <Link href="/repositories">All repositories</Link>
          </p>
        </section>

        <section id="writing" className={styles.section} aria-labelledby="writing-title">
          <h2 id="writing-title">Writing</h2>
          <ul className={styles.list}>
            {recentPosts.map(post => (
              <li key={post.slug}>
                <Link href={`/blog/${post.slug}`}>
                  <span className={styles.itemTitle}>{post.title}</span>
                  <span className={styles.itemText}>{post.subtitle}</span>
                  <time dateTime={post.date}>{formatDate(post.date)}</time>
                </Link>
              </li>
            ))}
          </ul>
          <p className={styles.more}>
            <Link href="/blog">All {posts.length} posts</Link>
          </p>
        </section>
      </main>
    </div>
  )
}
