---
title: The Connection Was Open. Nobody Was Answering.
subtitle: Three job and workflow tools that could not shut down, because they were waiting for a database that had gone silent.
date: 2027-01-19
readingTime: 5 min read
tags:
  - SRE
  - Reliability
  - Node.js
  - Open Source
featured: true
---

When people test what happens if the database goes away, they usually stop the database. That is the easy case. The connection breaks, the client gets an error, and the code has something to handle.

There is a quieter failure. The machine running the database loses power, or the network drops packets without telling anyone. No error arrives. The connection still looks open, and a query sent over it waits for a reply that isn't coming.

I've been testing open-source Node.js projects for this, and the same bug keeps turning up in one place: shutdown.

## Why shutdown

A request that hangs is one slow request. Somebody has usually thought about it, and there is often a timeout.

Shutdown code gets less attention. It flushes the last data, marks itself as stopped, says goodbye to the database and closes the connection. Each step is a network call, and each one works in every test, because in tests the database answers.

When it doesn't answer, the process waits until something kills it. By default Docker waits 10 seconds and Kubernetes waits 30. Whatever the app planned to do after the stuck step doesn't happen.

## How I tested it

For Redis, I paused the server process with `SIGSTOP`. The operating system keeps its connections open, but nothing replies. For PostgreSQL, I used that or a small TCP proxy that stops forwarding data and keeps the sockets open.

Then I called the library's normal shutdown function and watched the clock. Every test also had a control run in which the server kept answering.

## n8n: three waits in a row

[n8n](https://github.com/n8n-io/n8n/issues/48549) is a workflow automation platform. With PostgreSQL silent, it hung for its full 30-second shutdown limit and exited with code 1, in 7 runs out of 7. With the database answering, it exits in about 0.1 seconds.

Three separate steps waited on the database: a status cleanup, a flush of unsaved statistics, and closing the connection pool. I limited the first two and it still hung on the third.

That is the annoying part of this bug. Each unlimited wait hides the next one.

## BullMQ: a polite goodbye

[BullMQ](https://github.com/taskforcesh/bullmq/issues/5399) is a job queue on Redis. Its `close()` sends Redis a `QUIT` command and waits for the reply.

That is good manners, since `QUIT` lets earlier commands finish first. But the wait has no limit. With Redis paused, `queue.close()` was still waiting when I ended the pause 30 seconds later.

There was already code to force the connection closed. It ran only if the client had never finished connecting, or if the caller asked for it. This client was connected and thought everything was fine.

## pg-boss: best effort, no limit

[pg-boss](https://github.com/timgit/pg-boss/pull/1084) is a job queue on PostgreSQL. When it stops, it updates one row to say so.

The comment above that query calls it best effort: if the database can't be reached, the row goes stale and gets treated like a crash. The design was right. But the code only handled a query that fails, and this one never fails. It never finishes either. An instance with no workers at all could not stop.

I first thought this was a bigger bug than it was. If a worker has a query running, `stop()` also waits, even past the timeout you pass in. Then I read the documentation, which says exactly that. There is even a test for it. So I left it alone and fixed the one step that broke its own promise.

## What the others did

I ran the same test on a few more libraries. These are the published versions, each with its server silent and nothing else going on unless noted.

| Library | Shutdown call | Result |
| --- | --- | --- |
| node-redis 6.4.0 | `close()` | Immediate |
| node-redis 6.4.0, one command waiting | `close()` | Still waiting after 25 seconds |
| ioredis 6.2.0 | `quit()` | Still waiting after 25 seconds |
| node-postgres 8.23.1 | `pool.end()` | Returned at once, but the process was still running after 30 seconds |
| knex 3.3.0 | `destroy()` | Returned after 5 seconds, but the process was still running after 30 seconds |
| postgres.js 4.3.0 | `end()` | Still waiting after 30 seconds |
| postgres.js 4.3.0 | `end({ timeout: 3 })` | Returned after 3 seconds, and the process exited |

Not all of these are bugs. Waiting for running commands is what a graceful close is for, and a library can't know how long you're willing to wait. But you should know which kind you're using.

I also restarted PostgreSQL under node-postgres, postgres.js, knex, pg-boss and Graphile Worker. All five recovered without help. The loud failure is well covered.

## What to do about it

**Set a timeout on the client.** For ioredis that is `socketTimeout`. For node-postgres it is `query_timeout`. With those set, a BullMQ queue, an idle BullMQ worker and pg-boss all shut down in my tests without my fixes. Check that the limit is longer than your slowest normal query.

**Put a deadline on the whole shutdown.** Limits on single steps add up, and you will miss one.

```js
process.once('SIGTERM', async () => {
  setTimeout(() => process.exit(1), 8_000).unref()
  await shutdown()
  process.exit(0)
})
```

Pick a number below your platform's grace period.

**Test silence as well as failure.** With a local Redis, it takes one command:

```
kill -STOP $(pgrep redis-server)
```

Stop your app and see if it exits. `kill -CONT` wakes Redis up again.

## Reports and fixes

I tested all of this in December 2026 and sent a fix to each of the three projects. The links show where each one stands now.

| Project | Report | Fix |
| --- | --- | --- |
| n8n | [#48549](https://github.com/n8n-io/n8n/issues/48549) | [#48550](https://github.com/n8n-io/n8n/pull/48550) |
| BullMQ | [#5399](https://github.com/taskforcesh/bullmq/issues/5399) | [#5400](https://github.com/taskforcesh/bullmq/pull/5400) |
| pg-boss | in the pull request | [#1084](https://github.com/timgit/pg-boss/pull/1084) |

My BullMQ fix doesn't cover everything. A worker that is finishing a job when Redis goes silent still waits, in a part of the code that a different pull request was already changing.

I used Claude Code to find and test these bugs, to write the fixes, and to help draft this article.
