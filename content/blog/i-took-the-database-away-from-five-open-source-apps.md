---
title: "I Took the Database Away From Five Open Source Apps"
subtitle: Two of them crashed, and neither came back on its own.
date: 2026-12-22
updated: 2026-12-28
readingTime: 4 min read
tags:
  - SRE
  - Reliability
  - Node.js
  - Open Source
featured: true
---

Databases restart. It happens during upgrades, failovers, or when a machine dies. Usually it takes a few seconds.

Some errors during those seconds are fine. But what if your app crashes and doesn't come back?

I wanted to know how common that is, so I built a small tool and tried it on some open source apps.

## The tool

It's called [outage-proof](https://github.com/YanpengQi7/outage-proof). It starts a copy of your Node.js app, breaks each service it uses, one at a time, and tells you what goes down.

You don't need to change your code.

I ran it on five apps that use PostgreSQL or Redis: NodeBB, Directus, Kutt, Unleash and PostGraphile. Everything ran on my laptop with test databases.

Three of them kept running. Some requests waited a long time, but nothing crashed. The other two did crash. I checked both again without the tool before I reported them.

## NodeBB: two bugs at the same time

NodeBB is forum software. I stopped PostgreSQL for three seconds, and the app crashed.

The reason is a classic one in Node.js. When the database goes away, the connection pool sends an `error` event. If nobody listens for it, the whole process exits.

That should still be OK, because NodeBB has a loader that restarts it after a crash. But 40 seconds after the database was back, the forum was still down.

It turned out the loader had a bug too. A recent change had flipped the condition by accident:

```
// before: restart unless it was stopped on purpose or exited cleanly
if (!(worker.suicide || code === 0)) {

// after: restart only if it exited cleanly
if (!worker.suicide && code === 0) {
```

So it didn't restart after a crash, which is the one time you really need it.

I [reported both](https://github.com/NodeBB/NodeBB/issues/15277), and a maintainer asked me to send a PR. While testing it, I found I had missed something: there was a second connection pool with the same problem. My first fix was not enough.

The [PR](https://github.com/NodeBB/NodeBB/pull/15278) fixes all of it. It's merged now, and was released in NodeBB 4.17.2.

## Directus: the log message that crashed the app

This one is my favorite.

Directus is a headless CMS. I used Redis for its cache, then took Redis away:

- Redis is down, so Directus logs a warning.
- Directus also sends its logs to Redis.
- That fails, because Redis is down.
- Nobody handles that error, so the app crashes.

So the app crashed while trying to say that Redis was down. And it stayed down after Redis came back.

I [reported it](https://github.com/directus/directus/issues/28634) with a fix. It's still open.

## n8n: it couldn't stop

I also looked at n8n, and this one my tool did not catch.

Here the database didn't disconnect. It just stopped answering. When you try to shut down n8n at that moment, it gets stuck and doesn't stop in time.

I first thought two places needed a time limit. I tried that, and it was still stuck, because there was a third one. I [reported it](https://github.com/n8n-io/n8n/issues/48549) and [opened a PR](https://github.com/n8n-io/n8n/pull/48550), which is waiting for review.

Then I added a shutdown test to the tool, so now it can catch this too.

## What I learned

**Look at the things in the background.** Both crashes came from there, not from a normal request. Connection pools and log streams are easy to forget.

**Test the thing that restarts your app.** It only matters on a bad day, so nobody notices when it breaks.

**Run the same outage again after the fix.** Two times, my first fix was not enough. I only knew because I tested it again.

## Try it

```
npx outage-proof
```

Run it in your Node.js app's folder. **Use a test database, never production**, because it uses the real services in your settings.

If it finds something, or if it doesn't work for you, please [open an issue](https://github.com/YanpengQi7/outage-proof/issues). I'd like to know.
