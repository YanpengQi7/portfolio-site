---
title: Five of Six Node.js Database Clients Were Still Waiting After Two Minutes
subtitle: I froze the server behind each one. Some timeout settings that sound right did not help.
date: 2027-03-02
readingTime: 4 min read
tags:
  - Node.js
  - Reliability
  - SRE
  - Open Source
featured: true
---

A database that is down is easy to notice: the connection is refused, and you get an error. A frozen one is worse. The connection stays open, and no answer comes.

I did this test [for Python clients](/blog/which-python-clients-wait-forever-by-default) in December. This is the same question for Node.js, with six clients, default settings and real servers. `docker pause` freezes a server without closing its connections.

## A query on an open connection

I ran one query, froze the server, ran another one, and waited two minutes.

| Client | Result |
| --- | --- |
| pg 8.23.1 | still waiting |
| postgres 4.4.0 | still waiting |
| mysql2 3.27.0 | still waiting |
| ioredis 6.2.0 | still waiting |
| redis 6.4.0 | still waiting |
| mongodb 8.0.0 | error after 70 seconds |

## Settings that sound right

**`statement_timeout` in Postgres.** The server enforces it, and a frozen server enforces nothing. The query was still waiting. `query_timeout` in `pg` runs in your process, and it worked.

**`connectTimeout`.** It ends when the connection is open. In `mysql2` and `ioredis` it did nothing for a later query.

**`socketTimeout` in `ioredis`.** It ended a stuck `quit()` in about two seconds, so it helps your app shut down. A stuck query was still waiting after two minutes. For that you need `commandTimeout`.

**`commandOptions.timeout` in `redis`.** Alone, it did not stop a command that was already sent. With `rejectInFlight: true` it did.

**`timeoutMS` in `mongodb`.** I set it to 2 seconds, and the query still took about 70. Passing `signal: AbortSignal.timeout(2000)` to the query worked.

## What worked for a stuck query

| Client | Setting, for a limit of 2 seconds |
| --- | --- |
| pg | `query_timeout: 2000` |
| postgres | `query_timeout: 2`, but the error came after 7 seconds |
| mysql2 | `timeout: 2000` on the query |
| ioredis | `commandTimeout: 2000` |
| redis | `commandOptions: { timeout: 2000, rejectInFlight: true }` |
| mongodb | `signal: AbortSignal.timeout(2000)` on the query |

`postgres` takes longer because it first asks the server to cancel the query, and waits 5 more seconds for that.

Two seconds keeps a test short. Pick a limit above your slowest normal query. And a client that gives up does not stop the server: a write may still have happened.

## Shutting down

`pool.end()` in `pg` and `mysql2` returned at once, but the process was still running ten seconds later, because the connection was still open. `quit()` in `ioredis` and `sql.end()` in `postgres` had not returned after two minutes.

Your own time limit works for all six:

```js
process.on('SIGTERM', async () => {
  const limit = new Promise(resolve => setTimeout(resolve, 2000))
  await Promise.race([pool.end(), limit])
  process.exit(0)
})
```

## A client that did not come back

With `mongodb`, `connect()` is optional, because the first query connects. But if that first attempt fails, the next query fails at once with "Topology is closed", even when the server is back. Calling `await client.connect()` yourself fixes it.

## Check it yourself

The [full table](https://github.com/YanpengQi7/outage-proof/blob/main/node-client-timeouts/README.md) has more cases, the setting for each one, the raw numbers and the code. A weekly job measures the newest versions again, so the numbers there can be newer than the ones here.

I measured this in December 2026 with Node.js 24, three times per case. I did not test TLS, clusters or networks that lose packets.

I used Claude Code to build and run the tests and to draft this post.
