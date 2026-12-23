---
title: The Model Server Was Stuck. Its Metrics Said It Was Idle.
subtitle: Health check OK, no queue, no errors. Every request to it was failing.
date: 2027-01-26
readingTime: 5 min read
tags:
  - SRE
  - AI Infrastructure
  - Observability
featured: true
---

I froze the part of an LLM server that runs the model. Then I kept sending it requests and read its metrics.

| Signal | What it said |
| --- | --- |
| Health check | 200 OK |
| Requests running | 0 |
| Requests waiting | 0 |
| Errors | none, only status 200 |

It looked like a healthy server with nothing to do. In fact, 2 requests per second were coming in, and not one got an answer.

## Why it looks fine

The server was [vLLM](https://github.com/vllm-project/vllm). It has two main parts. One takes requests and talks to clients. The other, the engine, runs the model.

I froze only the engine. The front part was alive, so it did its job. It answered the health check. It accepted each request and sent back status 200. Then it waited for the engine to produce words, and the engine never did.

The numbers for running and waiting requests come from the engine. A frozen engine sends no updates, so they stay at the last value. In my test that was 0.

## Kubernetes did not notice

I ran two of these servers on Kubernetes, with the normal `/health` check, and froze one engine. Kubernetes kept sending it traffic until the test ended. In the first minute, 58 of 120 requests failed. I ran it again and got 58 again.

When I froze the whole server and not just the engine, Kubernetes removed it after 15 seconds. So the check works. It just answers a different question: is the front part alive?

## The usual alerts did not notice either

I recorded the metrics and replayed them through three common alerts:

- **Too many 5xx errors:** silent. There were none.
- **Long queue:** silent. The queue was "empty".
- **Slow first word:** silent, until the fault was over.

The last one is my favorite. vLLM records the time to the first word when the first word is sent. No word, no record. While the server was stuck, there was nothing to be slow.

Then I unfroze the engine. The old requests got their first words at last, and were recorded as very slow. The alert fired after the problem had ended.

## What did work

**Ask the server to do real work.** vLLM 0.35.0 has a second check, `/health_generate`. It makes the engine run the model. An alert on it fired after about a minute, even with no traffic at all.

**Compare what goes in with what comes out.** Requests were ending, because clients gave up after 30 seconds. But the count of generated tokens did not move. An alert on "requests end, no tokens" fired after 90 seconds. It needs only the metrics you already have.

I also sent far more traffic than one server could handle, with nothing broken. Neither alert fired. A busy server is slow, but it still makes tokens.

## Use the check, but look at its settings

With `/health_generate`, Kubernetes can take a stuck server out by itself. The settings matter a lot. With the example values from the vLLM guide it took 64 seconds. With shorter limits it took 7.

This stops the harm to users, but it does not fix the server. Something still has to restart it. You can let Kubernetes do that with the same check, but the vLLM guide advises against it, because the check also fails when the server is asleep on purpose. I would start with an alert and a person.

## Two things to check today

**Freeze one and watch.** In a test environment, send `SIGSTOP` to the engine process. See which of your alerts fires, and when.

**Look at how you count success.** If your success rate is based on the first-word records, requests that never got a word are not in it. A stuck server scores 100%. Count all the requests that came in.

## Limits

I froze a process on one laptop, with very small models and vLLM 0.35.0. A real GPU failure may look different. The alert rules, the recorded metrics and the tests are in [inference-outage-lab](https://github.com/YanpengQi7/inference-outage-lab/tree/main/slo).
