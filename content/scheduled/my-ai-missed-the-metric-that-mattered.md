---
title: My AI On-Call Assistant Missed the One Metric That Mattered
subtitle: I tested it on real failures. The model was fine. My code had thrown the evidence away.
date: 2027-01-05
readingTime: 5 min read
tags:
  - AI Engineering
  - Evaluation
  - SRE
featured: true
---

I built an assistant that reads metrics and says what is wrong with a service. Then I broke a real LLM server in different ways and checked its answers.

It got one case wrong that it should have got right. The reason was in my code.

## The test

The hardest fault is a stuck engine. [vLLM](https://github.com/vllm-project/vllm) has one part that talks to clients and one part, the engine, that runs the model. If the engine freezes, the first part keeps saying that all is well.

I recorded the metrics of a real server during ten runs and played them back through Prometheus. The assistant, using Claude, got the same message each time: users say replies are slow or never arrive. It did not know what I had broken.

I gave it three sets of metrics:

- **API metrics:** health check, queue length, response codes, time to first token.
- **Better API metrics:** the same, but counting only chat requests.
- **Engine metrics:** also tokens per second, and a check that the engine itself has to answer.

## A result I almost published

In my first five cases, the plain API metrics missed one stuck engine, 0 out of 3. Counting only chat requests fixed it, 3 out of 3.

"One query fixes your AI" is a nice headline. But I had added that query after seeing the failure. So I wrote down six new cases with their answers, committed them, and only then ran them.

| Engine stuck | API metrics | Better API metrics | Engine metrics |
| --- | --- | --- | --- |
| First case | 0 of 3 | 3 of 3 | 3 of 3 |
| New: no traffic | 0 of 3 | **0 of 3** | 3 of 3 |
| New: stuck for only 35 seconds | 0 of 3 | **0 of 3** | **1 of 3** |

The better query failed both. It only works when there is traffic, and when the fault is older than the time window of the query.

## The 1 of 3

The last cell made no sense. The engine metrics include the check that the engine must answer, and that check was failing. The answer was right there. Why did the assistant miss it?

Because it never saw it.

My code limits how much text one read may return. To save space, it shortens metrics that did not change and shows the rest in full. But this server had no older data to compare with. So every metric counted as changed, all nine were written in full, and they did not fit. The code kept the first six and dropped the last three.

The failing check was number nine.

The output did say that three records were left out. In two of three runs, the assistant did not find them.

**This can happen to any service that is new and has many metrics.** All my unit tests passed, because none of them had that combination.

The fix is small: shorten the metrics that do not fit, never drop them. After it, the engine metrics gave the right first answer in all 33 runs. The 35 second case led to the fix, so for that one it proves only that the fix works.

## What I would do again

**Look at what the model saw before you blame the model.** A better prompt or a bigger model would not have fixed this. The evidence was gone before the model started.

**Write down the answers before you run the test.** It took a few minutes and stopped me from publishing something false.

**Check that your server can do its job, not only that it answers.** For vLLM, that is `/health_generate`. No API metric could replace it.

One more thing I liked: when the assistant was wrong, it always said that the evidence was not enough. It never gave a wrong cause as a sure one.

## Limits

This is a small test: eleven cases, a small model on a Mac, and a frozen process instead of a real GPU fault. The answers were sorted into right and wrong by Claude too, and no other person has checked that.

Everything is public: the [report and all answers](https://github.com/YanpengQi7/ai-reliability-copilot/blob/main/notes/reports/vllm-fault-eval.md), and the [recordings](https://github.com/YanpengQi7/inference-outage-lab/tree/main/slo/recorded).
