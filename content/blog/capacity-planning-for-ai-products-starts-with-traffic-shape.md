---
title: Capacity Planning for AI Products Starts with Traffic Shape
subtitle: Requests to the same endpoint can differ a lot in cost. Plan for each class of request and its bursts, not for one average QPS number.
date: 2026-04-23
updated: 2026-12-24
readingTime: 6 min read
tags:
  - Capacity Planning
  - AI Infrastructure
  - Kubernetes
featured: false
---

# Capacity Planning for AI Products Starts with Traffic Shape

"We can handle 200 requests per second" is only useful if all requests cost about the same. In AI products they often do not. A short classification and a long research answer can arrive at the same endpoint, and each counts as one request.

Google's SRE book makes the general point in [The Pitfalls of "Queries per Second"](https://sre.google/sre-book/handling-overload/): different queries can have vastly different resource requirements, so queries per second is a poor measure of capacity. This post applies that to systems that call language models.

## Why the average misleads

Take an endpoint with three kinds of requests. The numbers are made up, but the pattern is the point.

<figure class="my-10">
<svg viewBox="0 0 720 240" xmlns="http://www.w3.org/2000/svg" class="w-full rounded-xl border border-white/10 bg-white/[0.02]">
  <g font-family="ui-sans-serif, system-ui" fill="#cbd5e1" font-size="11">
    <text x="360" y="28" text-anchor="middle" font-size="13" fill="#e2e8f0" font-weight="600">One endpoint, three classes of requests (example numbers)</text>
    <g transform="translate(40,60)">
      <text x="0" y="0" fill="#94a3b8">cheap (60% of requests, 8% of cost)</text>
      <rect x="0" y="10" width="240" height="14" fill="oklch(0.7 0.16 160 / 60%)"/>
      <text x="245" y="22" font-size="10" fill="#94a3b8">cost per request: 1×</text>
    </g>
    <g transform="translate(40,110)">
      <text x="0" y="0" fill="#94a3b8">standard (37% of requests, 32% of cost)</text>
      <rect x="0" y="10" width="148" height="14" fill="oklch(0.65 0.16 280 / 60%)"/>
      <text x="153" y="22" font-size="10" fill="#94a3b8">about 6.5×</text>
    </g>
    <g transform="translate(40,160)">
      <text x="0" y="0" fill="#94a3b8">heavy (3% of requests, 60% of cost)</text>
      <rect x="0" y="10" width="12" height="14" fill="oklch(0.72 0.18 30 / 70%)"/>
      <text x="20" y="22" font-size="10" fill="#94a3b8">150×</text>
    </g>
    <text x="40" y="216" font-size="10" fill="#64748b">Bar length is the share of requests. A single QPS number adds the three bars together.</text>
  </g>
</svg>
</figure>

In this example the heavy class is 3% of the requests and 60% of the cost. One heavy request costs as much as 150 cheap ones: (60 ÷ 3) ÷ (8 ÷ 60) = 150. If a few more heavy requests than usual arrive in the same minute, the total request rate hardly moves, but the load does.

Token counts show how such a gap arises. Say one request has a 200-token prompt and a 50-token answer. Another has 5,000 tokens of retrieved context and a 1,500-token answer. The second handles 26 times as many tokens, before any tool calls are counted.

## Divide the traffic into classes

Three classes are often enough to start with:

- **Cheap.** Classify, extract, simple rewrite. Few or no external calls.
- **Standard.** One model call with retrieved context, and a few dependencies.
- **Heavy.** Multi-step synthesis, research, planning agents. Several model calls and many dependencies.

Use your own traces to draw the lines. A class is useful if its requests have similar cost and similar latency. After that, pool sizes, autoscaling metrics, latency targets and quotas can be set per class.

## What to measure

- **Queue depth in front of the model calls.** When it rises and stays up, latency will follow. CPU usage can look normal at the same time.
- **p95 and p99 latency per class.** Percentiles over all requests can hide a class that is in trouble, because a small class barely shows up in them.
- **Tokens in and out per minute.** This tracks load and cost more closely than the request count does.
- **Latency of each external dependency.** Vector database, embedding API, model provider. A request with many dependencies is hit more often when one of them slows down.
- **Cache hit rate, per cache.** When it falls, more requests reach the model.

## Concurrency for a slow step

The basic formula is Little's law: requests in flight = arrival rate × time per request. For a model call, the time per request is mostly the provider's latency. It varies with prompt length, answer length and load.

Here is an example with assumed numbers. Heavy requests take 6 seconds each. They normally arrive at 0.3 per second and sometimes at 2 per second for one minute.

- Normal load needs 0.3 × 6 = 1.8 workers, so 2.
- The burst needs 2 × 6 = 12 workers.
- A pool of 4 workers ("2, with 2× headroom") finishes 4 ÷ 6 ≈ 0.67 requests per second.
- During the burst the queue grows by 2 − 0.67 ≈ 1.33 requests per second. After one minute, 80 requests are waiting.
- The last of them waits 80 ÷ 0.67 ≈ 120 seconds before it starts.
- After the burst the queue shrinks by 0.67 − 0.3 ≈ 0.37 requests per second, so it takes more than three minutes to empty.

A pool that looks twice as large as necessary still makes some users wait for two minutes. There are three ways to deal with that, and they work together:

- Give the heavy class its own pool, so that it can scale for its bursts without slowing down the cheap class.
- Limit the number of heavy requests per user or session, so that one client cannot fill the queue.
- Reject heavy requests early when the queue is too long, with a clear message. The SRE book recommends [queues that are short compared to the thread pool, for example 50% of it or less](https://sre.google/sre-book/addressing-cascading-failures/), so that a server rejects work early when it cannot keep up.

Adding permanent capacity for the burst also works, but most of it is idle between bursts.

## Where Kubernetes helps

Kubernetes helps with isolation. Each class can have its own Deployment, its own autoscaler and its own resource requests.

It does not choose the autoscaling metric for you. CPU utilization can be a good signal for the cheap class. It is a poor one for a class that mostly waits for external calls, because the CPU stays idle while requests pile up. Queue depth or requests in flight per pod fit better.

```yaml
# Example values. The pool scales on queue depth, not on CPU.
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: { name: synthesis-pool }
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: synthesis-worker
  minReplicas: 4
  maxReplicas: 40
  metrics:
    - type: External
      external:
        metric: { name: synthesis_queue_depth }
        target: { type: AverageValue, averageValue: "3" }
```

With `AverageValue`, the autoscaler [divides the metric by the number of pods](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/) before it compares it with the target. This configuration aims for about three queued requests per pod.

## What the plan should contain

"We can handle N requests per second" is hard to check and goes out of date without notice. A more useful result has four parts:

- A table of request classes with normal and burst arrival rate, p50 and p95 service time, and dependencies per request.
- A concurrency budget per class, with pool size and burst headroom.
- The autoscaling metric for each pool, and why that metric shows saturation.
- A degradation plan: which class is rejected first, and what its users see.

When traffic changes, you can update one row and see what follows from it.

## Summary

Find the class that costs the most per request and arrives in bursts. Plan for its burst, not for the overall average. Then decide what the system rejects when that is not enough, and what users see when it happens.
