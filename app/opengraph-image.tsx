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
        subtitle="Senior SRE at Instacart building production AI systems, RAG pipelines, multi-agent workflows, and practical product experiences."
        accents={['RAG', 'Multi-Agent', 'AWS', 'Next.js', 'Admitly']}
      />
    ),
    {
      ...size,
    },
  )
}
