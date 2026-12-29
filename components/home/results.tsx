import Link from 'next/link'

// Every number here must be in the page or report it links to.
const RESULTS = [
  {
    project: 'AI Reliability Copilot',
    value: '24 of 29',
    label: 'runs ranked the right cause first, on ten simulated faults',
    note: 'One model call with all the evidence did as well, 24 of 30, and it was faster and cheaper.',
    href: 'https://github.com/YanpengQi7/ai-reliability-copilot/blob/main/notes/reports/live-fault-eval.md',
    link: 'Read the report',
  },
  {
    project: 'inference-outage-lab',
    value: '15.2 s',
    label: 'longest wait for the first token when one of two model servers froze',
    note: 'No request failed, but almost half of them waited over a second.',
    href: 'https://github.com/YanpengQi7/inference-outage-lab#with-spare-capacity',
    link: 'See the tables',
  },
  {
    project: 'outage-proof',
    value: '2 of 5',
    label: 'open source apps crashed when their database or cache went away',
    note: 'My fix for NodeBB was released in 4.17.2. The Directus issue is still open.',
    href: '/blog/i-took-the-database-away-from-five-open-source-apps',
    link: 'Read the post',
  },
]

const cardStyle: React.CSSProperties = {
  background: 'var(--bg-card)',
  borderRadius: 18,
  border: '0.5px solid var(--rule)',
  boxShadow: 'var(--shadow-card)',
  padding: 28,
  display: 'flex',
  flexDirection: 'column',
}

const linkStyle: React.CSSProperties = {
  marginTop: 'auto',
  paddingTop: 20,
  color: 'var(--apple-accent)',
  fontSize: 14,
  textDecoration: 'none',
}

export default function Results() {
  return (
    <section
      style={{
        padding: '96px 22px',
        fontFamily: 'var(--font-apple-sans)',
      }}
    >
      <div style={{ maxWidth: 1080, margin: '0 auto' }}>
        <div
          style={{
            fontFamily: 'var(--font-apple-mono)',
            fontSize: 12,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: 'var(--ink-3)',
            marginBottom: 18,
            textAlign: 'center',
            fontWeight: 500,
          }}
        >
          Results
        </div>
        <h2
          style={{
            fontSize: 'clamp(36px, 4.5vw, 56px)',
            lineHeight: 1.1,
            letterSpacing: '-0.025em',
            fontWeight: 600,
            margin: '0 0 16px',
            textAlign: 'center',
            color: 'var(--ink)',
          }}
        >
          Numbers you can check.
        </h2>
        <p
          style={{
            fontSize: 19,
            color: 'var(--ink-2)',
            textAlign: 'center',
            maxWidth: 640,
            margin: '0 auto 56px',
            letterSpacing: '-0.01em',
          }}
        >
          Each one links to the report, the data or the post it comes from.
        </p>

        <div
          className="apple-results"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 18,
          }}
        >
          {RESULTS.map(r => (
            <div key={r.project} style={cardStyle} className="apple-spotlight">
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--ink-3)',
                  fontFamily: 'var(--font-apple-mono)',
                  marginBottom: 14,
                }}
              >
                {r.project}
              </div>
              <div
                style={{
                  fontSize: 36,
                  fontWeight: 600,
                  letterSpacing: '-0.03em',
                  lineHeight: 1.1,
                  color: 'var(--ink)',
                }}
              >
                {r.value}
              </div>
              <div style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--ink)', margin: '8px 0 12px' }}>
                {r.label}
              </div>
              <div style={{ fontSize: 14, lineHeight: 1.5, color: 'var(--ink-2)' }}>{r.note}</div>
              {r.href.startsWith('/') ? (
                <Link href={r.href} style={linkStyle}>
                  {r.link} →
                </Link>
              ) : (
                <a href={r.href} target="_blank" rel="noopener noreferrer" style={linkStyle}>
                  {r.link} →
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
