import type { CommandHandler } from '@/lib/terminal/types'
import { lines } from '@/lib/terminal/utils'

export const whoami: CommandHandler = async () => {
  return lines([
    'Yanpeng Qi',
    'Senior SRE at Instacart. Builds AI tools for incident response, and',
    'measures AI tools before trusting them.',
    'Try: ls projects',
  ])
}
