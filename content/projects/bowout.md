---
title: bowout
subtitle: Shut down a Node.js service step by step, on time, and see which step got stuck
slug: bowout
tech: [Node.js, JavaScript, Graceful Shutdown, npm]
status: Open Source
year: 2026
order: 4
featured: true
demoUrl: https://yanpengqi7.github.io/bowout/
repoUrl: https://github.com/YanpengQi7/bowout
---

# bowout

## What it is
Your service gets the signal to shut down. The database stops answering. Now what?

This npm package closes a Node.js service step by step. A stuck step cannot hold up the others, the process leaves on time, and the log says which step got stuck and what it was connected to.

```
npm install bowout
```

## Why
A database that is down refuses connections, and most code handles that. A database that is frozen keeps the connection open and never answers, so the last write before exit has nothing to end its wait. The process stays until the platform kills it, and nothing in the log says why.

I reported this problem in four projects that many people run. They do not use bowout.

| Project | What hangs | Report |
| --- | --- | --- |
| new-api | Shutdown, while saving usage data to a silent database | [Issue](https://github.com/QuantumNous/new-api/issues/8798), confirmed and fixed |
| n8n | Shutdown, until its own timeout, when PostgreSQL goes silent | [Issue](https://github.com/n8n-io/n8n/issues/48549), fix proposed |
| BullMQ | Closing a queue or a worker, when Redis goes silent | [Issue](https://github.com/taskforcesh/bullmq/issues/5399), fix proposed |
| pg-boss | Stopping, when PostgreSQL goes silent | [Pull request](https://github.com/timgit/pg-boss/pull/1084), fix proposed |

## What happens with a frozen database
In a test with a real PostgreSQL server that is frozen, the service with bowout left after 2 seconds and named the two steps that got stuck. The same service without it was still waiting after 15 seconds and never sent its logs. Both runs are [tests in the repository](https://github.com/YanpengQi7/bowout/blob/main/test/services/services.test.mjs).

## How it works
- Steps run in order, and each one gets an equal share of the time that is left. What a quick step does not use goes to the steps after it.
- A failed or stuck step is reported, and the next one still runs.
- Idle connections are dropped while an HTTP server closes.
- A second signal exits at once.

## Limits
- Code that blocks the event loop also blocks bowout.
- It does not handle crashes.
- A step that is given up on may leave work unfinished. The report says which one, not what was lost.
