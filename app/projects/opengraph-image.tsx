import { ImageResponse } from 'next/og'
import { OgFrame, ogContentType, ogSize } from '@/lib/og'

export const alt = 'Yanpeng Qi Projects'
export const size = ogSize
export const contentType = ogContentType

export default function ProjectsOpenGraphImage() {
  return new ImageResponse(
    (
      <OgFrame
        eyebrow="Projects"
        title="Reliability tools and AI products."
        subtitle="AI tools for incident response, tested with evals, and experiments on how AI systems fail."
        accents={['ai-reliability-copilot', 'inference-outage-lab', 'outage-proof']}
        footerRight="yanpengqi.com/projects"
      />
    ),
    {
      ...size,
    },
  )
}
