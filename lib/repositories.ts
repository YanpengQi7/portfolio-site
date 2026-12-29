export interface PublicRepo {
  name: string
  description: string
  language: string
  url: string
  accent: string
  notes: string[]
}

// Every repo here must be public, and every note must be true of its README.
export const PUBLIC_REPOS: PublicRepo[] = [
  {
    name: 'ai-reliability-copilot',
    description:
      'Paste a production alert and get a diagnosis with sources. A read-only agent collects metrics, logs, deploys and runbooks, and the diagnosis is withheld if its citations fail the checks.',
    language: 'TypeScript',
    url: 'https://github.com/YanpengQi7/ai-reliability-copilot',
    accent: 'text-blue-300 border-blue-400/20 bg-blue-400/8',
    notes: ['Web, CLI and MCP', 'Prometheus and Loki', 'Public test reports'],
  },
  {
    name: 'inference-outage-lab',
    description:
      'Runs two real vLLM servers behind a gateway, breaks one of them under load, and records what each client got.',
    language: 'Python',
    url: 'https://github.com/YanpengQi7/inference-outage-lab',
    accent: 'text-amber-300 border-amber-400/20 bg-amber-400/8',
    notes: ['vLLM and LiteLLM', 'Kubernetes probe tests', 'Raw results included'],
  },
  {
    name: 'outage-proof',
    description:
      'Starts a copy of your Node.js app, breaks each service it connects to, and shows what goes down with it. It found crashes in NodeBB and Directus.',
    language: 'JavaScript',
    url: 'https://github.com/YanpengQi7/outage-proof',
    accent: 'text-rose-300 border-rose-400/20 bg-rose-400/8',
    notes: ['npx outage-proof', 'No dependencies', 'No code changes'],
  },
  {
    name: 'bowout',
    description:
      'Shuts down a Node.js service step by step, on time, and says which step got stuck. Tested against real Postgres and Redis while they are frozen.',
    language: 'JavaScript',
    url: 'https://github.com/YanpengQi7/bowout',
    accent: 'text-violet-300 border-violet-400/20 bg-violet-400/8',
    notes: ['npm install bowout', 'No dependencies', 'Types included'],
  },
  {
    name: 'flake8-tmo',
    description:
      'Finds Python database, Redis and network clients that were created without a timeout and can wait forever.',
    language: 'Python',
    url: 'https://github.com/YanpengQi7/flake8-tmo',
    accent: 'text-cyan-300 border-cyan-400/20 bg-cyan-400/8',
    notes: ['uvx flake8-tmo .', 'flake8 and pre-commit', 'Measured defaults'],
  },
  {
    name: 'mcp-recall',
    description:
      'Local memory for Claude Code over MCP. It keeps notes in a SQLite database on your machine and finds them again by meaning and by keyword.',
    language: 'TypeScript',
    url: 'https://github.com/YanpengQi7/mcp-recall',
    accent: 'text-green-300 border-green-400/20 bg-green-400/8',
    notes: ['SQLite + sqlite-vec', 'Local embeddings', 'No API keys'],
  },
]
