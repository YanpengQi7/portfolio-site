---
title: How I Choose AWS Compute for AI and Product Systems
subtitle: Four questions about the workload decide most of it. The service comes last.
date: 2026-04-23
updated: 2026-12-24
readingTime: 5 min read
tags:
  - AWS
  - Architecture
  - Infrastructure
featured: false
---

# How I Choose AWS Compute for AI and Product Systems

There is no single best compute service on AWS. The useful question is what kind of work you run and how much of the operation you want to own.

This post describes the order in which I go through that decision for Lambda, Fargate and Kubernetes (EKS), and what changes when the system calls language models. A [companion post](/blog/kubernetes-lambda-and-fargate-are-different-abstractions-not-just-different-services) compares the three as abstractions.

## Four questions before any service name

1. **How long does one unit of work run?** An on-demand Lambda function can run for [at most 30 minutes](https://docs.aws.amazon.com/lambda/latest/dg/configuration-timeout.html). Until November 2026 the limit was [15 minutes](https://www.infoq.com/news/2026/11/aws-lambda-30-minute-timeout/). Work that regularly takes longer belongs in a container, or has to be split.
2. **What does the traffic look like?** Steady, bursty, or idle most of the day? A webhook handler that runs twice an hour does not need a container that is always on.
3. **What does the runtime need?** A few packages, or system libraries and a large model file? A Lambda .zip package can be [250 MB unzipped, a container image 10 GB](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html).
4. **Who will operate it in six months?** If two engineers run everything, simplicity is worth a lot. If a platform team supports many services, one shared set of tools is worth more.

Often the answers leave only one reasonable option.

## Lambda: short, event-driven, stateless

Lambda is my default for work that is short, stateless and starts with an event:

- A file arrives in S3, gets processed, and the result goes to a database.
- A webhook receiver that is idle most of the time and sometimes gets a burst. AWS bills [requests and duration](https://docs.aws.amazon.com/decision-guides/latest/fargate-or-lambda/fargate-or-lambda.html), so idle time costs nothing.
- Scheduled cleanup, sync or report jobs.
- Simple API handlers.

Reasons to use something else:

- The job can run longer than the limit.
- Users notice cold starts. AWS gives a range from [under 100 milliseconds to over 1 second](https://docs.aws.amazon.com/decision-guides/latest/fargate-or-lambda/fargate-or-lambda.html), depending on runtime, package size and initialization. Provisioned concurrency helps, but you then [pay for instances even when they are idle](https://docs.aws.amazon.com/decision-guides/latest/fargate-or-lambda/fargate-or-lambda.html).
- The work needs a long-lived process, for example a connection pool or a consumer that keeps state in memory.
- The packaging takes more effort than the function.

If several of these apply, move to a container. Workarounds add up.

## Fargate: long-running containers without nodes

For services that run all the time, my default is ECS on Fargate. You bring a container and set its CPU and memory. AWS runs the host.

Good fits:

- APIs and internal services that need a predictable size.
- Workers that read from a queue, hold connections and process in batches.
- Retrieval workers and embedding jobs that need a full Python environment but no GPU.
- Teams that want immutable images and one IAM role per service, without patching servers.

Limits to know about:

- **No GPUs.** The [`gpu` parameter is not valid in Fargate tasks](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/fargate-tasks-services.html). For GPUs, use ECS or EKS with GPU instances, or a managed service.
- **Local disk.** A task gets [20 GiB of ephemeral storage by default and 200 GiB at most](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/fargate-task-storage.html).
- **No access to the host.** Privileged containers are not supported, and there is no node on which one agent could serve several tasks. An agent has to run as a sidecar in each task.

On cost: Fargate bills [vCPU and memory per second, with a one-minute minimum](https://aws.amazon.com/fargate/pricing/), whether or not the task is busy. To compare it with EC2, take the price for the size you need and add the time your team would spend on nodes: patching, scaling, capacity. That second part does not appear on the AWS bill.

## EKS: when you need a platform

EKS makes sense when:

- Many teams run many services and want one way to deploy all of them.
- You use what Kubernetes adds: admission control, network policies, a service mesh, GitOps for a whole fleet.
- Workloads need to share hosts, for example GPUs or an agent on every node.
- Someone's job is to operate the platform.

It is usually too much when:

- You have a handful of services and each could be a Fargate task.
- You only use Deployments and Services. ECS on Fargate offers the same without nodes.
- Most of the platform work goes into hiding Kubernetes from the application developers.

EKS can also run pods on Fargate. You keep the Kubernetes API and give up the nodes. The [documented limits](https://docs.aws.amazon.com/eks/latest/userguide/fargate.html) include no DaemonSets, no privileged containers, no GPUs and no EBS volumes.

## What changes with AI workloads

Two things change. First, the cost per request varies more, because it depends on the number of tokens and model calls. [Capacity planning for AI products](/blog/capacity-planning-for-ai-products-starts-with-traffic-shape) covers that. Second, if you call an external model, your own compute mostly waits for a response.

A common split looks like this:

- **Lambda** for the edges: webhooks, S3 events, scheduled syncs.
- **Fargate** for the API that talks to the model. It holds connections, streams responses and handles retries.
- **Fargate or AWS Batch** for offline jobs such as backfills, evals and data preparation.
- **EKS** when several teams share a platform, for example a pool of GPUs.

For a product that calls an external model, the first two are often enough.

## The question to end with

Do I need these Kubernetes features, or do they just sound mature?

Choose the service whose failures your team can debug at 3 AM. If two options fit the workload, take the simpler one.
