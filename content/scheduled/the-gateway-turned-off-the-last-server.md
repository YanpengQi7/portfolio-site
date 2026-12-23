---
title: My Gateway Turned Off the Last Working Server
subtitle: Two safety features, both sensible, both doing their job. Together they cut the service to a quarter.
date: 2027-01-12
readingTime: 5 min read
tags:
  - AI Infrastructure
  - Reliability
  - LLM Serving
featured: true
---

I had two LLM servers. I killed one. The other was healthy and working as hard as it could.

Then the gateway stopped using that one too.

## The setup

I ran two copies of [vLLM](https://github.com/vllm-project/vllm) behind a [LiteLLM](https://github.com/BerriAI/litellm) gateway, on my laptop, with a very small model. Two safety features were involved.

**The server protects itself.** vLLM can refuse new requests when it is full. It returns a 503 at once, instead of letting the queue grow. This is off by default, and I turned it on.

**The gateway protects users.** If more than half of the requests to a server fail, LiteLLM stops using that server for 5 seconds. This is on by default.

I like both. Refusing extra work keeps the accepted requests fast. In an earlier test with one server gone, 95% of answers started within 1 second with the limit. Without it, that was 6 to 11 seconds. And it makes sense to avoid a server that keeps failing.

## I guessed wrong first

I was worried about one thing. When a full server refuses work, the gateway sees errors. Would it think the server is broken?

I wrote down my guess that it would, and ran the test at 7 requests per second. I was wrong. Nothing bad happened.

So I read the gateway's code to find out why. The limit is 50%. At 7 requests per second, the server that was left refused only about 1 in 5. It never got close.

That gave me a better guess. At 14 requests per second, the server would have to refuse more than half. Then the gateway should turn it off.

## What happened at 14

I killed one server and counted answers for the next 18 seconds. The clients sent 252 requests in that time.

| Gateway | Answered | Longest time with no answer |
| --- | --- | --- |
| Default | 24 | 4.9 seconds |
| Same, but never stop using a server | 98 | under 1 second |

I ran each one twice and got the same counts both times.

It was the same server, with the same load. One gateway setting made a difference of 4 times.

With the default, the pattern repeated. The server answered a few requests and refused the rest. The gateway saw too many errors and turned it off for 5 seconds. For those 5 seconds, every user got an error while a healthy server sat there doing nothing. Then it came back, and it all started again.

## Neither one is wrong

This is why I find it interesting. There is no broken part to point at.

A 503 from a full server means "not now, I am busy". A 503 from a broken server means "do not come here". The gateway counts both the same way.

And the moment it goes wrong is the worst one: one server is already gone, and there is more traffic than usual. On a normal day, both features work well, and a normal test would pass.

## The easy fix has a cost

You can turn the gateway feature off. In my test that was much better. But then the gateway also keeps trying the dead server, and those requests can fail too.

I think a better rule is: never turn off the last server that still answers. LiteLLM already does this when a model has only one server. It does not do it when there are two and one is already out.

## What I would check

**Test safety features together.** Limits, timeouts, retries and cooldowns all change what the others see.

**Test above your real capacity.** At 7 requests per second, everything looked fine. The problem only showed at 14.

**Ask what happens to the last one.** Any system that removes unhealthy servers needs an answer for when only one is left.

## Limits

This was one gateway version (LiteLLM 1.114.2) on one laptop, where both servers shared a GPU. The exact numbers will be different on your system. The code and raw data are in [inference-outage-lab](https://github.com/YanpengQi7/inference-outage-lab).
