import { ImageResponse } from 'next/og'

export const size = {
  width: 64,
  height: 64,
}

export const contentType = 'image/png'

// Requests sent one after another to a frozen server, all answered when it came back.
const WAITS = [
  { top: 13, left: 10 },
  { top: 24, left: 21 },
  { top: 35, left: 32 },
  { top: 46, left: 43 },
]

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          position: 'relative',
          borderRadius: 12,
          background: '#101a2e',
        }}
      >
        {WAITS.map(({ top, left }) => (
          <div
            key={top}
            style={{ position: 'absolute', top, left, width: 54 - left, height: 6, background: '#f5b95f' }}
          />
        ))}
      </div>
    ),
    {
      ...size,
    },
  )
}
