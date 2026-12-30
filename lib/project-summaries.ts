export interface ProjectSummary {
  alt: string
  text: string
  href?: string
  link?: string
}

// What the site says about each project. Every number must be in the page or report it links to.
export const PROJECT_SUMMARIES: Record<string, ProjectSummary> = {
  'ai-reliability-copilot': {
    alt: 'A diagnosis from the copilot, marked SEV1, with a summary of the evidence',
    text: 'It ranked the right cause first in 24 of 29 runs on simulated faults. One model call with all the evidence did as well, and it was faster and cheaper.',
    href: 'https://github.com/YanpengQi7/ai-reliability-copilot/blob/main/notes/reports/live-fault-eval.md',
    link: 'Read the report',
  },
  'inference-outage-lab': {
    alt: 'With /health as the readiness check 48% of requests failed, with /health_generate 5%',
    text: 'When a model server got stuck on Kubernetes, 48% of requests failed with the usual health check and 5% with a better one.',
    href: 'https://github.com/YanpengQi7/inference-outage-lab#does-kubernetes-notice',
    link: 'See the data',
  },
  'outage-proof': {
    alt: 'Terminal output of outage-proof, reporting that an app crashes when a service goes down',
    text: 'Two of the five open source apps I tested crashed when their database or cache went away. My fix for NodeBB is released.',
    href: '/blog/i-took-the-database-away-from-five-open-source-apps',
    link: 'Read the post',
  },
  bowout: {
    alt: 'Drawing of a shop at closing time, stamped Killed because it had no time limit',
    text: 'A stuck step cannot hold up the others, and the log says which one it was.',
  },
  'flake8-tmo': {
    alt: 'Terminal output of flake8-tmo, finding a connection without a timeout',
    text: 'It found calls in Airflow, Dagster, Prefect and other projects that keep waiting when a server stops answering.',
  },
  admitly: {
    alt: 'A log of the agents drafting a statement, with the model used for each step',
    text: 'It finds programs with keyword and vector search together, and a second model scores finished essays.',
  },
}
