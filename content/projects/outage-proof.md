---
title: outage-proof
subtitle: Break your Node.js app's dependencies on purpose, then prove the fix
slug: outage-proof
tech: [Node.js, JavaScript, Fault Injection, CLI]
status: Open Source
year: 2026
order: 3
featured: true
repoUrl: https://github.com/YanpengQi7/outage-proof
---

# outage-proof

## What it is
Your database restarts for three seconds. Does your app come back?

This command line tool starts a copy of your Node.js app, breaks each service it connects to, and shows what goes down with it. After you or your coding agent fix the problem, it repeats the same outage to check the fix. It needs no code changes, no config and no dependencies.

```
npx outage-proof
```

To see it work first, run `npx outage-proof --demo`. It breaks and repairs a copy of a small shop on your machine. There is also a [GitHub Action](https://github.com/YanpengQi7/outage-proof#in-github-actions) that runs it on every pull request.

Never run it against production. The copy uses the real services in your app's settings.

## What it found
I tested five open source apps that use a database. Two of them crashed. I reproduced both crashes without the tool before I reported them.

| Project | Outage | Result | Report |
| --- | --- | --- | --- |
| NodeBB 4.17.1 | PostgreSQL goes away | The process exits, and a second bug keeps it from restarting | [Issue](https://github.com/NodeBB/NodeBB/issues/15277), fixed in [my pull request](https://github.com/NodeBB/NodeBB/pull/15278), released in 4.17.2 |
| Directus 12.7.0 | Redis goes away | The process exits about 11 seconds later | [Issue](https://github.com/directus/directus/issues/28634), open |

The other three kept running, but left requests waiting for more than 15 seconds when a service stopped answering. [This post](/blog/i-took-the-database-away-from-five-open-source-apps) tells the full story.

## How it works
- A script loaded with `NODE_OPTIONS` sends the app's outgoing TCP connections through a small proxy in the same process. Your services are not touched.
- It breaks one service at a time, in three ways: the connection is refused, the connection opens but nothing answers, or the service goes silent while the app is told to shut down.
- Everything except a long wait must happen again in a second fresh copy before it is reported.
- Each run writes a file that names the outage, the endpoints and, for a crash, usually the line that caused it.

## Limits
- It only tests Node.js apps that serve HTTP.
- It sends only `GET` requests. A `GET` that changes data can still be called.
- It does not see services that are reached through a Unix socket.
- It breaks connections, not data. Wrong answers from a service are not simulated.
