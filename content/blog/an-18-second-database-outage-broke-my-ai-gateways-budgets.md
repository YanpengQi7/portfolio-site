---
title: An 18-Second Database Outage Broke My AI Gateway's Budgets
subtitle: The gateway stayed up and kept answering. It also forgot what had been spent.
date: 2026-12-22
readingTime: 5 min read
tags:
  - AI Infrastructure
  - Reliability
  - LLM Gateways
featured: true
---

I gave an API key a budget of $0.01. Then I stopped the database for 18 seconds, started it again, and restarted the gateway. The key spent $0.0120 before it was blocked. The gateway had forgotten everything spent just before the outage.

One cent is a test number. The size of the loss depends on how much spend is waiting to be saved when the database goes away. On a busy gateway, that is more than a few requests.

The gateway is [LiteLLM](https://github.com/BerriAI/litellm), an open-source proxy that sits between your apps and model providers. Many teams use one like it to give each team or key a spending limit. I'm an SRE, and I wanted to know what happens to those limits on a bad day.

## The outage looked fine

Databases restart. A failover or an upgrade can take PostgreSQL away for a few seconds. So I ran a real proxy, sent it requests, and stopped PostgreSQL. The model was a small fake one on my laptop, and I set the proxy to save spend every 5 seconds to keep the test short.

Chat requests kept working during the outage. When PostgreSQL came back, the proxy reconnected by itself. A normal uptime check would have called this a pass.

Then I looked at the money.

- **Key:** spent $0.0015, saved $0
- **User:** spent $0.0015, saved $0
- **Team:** spent $0.0030, saved $0

The spend was gone from all three. The log of single requests was still correct, but budgets do not use that log.

If the proxy keeps running, you will not notice. It also counts spend in memory, and in my test it still blocked the key at $0.0105. After a restart it has only the database to go on, and the database is wrong. The next deploy is enough to trigger it.

## Why it happens

Writing to the database on every request would be slow. So the proxy adds each cost to a queue in memory, and a background job saves the queue every few seconds. The job did two things:

- First, take everything out of the queue.
- Then, write it to the database.

If the write fails, the data is no longer in the queue and not in the database either. It is lost.

The same job also saves daily totals, and those did go back on the queue after a failure. So did spend in the setup that buffers through Redis. Only this path was missing it.

## The fix has one trap

The obvious fix is to put the data back when the write fails. But a failed write has two meanings:

- **The database never got it.** Send it again.
- **The database may have saved it, but the reply was lost.** Sending it again could charge the user twice.

LiteLLM already had a check for this in its Redis path, so my fix uses the same one. If the write may have worked, that part is not sent again. That can still lose a small amount, but it never bills twice.

Here is the same test on the same day's code, with and without the fix:

- **Without the fix:** $0 saved for the key after the outage, and $0.0120 spent on a $0.01 budget
- **With the fix:** $0.0015 saved, and $0.0105 spent

The last request goes slightly over the budget in both cases, because the key is blocked after it passes the limit.

One gap remains. If the proxy itself stops during the outage, the queue in memory is still lost.

## Where it stands

I [reported the bug](https://github.com/BerriAI/litellm/issues/60657) and opened a [pull request](https://github.com/BerriAI/litellm/pull/60671) with the fix, a test, and a script that repeats the outage. It is waiting for review. After I reported the bug, I found that the maintainers already had [an open pull request](https://github.com/BerriAI/litellm/pull/41945) that fixes the same loss as part of a bigger change. I had searched the issues but not the pull requests. Search both.

## What I check now

**"It stayed up" is only half a test.** After an outage, compare what the system recorded with what really happened. For an AI gateway, that means spend, budgets and rate limits.

**Restart the app after the outage.** Memory hides lost data. This bug was invisible until the proxy restarted.

**Look for "take, then write".** Any job that empties a queue before saving has this risk. Ask what happens to the data when the save fails.

I have been running the same kind of test on other open-source apps. NodeBB crashed when PostgreSQL restarted and [did not come back](https://github.com/NodeBB/NodeBB/issues/15277). Directus [exited about 10 seconds after Redis went away](https://github.com/directus/directus/issues/28634). For Node.js apps I built a small tool that does this automatically: [outage-proof](https://github.com/YanpengQi7/outage-proof). The LiteLLM test was done by hand, because LiteLLM is written in Python.
