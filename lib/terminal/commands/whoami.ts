import type { CommandHandler } from '@/lib/terminal/types'
import { lines } from '@/lib/terminal/utils'

export const whoami: CommandHandler = async () => {
  return lines([
    'Yanpeng Qi',
    'Senior SRE at Instacart. Builds AI tools for incident response, and',
    'breaks servers and databases on purpose to see what users get.',
    'Try: ls projects',
  ])
}
