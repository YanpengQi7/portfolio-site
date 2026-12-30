---
title: AI Reliability Copilot
subtitle: Paste a production alert, get a diagnosis with its evidence
slug: ai-reliability-copilot
tech: [TypeScript, Next.js, AI SDK, Prometheus, Loki, MCP]
status: In Development
year: 2026
order: 1
featured: true
demoUrl: https://ai-reliability-copilot.vercel.app/
repoUrl: https://github.com/YanpengQi7/ai-reliability-copilot
---

# AI Reliability Copilot

## What it is
Paste a production alert and get a diagnosis in which every factual claim links to its evidence. A read-only agent collects metrics, logs, deploys and runbooks. It returns likely causes, a severity, mitigation steps with rollback, and a postmortem draft. If the citations fail automatic checks, the diagnosis is corrected or withheld.

You can [open a recorded investigation](https://ai-reliability-copilot.vercel.app/investigate?recording=db-connection-pool-exhausted) without an account or an API key. It is a real run on a sample incident.

## Does it find the cause?

### On recorded failures of a real vLLM server
I tested it on 2026-12-22 with Claude Opus 5.6, on 11 cases with 3 runs each. The metrics it could read mattered most. This is how often the right cause came first when the engine was stuck but the API still answered:

| Stuck engine | API metrics only | With a check the engine must answer |
| --- | ---: | ---: |
| Nothing shown as running | 0 of 3 | 3 of 3 |
| Requests shown as running | 3 of 3 | 3 of 3 |
| No traffic | 0 of 3 | 3 of 3 |
| Stuck for only 35 seconds | 0 of 3 | 3 of 3 |

The last row was 1 of 3 until this test exposed a bug in my code: the agent dropped metrics when a service had no history.

**A fixed rule does as well here.** Four lines, written after the cases were known, also get 11 of 11 with the same signals. These cases show which signal to connect, not that a model is needed. The report has the [method, all cases and limits](https://github.com/YanpengQi7/ai-reliability-copilot/blob/main/notes/reports/vllm-fault-eval.md).

### On simulated faults
On 2026-12-19 I stored ten simulated faults in real Prometheus and Loki servers. Each was run up to three times, with a DeepSeek model:

| Version | Right cause ranked first | Median time | Estimated cost per run |
| --- | ---: | ---: | ---: |
| This agent | 24 of 29 | 9.7 s | $0.0082 |
| One model call with all the evidence | 24 of 30 | 4.0 s | $0.0023 |

**The agent did not beat a single call.** On this small test it was slower and cost more. An agent may help when the evidence is too large for one prompt, but this test does not show that. No run of either version marked any cause as supported, right or wrong. The report has the [method, failures and limits](https://github.com/YanpengQi7/ai-reliability-copilot/blob/main/notes/reports/live-fault-eval.md).

## How it works
- The model can only pick from the metrics you list and give literal search text. It never writes PromQL or LogQL queries.
- Each metric is compared with an earlier baseline, and similar log lines are grouped.
- Known credential patterns are redacted before evidence reaches the model provider.
- It runs as a web app, a command line tool and an MCP server. With MCP, your own client's model does the analysis.

## Limits
- The tests use simulated faults and recordings from a small test server, not incidents from production.
- There are few cases, and repeats of one case are not independent. Small differences mean little.
- The labels in the vLLM test come from the same model as the diagnosis. No one else has reviewed them.
- Deploy history has no live source yet.
- The public demo uses built-in data.
