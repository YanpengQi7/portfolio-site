---
title: The Model Server Came Back. The Users Were Still Waiting.
subtitle: I broke one of two LLM servers on purpose. The outage was short. The queue it left behind was not.
date: 2027-01-05
readingTime: 5 min read
tags:
  - AI Infrastructure
  - Reliability
  - LLM Serving
featured: true
---

Say you run a model on two servers. One of them dies for 20 seconds, then starts again. How long do your users have a problem?

I expected about 20 seconds. In my test, requests were still waiting well after the server was healthy again.

## The test

I ran two copies of [vLLM](https://github.com/vllm-project/vllm), a popular LLM server, behind a [LiteLLM](https://github.com/BerriAI/litellm) gateway. The gateway shares requests between the two. Then I sent requests at a steady rate, broke one copy, and recorded what every client saw.

It all ran on my laptop with a very small model, and I ran each case twice. So look at the pattern, not the exact numbers.

## Spare capacity decides everything

Together, the two servers could finish about 8 requests per second. One alone could finish 5.6.

At 5 requests per second, I killed one server and it hardly mattered. A few requests failed, and some were slow for a few seconds after the restart. The rest were as fast as before.

At 7 requests per second, one server was not enough. Out of 420 requests:

- **No failure:** none waited more than 5 seconds for the first word
- **One server killed:** 83 waited more than 5 seconds in the first run, and 168 in the second

Those two loads look close: 5 and 7. With both servers running, both felt fast. The difference only shows on the day one server is gone.

## Healthy is not the same as recovered

The killed server needed about 13 seconds to start. Then its health check said OK.

Requests sent in the next 15 seconds or so still waited a median of 4.0 seconds for the first word in one run, and 7.6 in the other. Normal was 0.12.

Most of this is probably the queue. While one server was down, requests came in faster than they could be answered. When the server came back, the old requests were still in line, and new ones kept coming. With little spare capacity, a queue drains slowly. A new server also starts slow: even at light load, about 10 requests waited 1 to 6 seconds right after the restart.

So "the server is healthy" is the wrong sign that an incident is over. Watch how long users wait.

## Frozen is worse than dead

Sometimes a server does not die. It hangs: it accepts the connection and never answers.

I tested this at a light load, with plenty of spare capacity. When a server was killed, the gateway stopped using it within about 3 seconds. When it was frozen, the gateway kept sending it about half of the requests until it came back. Some requests waited 15 seconds, which was the whole outage.

A dead server gives an error, and the gateway can react to that. A frozen one gives nothing. With the default settings I used, nothing told the gateway to give up.

## A timeout helps, until you are full

The simple fix is a timeout: if a server sends nothing for 2 seconds, try again. At light load, the longest wait for a frozen server fell from 15 seconds to 4.

At 7 requests per second it was less clear. With one server killed:

- **No timeout:** 9 and 7 requests failed, but 83 and 168 were slow
- **2-second timeout with 2 retries:** 43 and 45 failed, and 14 and 20 were slow

The timeout did not fix the problem. It turned slow answers into errors. For a chat app, that may be the better choice. For a job that runs at night, it is probably the worse one.

## What I got wrong

I wrote down my guesses before the runs. One was that retries would make things worse, because they add work to a server that is already full.

So I ran the same case with no retries. Failures went up, to 67 and 73. In this test, retries helped.

I would not say retries are always safe. This was two servers and one gateway. But I would have written "retries caused the errors" if I had not checked.

## What I would do with this

**Do the "minus one" math.** Can you serve your busiest hour with one server missing? If not, a small failure becomes a long one.

**Set a timeout for the first word.** Do not wait for a frozen server forever. Choose the number on purpose, and test it at full load too.

**Close the incident when users are fine.** Not when the health check is green.

## Limits

Both servers shared one GPU, so when one broke, the other got about 40% faster. Servers with their own GPUs do not get that help, so a real system could do worse. I used one gateway with its default routing, and no Kubernetes.

The code, the raw data and the full tables are in [inference-outage-lab](https://github.com/YanpengQi7/inference-outage-lab). If you run it on real GPUs, I would like to see your numbers.
