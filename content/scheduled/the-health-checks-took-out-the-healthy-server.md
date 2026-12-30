---
title: The Health Checks Took Out the Healthy Server
subtitle: One of two model servers was frozen. Envoy kept removing the other one, because two default settings met at five seconds.
date: 2027-02-05
readingTime: 4 min read
tags:
  - AI Infrastructure
  - Reliability
  - LLM Serving
  - Envoy
featured: true
---

[Last week](/blog/the-health-check-said-ok) I wrote that a gateway should check its model servers with a request that needs the engine. Then I did that with [Envoy](https://www.envoyproxy.io/) and [vLLM](https://github.com/vllm-project/vllm), and the checks made a new problem.

## What I saw

I put two vLLM servers behind Envoy. Every 5 seconds, Envoy called `/health_generate`, which makes the engine do real work. One failed check was enough to take a server out.

Then I froze the engine of one server for 2 minutes, at 2 requests per second. That part went well: Envoy noticed and took the server out.

But requests kept failing until long after that, with this answer:

```
no healthy upstream
```

There was a healthy upstream. Nobody had touched the second server. Envoy was taking it out too, again and again, for about 5 seconds each time. Over 5 rounds of tests, it removed the healthy server 50 times.

## Two defaults that meet

Envoy keeps the connection of a health check open and uses it for the next check. That is its default, and it saves work.

vLLM closes a connection after 5 seconds without a request. That is its default too.

With a check every 5 seconds, the next check goes out at the moment when vLLM closes the connection. Sometimes Envoy is first and the check passes. Sometimes vLLM is first and the check fails, although the server is fine.

While both servers work, you hardly notice. One is out for a moment, and the other one takes the traffic. You notice when one server is really broken, because then the healthy one is all you have.

## Was that really the reason?

At first this was only an explanation that sounded right. So I turned on Envoy's log for health checks and changed one thing: vLLM now kept idle connections for 75 seconds.

| vLLM closes idle connections after | Checks on a used connection | Failed |
| --- | --- | --- |
| 5 seconds (default) | 225 | 63 |
| 75 seconds | 526 | 0 |

All 63 failures came between 4.999 and 5.003 seconds after the last answer on that connection.

## On a real GPU it was rarer

Those tests ran on CPUs, inside Docker. I repeated the main case on one RTX 5080, without Docker, 5 runs per setup. With the default, Envoy took the healthy server out in 2 of the 5 runs, once each. Both failed checks came 5.000 seconds after the last answer on that connection, and each time 10 requests got `no healthy upstream`. With a new connection for each check, it never happened.

The other 3 runs looked perfectly fine. So a short test can miss this.

## Three ways to fix it

I tried three changes, one at a time, on the CPU machines. The numbers are failed or slow requests out of about 240, lowest and highest of 5 or 6 runs.

| Setup | Engine frozen | Whole server frozen | Server killed |
| --- | --- | --- | --- |
| Envoy reuses the connection (default) | 27 to 76 | 10 to 47 | 23 to 50 |
| New connection for each check | 6 to 10 | 6 to 9 | 1 to 6 |
| vLLM keeps connections for 75 seconds | 5 to 8 | 6 to 8 | 2 to 4 |
| Out only after 2 failed checks | 15 to 17 | 16 to 18 | 7 to 9 |

All three kept the healthy server in. The first one is a single line in Envoy:

```yaml
health_checks:
  - http_health_check: {path: /health_generate}
    interval: 5s
    timeout: 5s
    unhealthy_threshold: 1
    healthy_threshold: 1
    reuse_connection: false
```

For the second one, start vLLM with `VLLM_HTTP_TIMEOUT_KEEP_ALIVE=75`.

The third one hides the failed checks instead of preventing them, and a server that is really broken stays in for one more check. That is where the extra failed requests come from.

## My fake servers did not show it

I often test with small stand-in servers, because they are fast and need no model. With them, the same Envoy setup looked fine: 10, 6 and 2 requests were hit. Nothing there looked wrong.

A stand-in only copies what you thought of. I had copied how vLLM behaves when its engine is stuck. I had not thought about when it closes a connection.

## Check your own setup

This is not only about vLLM. It can happen with any server that closes idle connections after about the same time as your check interval. Compare the two numbers. If they are close, change one of them, or use a new connection for each check.

I looked for an existing report of this with health checks and found none, so I sent Envoy [a short addition to its docs](https://github.com/envoyproxy/envoy/pull/50543).

## Limits

I tested one interval, 5 seconds, and took a server out after one failed check. If you allow more failures, you may never see this. The servers were vLLM 0.36.0 with very small models. On the CPU machines the connections went through Docker's port forwarding, on the GPU they did not. I do not know if that is why it was rarer there. Envoy was version 1.40.2.

The [setup, the logs and all results](https://github.com/YanpengQi7/inference-outage-lab/blob/main/gateways/README.md) are public, and so are [the GPU runs](https://github.com/YanpengQi7/inference-outage-lab/tree/main/results/gpu-5080).

I used Claude Code to run the tests, to find the cause and to help draft this article.
