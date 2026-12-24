---
title: Kubernetes, Lambda, and Fargate Are Different Abstractions, Not Just Different Services
subtitle: They differ in what you own and what AWS owns. Choose the part you are willing to operate.
date: 2026-04-23
updated: 2026-12-24
readingTime: 5 min read
tags:
  - AWS
  - Kubernetes
  - Lambda
  - Fargate
featured: false
---

# Kubernetes, Lambda, and Fargate Are Different Abstractions, Not Just Different Services

Lambda, Fargate and Kubernetes are often compared as if they were three versions of the same thing. They are three different divisions of work between you and AWS. With each one you own a different part of the system, and you have to operate the part that you own.

So "which one should I use?" becomes "which part am I willing to operate?". That question is easier to answer.

<figure class="my-10">
<svg viewBox="0 0 720 260" xmlns="http://www.w3.org/2000/svg" class="w-full rounded-xl border border-white/10 bg-white/[0.02]">
  <g font-family="ui-sans-serif, system-ui" fill="#cbd5e1" font-size="11">
    <text x="360" y="28" text-anchor="middle" font-size="13" fill="#e2e8f0" font-weight="600">What you own and what AWS owns</text>
    <g>
      <line x1="60" y1="120" x2="660" y2="120" stroke="#475569" stroke-width="1"/>
      <text x="60" y="244" font-size="11" fill="#94a3b8">Less control</text>
      <text x="660" y="244" text-anchor="end" font-size="11" fill="#94a3b8">More control</text>
    </g>
    <g transform="translate(60,70)">
      <circle r="14" fill="oklch(0.7 0.16 160 / 60%)" stroke="oklch(0.7 0.16 160)" cx="40" cy="50"/>
      <text x="40" y="22" text-anchor="middle" font-size="13" fill="#e2e8f0" font-weight="600">Lambda</text>
      <text x="40" y="100" text-anchor="middle">function</text>
      <text x="40" y="116" text-anchor="middle" fill="#94a3b8">host: AWS</text>
      <text x="40" y="132" text-anchor="middle" fill="#94a3b8">scaling: AWS</text>
      <text x="40" y="148" text-anchor="middle" fill="#94a3b8">time limit per run</text>
    </g>
    <g transform="translate(260,70)">
      <circle r="14" fill="oklch(0.65 0.16 280 / 60%)" stroke="oklch(0.65 0.16 280)" cx="100" cy="50"/>
      <text x="100" y="22" text-anchor="middle" font-size="13" fill="#e2e8f0" font-weight="600">Fargate</text>
      <text x="100" y="100" text-anchor="middle">container, no nodes</text>
      <text x="100" y="116" text-anchor="middle" fill="#94a3b8">host: AWS</text>
      <text x="100" y="132" text-anchor="middle" fill="#94a3b8">scaling: you set the rules</text>
      <text x="100" y="148" text-anchor="middle" fill="#94a3b8">no time limit</text>
    </g>
    <g transform="translate(540,70)">
      <circle r="14" fill="oklch(0.72 0.18 30 / 60%)" stroke="oklch(0.72 0.18 30)" cx="60" cy="50"/>
      <text x="60" y="22" text-anchor="middle" font-size="13" fill="#e2e8f0" font-weight="600">EKS / k8s</text>
      <text x="60" y="100" text-anchor="middle">pods on a cluster</text>
      <text x="60" y="116" text-anchor="middle" fill="#94a3b8">host: you (EC2 nodes)</text>
      <text x="60" y="132" text-anchor="middle" fill="#94a3b8">scaling, scheduling: you</text>
      <text x="60" y="148" text-anchor="middle" fill="#94a3b8">policies, networking: you</text>
    </g>
  </g>
</svg>
</figure>

## Lambda: you own a function

AWS runs the host, the operating system, the scaling and the patching. You write a function that handles one event.

In return you accept some rules. State does not reliably survive between calls. An on-demand function can run for [at most 30 minutes](https://docs.aws.amazon.com/lambda/latest/dg/configuration-timeout.html); until November 2026 it was [15 minutes](https://www.infoq.com/news/2026/11/aws-lambda-30-minute-timeout/). The package has a [size limit](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html).

It fits when:

- The work is an event: a file arrived, a webhook fired, a message is in a queue, a timer went off.
- The traffic varies a lot. Lambda bills per request and duration, so an idle function costs nothing. By default an account can run [1,000 executions at the same time](https://docs.aws.amazon.com/lambda/latest/dg/lambda-concurrency.html) in a region, and you can ask for more.
- The code starts quickly and needs no long-lived connections.

It does not fit work that is not function-shaped, for example a data job that runs for two hours or a server that keeps connections open. In those cases, choose something that is made for long-running processes.

```ts
// The Lambda shape: short, stateless, one event in, side effects out.
export async function handler(event: { key: string }) {
  const document = await loadFromS3(event.key)
  const summary = await summarize(document)
  await persistResult(event.key, summary)
}
```

## Fargate: you own a container

With Fargate, AWS owns the host and you own the container. You choose the image, set CPU and memory, define health checks and decide how the service scales. AWS finds a place to run it, gives it a network interface, and [bills per second](https://aws.amazon.com/fargate/pricing/).

The difference from Lambda is the shape of the work. A Fargate task is an ordinary process that starts, holds connections and serves requests until you stop it.

It fits when:

- The service runs all the time: APIs, queue workers, background processors.
- You want a fixed size, for example 2 vCPU and 4 GB.
- You want immutable images, one IAM role per task and repeatable deployments, without operating servers.

It does not fit when you need the host. Fargate tasks have [no GPU support and no privileged mode](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/fargate-tasks-services.html), and you cannot run one agent per host, because you do not see the hosts.

## Kubernetes: you own a platform

Kubernetes is an operating model on top of compute. With EKS, AWS [runs the control plane](https://docs.aws.amazon.com/eks/latest/userguide/what-is-eks.html). You are responsible for what happens in the cluster: workloads, policies, networking, upgrades and, in the classic setup, the nodes. In return, every workload is described and operated in the same way.

That is worth it with many services, several teams, and workloads of different kinds that need common rules. Canary deployments, encryption between services and one view over the whole fleet pay off at that scale. For three services they are mostly overhead.

EKS can also run pods on Fargate. You keep the Kubernetes API and do not operate nodes. AWS lists [the limits](https://docs.aws.amazon.com/eks/latest/userguide/fargate.html): no DaemonSets, no privileged containers, no GPUs, no EBS volumes. If your workloads can live with that, it is a reasonable middle way.

The mistake to avoid is a cluster for one or two services. The platform is the reason to choose Kubernetes. If you do not use it, you still have to maintain it.

## Side by side

| | Lambda | Fargate (ECS) | EKS |
|---|---|---|---|
| Unit of deployment | function | container task | pod |
| Do you build the image? | optional (.zip or image) | yes | yes |
| Do you own the operating system? | no | no | on your own nodes, partly |
| Longest single run | 30 min on demand | no limit | no limit |
| Scale to zero | built in | [possible, if you set the minimum to 0](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/service-auto-scaling.html) | possible for workloads, the cluster keeps costing money |
| Local state | none that you can rely on | per task, lost when the task stops | per pod, plus volumes |
| Works well for | events, glue code, bursts | long-running services | a platform for many services |
| Works badly for | long or stateful processes | GPUs, anything per host | very few services |

An EKS cluster costs [$0.10 per hour](https://aws.amazon.com/eks/pricing/) before any workload runs, or about $73 for a month of 730 hours.

## Questions to ask before you choose

- How long does one piece of work run? The Lambda limit may already decide it.
- Is the work an event or a service? In other words, a function or a long-running process.
- How many independent services will this team run in a year? With one or two, Fargate is enough. With dozens, EKS is worth a look.
- Do you need GPUs, DaemonSets or custom networking? Then you need nodes.
- Who is on call for the infrastructure? If the answer is "everyone, a bit", keep it small.

Match the shape of the work to the shape of the abstraction, and choose the simplest one that fits. How advanced a service looks says nothing about whether your workload needs it.
