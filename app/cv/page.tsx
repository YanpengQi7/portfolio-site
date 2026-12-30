import SectionNav from '@/components/site/section-nav'
import SiteLinks from '@/components/site/site-links'
import styles from '@/components/site/site.module.css'
import Link from 'next/link'

const SECTIONS = [
  { id: 'summary', label: 'Summary' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'education', label: 'Education' },
  { id: 'skills', label: 'Skills' },
]

const EXPERIENCE = [
  {
    role: 'Senior Site Reliability Engineer',
    company: 'Instacart',
    location: 'Greater Seattle Area',
    period: 'Jun 2026 to now',
    teams: [
      {
        name: 'Reliability Engineering',
        summary: 'Working on production reliability.',
        bullets: [
          'Building an incident mode: one place to manage an incident, with controls such as locking code changes and kill switches.',
          'Building self-service kill switches, so teams can turn a feature off themselves. Turning a switch off sends a notification.',
          'Adding a comment to each SQL query, so it is easy to trace where a query came from.',
        ],
      },
    ],
  },
  {
    role: 'Software Development Engineer',
    company: 'Large-Scale Consumer Platform',
    location: 'Greater Seattle Area',
    period: '2021 to 2026',
    teams: [
      {
        name: 'Consumer Experience Platform',
        summary: 'Led engineering on a 1M+ user product serving roughly 1,000 TPS during peak.',
        bullets: [
          'Built a Python forecasting pipeline that extracted endpoints, pulled traffic history from internal observability systems, and modeled TPS growth, cutting a four-month capacity planning process down to two months.',
          'Drove a platform migration with percentage rollouts and URL-based state handoff, eliminating full page reloads and improving average page load latency by 40%.',
          'Re-architected the experience from a legacy server-rendered UI stack to React + Spring Boot and introduced a config-driven rule engine so new device flows could launch through JSON configuration instead of core code changes.',
          'Built an internal AI knowledge assistant using RAG and a custom MCP server, helping unblock onboarding and mentoring two interns through faster ramp-up.',
        ],
      },
      {
        name: 'Identity and Platform Services',
        summary: 'Worked on identity-aware backend systems and AI-assisted developer workflows.',
        bullets: [
          'Built an identity-aware microservice on AWS Fargate for automated membership validation with secure cross-account isolation.',
          'Led a cross-region migration for a Redis-backed device-awareness workload in EU infrastructure, writing the migration plan, provisioning the destination Lambda + Redis stack ahead of time, and coordinating phased traffic movement.',
          'Used VPC peering, async dual-writes, and a one-day TTL overlap window to keep Redis state aligned across both regions, avoid meaningful latency regressions, and eliminate cold-start or cache-consistency issues during cutover.',
          'Integrated an AI code review assistant into CI/CD with AWS Lambda and a managed cloud LLM platform, reducing manual review cycles by 25% through tiered prompt design.',
          'Deployed an async job orchestration system for large-scale metadata sync with proactive CloudWatch alerting for authentication anomalies.',
        ],
      },
    ],
  },
]

const PROJECTS = [
  {
    title: 'AI Reliability Copilot',
    period: '2026',
    url: 'https://ai-reliability-copilot.vercel.app/',
    bullets: [
      'Built an incident copilot: paste an alert, and a read-only agent collects metrics, logs, deploys and runbooks and returns a diagnosis whose factual claims link to their evidence.',
      'Tested it on recorded failures of a real vLLM server. With a check that the engine must answer, and after fixing a bug the test exposed, it ranked the right cause first in all 12 stuck-engine runs.',
      'Compared the agent with a single model call on ten simulated faults and published the result: 24 of 29 runs against 24 of 30, so the agent did not win.',
    ],
  },
  {
    title: 'inference-outage-lab',
    period: '2026',
    url: 'https://github.com/YanpengQi7/inference-outage-lab',
    bullets: [
      'Built a lab that runs two real vLLM servers behind a gateway, breaks one under load, and records what each client got.',
      'Showed that a frozen server is worse than a dead one: with one of two servers frozen, some requests waited 15 seconds for the first token.',
      'Tested Kubernetes probes: /health does not notice a stuck engine, and /health_generate with short limits takes it out of service after 7 seconds.',
    ],
  },
  {
    title: 'outage-proof',
    period: '2026',
    url: 'https://github.com/YanpengQi7/outage-proof',
    bullets: [
      'Built a command line tool that starts a copy of a Node.js app, breaks each service it connects to, and shows what goes down with it.',
      'Found crashes in NodeBB and Directus with it. My NodeBB fix was released in version 4.17.2.',
    ],
  },
  {
    title: 'bowout',
    period: '2026',
    url: 'https://github.com/YanpengQi7/bowout',
    bullets: [
      'Built an npm package that shuts down a Node.js service step by step, on time, and says which step got stuck.',
      'Tested it against real Postgres and Redis while they are frozen.',
    ],
  },
  {
    title: 'flake8-tmo',
    period: '2026',
    url: 'https://github.com/YanpengQi7/flake8-tmo',
    bullets: [
      'Built a Python checker that finds database, Redis and network clients created without a timeout. It runs as a command, a flake8 plugin, a pre-commit hook or a GitHub Action.',
      'It reported six calls in Apache Airflow. All six were still blocked after 10 minutes against a server that stops responding. A pull request for the FTP part is in review.',
    ],
  },
  {
    title: 'Admitly',
    period: '2025',
    url: 'https://admitly-smoky.vercel.app/',
    bullets: [
      'Orchestrated 16 task-tagged AI operations across four agent pipelines, including a deep research agent with a budget of up to 12 steps and a five-stage essay coaching system.',
      'Built hybrid retrieval that merges keyword matches and pgvector search with reciprocal rank fusion.',
      'Implemented model routing across Opus, Sonnet, and Haiku, with the cost of every call logged.',
    ],
  },
]

const EDUCATION = [
  {
    school: 'University of Pennsylvania',
    degree: 'M.S. in Computer and Information Technology',
    location: 'Philadelphia, PA',
    period: 'Aug 2018 to Dec 2020',
  },
  {
    school: 'Sun Yat-Sen University',
    degree: 'B.S. in Material Physics',
    location: 'Guangzhou, China',
    period: 'Aug 2013 to May 2017',
  },
]

const SKILL_GROUPS = [
  {
    title: 'AI systems',
    items: [
      'RAG pipelines',
      'Multi-agent orchestration',
      'Claude API',
      'Managed LLM platforms',
      'Prompt engineering',
      'LLM evals',
      'MCP servers',
      'AWS Bedrock',
      'Embedding retrieval',
    ],
  },
  {
    title: 'Application engineering',
    items: [
      'React',
      'Next.js App Router',
      'React Native',
      'TypeScript',
      'Python',
      'Java',
      'Spring Boot',
      'Node.js',
      'FastAPI',
    ],
  },
  {
    title: 'Data and infrastructure',
    items: [
      'PostgreSQL',
      'pgvector',
      'MongoDB',
      'DynamoDB',
      'Redis',
      'Docker',
      'Kubernetes',
      'AWS Lambda',
      'ECS/Fargate',
      'CloudWatch',
      'GitHub Actions',
    ],
  },
]

export const metadata = {
  title: 'Yanpeng Qi — CV',
  description: 'Experience, projects, education, and technical strengths for Yanpeng Qi.',
}

export default function CvPage() {
  return (
    <div className={styles.page}>
      <header className={styles.side}>
        <div>
          <Link href="/" className={styles.home}>
            Home
          </Link>
          <h1 className={styles.title}>Yanpeng Qi</h1>
          <p className={styles.role}>Senior SRE at Instacart</p>
          <p className={styles.intro}>
            Greater Seattle Area
            <br />
            <a href="mailto:qyanpeng1995@gmail.com">qyanpeng1995@gmail.com</a>
          </p>
          <SectionNav sections={SECTIONS} />
        </div>
        <SiteLinks current="/cv" />
      </header>

      <main className={styles.main}>
        <section id="summary" className={styles.section} aria-labelledby="summary-title">
          <h2 id="summary-title" className={styles.aside}>
            Summary
          </h2>
          <div className={styles.prose}>
            <p>
              I work on production reliability at Instacart. Before that I spent five years building backend
              and full-stack systems for a consumer product with over a million users.
            </p>
            <p>
              In my own time I test how software behaves when the services it depends on fail. Eight of my
              pull requests to open source projects have been merged, in seven projects including NodeBB and
              AIBrix.
            </p>
          </div>
        </section>

        <section id="experience" className={styles.section} aria-labelledby="experience-title">
          <h2 id="experience-title">Experience</h2>
          {EXPERIENCE.map(job => (
            <article key={job.company} className={styles.job}>
              <p className={styles.period}>{job.period}</p>
              <div>
                <h3>
                  {job.role}, {job.company}
                </h3>
                {job.teams.map(team => (
                  <div key={team.name}>
                    <h4>{team.name}</h4>
                    <p className={styles.wide}>{team.summary}</p>
                    {team.bullets.length > 0 && (
                      <ul className={styles.points}>
                        {team.bullets.map(bullet => (
                          <li key={bullet}>{bullet}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </article>
          ))}
        </section>

        <section id="projects" className={styles.section} aria-labelledby="projects-title">
          <h2 id="projects-title">Projects</h2>
          {PROJECTS.map(project => (
            <article key={project.title} className={styles.job}>
              <p className={styles.period}>{project.period}</p>
              <div>
                <h3>{project.url ? <a href={project.url}>{project.title}</a> : project.title}</h3>
                <ul className={styles.points}>
                  {project.bullets.map(bullet => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </section>

        <section id="education" className={styles.section} aria-labelledby="education-title">
          <h2 id="education-title">Education</h2>
          {EDUCATION.map(item => (
            <article key={item.school} className={styles.job}>
              <p className={styles.period}>{item.period}</p>
              <div>
                <h3>{item.school}</h3>
                <p>{item.degree}</p>
              </div>
            </article>
          ))}
        </section>

        <section id="skills" className={styles.section} aria-labelledby="skills-title">
          <h2 id="skills-title">Skills</h2>
          {SKILL_GROUPS.map(group => (
            <div key={group.title} className={styles.skills}>
              <h3>{group.title}</h3>
              <p>{group.items.join(', ')}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  )
}
