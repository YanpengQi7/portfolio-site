---
title: "The Outage Nobody Noticed"
subtitle: Part of our traffic went away, but not all of it. No alert fired, and we found out by luck.
date: 2026-12-22
readingTime: 2 min read
tags:
  - SRE
  - Monitoring
  - Alerting
featured: false
---

Some outages are loud. Traffic goes to zero, alerts fire, everyone wakes up.

This one, at a previous job, was quiet. Part of our traffic went away, but not all of it. The graph still had a line on it, so nothing looked broken.

No alert caught it. A product manager happened to look at the traffic and saw it was down. By then it had been going on for a while. It turned out to be a bug.

## Why we missed it

Zero is easy to catch. "Lower than it should be" is hard, because you need to know what it should be.

## What we changed

We added predictions to our most important traffic metrics. If the real number went outside the expected range, we got an alert.

## The first version was noisy

The range matters a lot. Ours alerted too much at first. If that goes on, people stop looking, and you're back where you started. We tried different values until it calmed down.

## Did it work?

Honestly, it didn't catch a real problem while I was there. But the first time, we found out by luck. I'd rather not count on that again.

## Try this

Pick your few most important metrics. For each one, ask: if this dropped by a third today, who would know?

If the answer is "someone might happen to look", start there.
