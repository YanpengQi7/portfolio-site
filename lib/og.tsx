type OgFrameProps = {
  eyebrow: string
  title: string
  subtitle: string
  accents?: string[]
  footerLeft?: string
  footerRight?: string
}

export const ogSize = {
  width: 1200,
  height: 630,
}

export const ogContentType = 'image/png'

export function OgFrame({
  eyebrow,
  title,
  subtitle,
  accents = [],
  footerLeft = 'yanpengqi.com',
  footerRight = 'AI Builder · Senior SRE',
}: OgFrameProps) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        position: 'relative',
        overflow: 'hidden',
        background:
          '#14211d',
        color: '#e6ece6',
        fontFamily: 'sans-serif',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 24,
          right: 24,
          bottom: 24,
          left: 24,
          borderRadius: 28,
          border: '1px solid rgba(255,255,255,0.08)',
          background: 'linear-gradient(180deg, rgba(255,255,255,0.05), rgba(255,255,255,0.02))',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '44px 48px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              fontSize: 22,
              letterSpacing: '0.32em',
              textTransform: 'uppercase',
              color: '#f0b354',
            }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 9999,
                background: '#f0b354',
                display: 'flex',
              }}
            />
            {eyebrow}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
              maxWidth: 920,
            }}
          >
            <div
              style={{
                fontSize: title.length > 50 ? 62 : 72,
                lineHeight: 1.06,
                fontWeight: 700,
                letterSpacing: '-0.045em',
                display: 'flex',
                textWrap: 'balance',
              }}
            >
              {title}
            </div>
            <div
              style={{
                fontSize: 30,
                lineHeight: 1.45,
                color: 'rgba(240,244,252,0.72)',
                display: 'flex',
                maxWidth: 960,
                textWrap: 'balance',
              }}
            >
              {subtitle}
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 20,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, maxWidth: 760 }}>
            {accents.map(accent => (
              <div
                key={accent}
                style={{
                  display: 'flex',
                  borderRadius: 9999,
                  border: '1px solid rgba(240,179,84,0.22)',
                  background: 'rgba(240,179,84,0.08)',
                  padding: '12px 18px',
                  fontSize: 21,
                  color: '#e6ece6',
                }}
              >
                {accent}
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: 8,
              fontSize: 22,
              color: 'rgba(240,244,252,0.58)',
            }}
          >
            <div style={{ display: 'flex', fontWeight: 600, color: '#e6ece6' }}>{footerLeft}</div>
            <div style={{ display: 'flex' }}>{footerRight}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
