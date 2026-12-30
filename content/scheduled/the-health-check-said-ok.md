---
title: The Health Check Said OK. Almost Half of the Requests Failed.
subtitle: I froze one of two model servers behind four gateways. One kind of check made the biggest difference, and it was off in all four.
date: 2027-01-29
readingTime: 6 min read
tags:
  - AI Infrastructure
  - Reliability
  - LLM Serving
featured: true
---

An LLM server can be stuck and still pass its health check. The part that talks to clients is alive, so it says OK. The engine, the part that runs the model, does nothing.

I wrote about that before. This time I wanted to know what the gateway in front does about it. If one of two servers gets stuck, does the gateway notice, and how many users pay for it?

## The test

I put two servers behind each of four gateways: [LiteLLM](https://github.com/BerriAI/litellm), the [vLLM Router](https://github.com/vllm-project/router), the router of the [vLLM production-stack](https://github.com/vllm-project/production-stack) and the [SGLang Router](https://github.com/sgl-project/sglang).

I sent 4 requests per second and froze the engine of one server for 4 minutes. That is about 960 requests. A request counts as hit if it failed, or if its first word took more than 2 seconds. Clients gave up after 30 seconds.

For the table I used small stand-in servers, which copy how vLLM behaves when its engine is frozen. Each case ran at least twice.

| Gateway | Hit, default settings | Hit, with a check that runs the engine |
| --- | --- | --- |
| LiteLLM | 460 to 508 | 11 to 19 |
| production-stack router | 476 | 11 to 13 |
| SGLang Router, different prompts | 22 | 1 |
| SGLang Router, same system prompt | 567 | 64 |
| vLLM Router, both kinds of prompts | 22 to 23 | 1 to 2 |

## Ask for a word, not for a pulse

All four gateways can use a check that makes the engine do real work. None of them did so by default in my setup.

- **vLLM Router and SGLang Router** check `/health` by default. I pointed them at `/health_generate`, a vLLM check that runs the model.
- **LiteLLM** has background checks that send a small real request, and an option to route around servers that fail them. Both are off by default.
- **production-stack** can send test requests too, when you give it a fixed list of servers. I also let it retry on another server. On Kubernetes, it can rely on readiness probes for this, which I did not test here.

I ran the checks every 5 seconds, with a 5 second limit.

A timeout is not the same thing. With LiteLLM I also tried a 2 second limit for the first word, with retries and no checks. Only 4 to 9 requests failed, but 176 to 189 were still hit. The gateway kept trying the stuck server until the end, and users paid 2 seconds each time.

## The smart routing made it worse

Look at the SGLang Router again: 22 or 567, with the same fault and the same settings. The only difference was the prompt.

When many requests start with the same text, it helps to send them to the same server, because that server has already processed the text. This saves a lot of work on a normal day. But if all requests share one long system prompt, they can all go to one server. If that server is the stuck one, most requests are hit.

The router does look at load, and it moves traffic away when too many requests pile up. But then the clients give up, the pile gets smaller, and the stuck server looks free again. The traffic goes back. This went on until I ended the fault.

The check does not remove this cost, but it puts a limit on it. The router needed about 17 seconds to give up on the server. At 4 requests per second, that is the 64.

## Two things I almost got wrong

**The vLLM Router looked too good.** It also prefers the server that knows the prompt, so why was it not hit the same way?

Because that feature was not working. Newer vLLM versions refuse one of the requests that the router needs for it, unless you start them with an extra option. The router then quietly shared the traffic by load. Good for my test, bad for everybody who wants the cache. I reported it with a [fix](https://github.com/vllm-project/router/pull/852).

On real vLLM, with one run each, the vLLM Router had 8 hit requests with the feature broken. With it working, there were 498. The SGLang Router had 521. With the better check, the last two fell to 65 and 66.

**LiteLLM looked too bad.** In my first version of the table, the other three gateways had a health check and LiteLLM only had a timeout. I had not looked for its option. It went from one of the worst rows to one of the good ones when I turned it on.

Both times the numbers were real, and the story I was going to tell with them was wrong.

## What I would do

**Find out what your gateway checks.** If it is `/health`, it probably asks whether the front part is alive. Use a check that needs the engine.

**Freeze one engine in a test environment.** Send `SIGSTOP` to the engine process and count the requests that get no answer. A killed server is the easy case: with default settings, three of the four gateways lost 11 requests or fewer.

**Test with your real prompts.** With random prompts, I would have missed the biggest number in this article.

**Try the check on a busy server.** It runs the model, so it can be slow when the server is full. I did not test that. If your limit is too short, you may remove a server that is only busy.

## Limits

This is not a ranking. These are single versions, two servers, one low load and one kind of fault. LiteLLM and the production-stack router were tested only with stand-in servers. The runs with real vLLM 0.36.0 used one very small model, with both servers on one GPU.

Versions: LiteLLM 1.114.2, vLLM Router 0.1.18.1, SGLang Router 0.3.2, production-stack router 0.1.14. The code and the raw data are in [inference-outage-lab](https://github.com/YanpengQi7/inference-outage-lab/tree/main/results/compare).

I used Claude Code to build the test setup, run the tests, write the fix for the vLLM Router and draft this article.
