import Link from 'next/link'
import { PUBLIC_REPOS } from '@/lib/repositories'

// Each stat links to the page that backs it up.
export default function StatsBar({ postCount }: { postCount: number }) {
  const stats = [
    { num: '5', suffix: '+', label: 'Years building software', href: '/cv' },
    { num: '1M', suffix: '+', label: 'Users on a product I worked on', href: '/cv' },
    { num: String(PUBLIC_REPOS.length), suffix: '', label: 'Public repos to read', href: '/repositories' },
    { num: String(postCount), suffix: '', label: 'Posts', href: '/blog' },
  ]

  return (
    <section
      style={{
        padding: '0 22px',
        fontFamily: 'var(--font-apple-sans)',
      }}
    >
      <div
        style={{
          maxWidth: 1080,
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          borderTop: '0.5px solid var(--rule)',
          borderBottom: '0.5px solid var(--rule)',
        }}
        className="apple-stats-grid"
      >
        {stats.map((s, i) => (
          <Link
            key={s.label}
            href={s.href}
            style={{
              padding: '48px 24px',
              textAlign: 'center',
              textDecoration: 'none',
              borderRight:
                i < stats.length - 1 ? '0.5px solid var(--rule)' : 'none',
            }}
            className="apple-stat-cell"
          >
            <div
              style={{
                fontSize: 'clamp(40px, 5vw, 56px)',
                fontWeight: 600,
                letterSpacing: '-0.04em',
                lineHeight: 1,
                color: 'var(--ink)',
              }}
            >
              {s.num}
              {s.suffix && (
                <span style={{ color: 'var(--apple-accent)' }}>{s.suffix}</span>
              )}
            </div>
            <div
              style={{
                marginTop: 14,
                fontFamily: 'var(--font-apple-mono)',
                fontSize: 12,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                color: 'var(--ink-3)',
              }}
            >
              {s.label}
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
