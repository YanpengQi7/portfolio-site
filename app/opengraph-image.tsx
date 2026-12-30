import { ImageResponse } from 'next/og'
import { OgFrame, ogContentType, ogSize } from '@/lib/og'

export const alt = 'Yanpeng Qi — Senior SRE & AI Builder'
export const size = ogSize
export const contentType = ogContentType

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <OgFrame
        eyebrow="Portfolio"
        title="Yanpeng Qi"
        subtitle="Senior SRE at Instacart. AI tools for incident response, tested with evals, and experiments on how AI systems fail."
        accents={['Incident response', 'LLM evals', 'Fault injection', 'vLLM', 'Node.js']}
      />
    ),
    {
      ...size,
    },
  )
}
