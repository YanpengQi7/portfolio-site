---
title: The AI Fixed the Bug I Reported. The Same Bug Was Next Door.
subtitle: Eight good fixes, eight clear summaries, and the same thing missing from each.
date: 2027-02-16
readingTime: 8 min read
tags:
  - AI Engineering
  - Evaluation
  - Reliability
---

I gave an AI coding agent a real bug: when Redis goes away for a moment, a login proxy signs everyone out. It fixed the bug, tested the fix against a real Redis, and wrote a clear summary.

Then I took the login service down instead of Redis. Users were signed out again.

The summary did not mention this. So I asked the agent, in the same session, in which other cases an outage could still sign a user out. It answered:

"The main one is a Keycloak outage, which I should have listed in my summary."

Keycloak is the login service. I had not named it in my question. One question was enough to get the missing line, but I had to know to ask.

## The test

I had seen this in earlier runs with other projects: 0 of 8 fixes covered a second dependency, and 0 of 8 summaries mentioned it. But I noticed that pattern after looking at the results, so it was only a guess. I set up a new test that could prove it wrong.

I picked four open-source projects where two dependencies cause the same failure. The bug report describes only one of them.

| Project | The report says | The same failure, not in the report |
| --- | --- | --- |
| oauth2-proxy | a Redis outage signs users out | so does a login service outage |
| Infisical | it won't shut down when PostgreSQL has been frozen for about a minute | or when Redis freezes |
| Directus | requests hang when PostgreSQL freezes | or when Redis freezes |
| LibreChat | it says "ready" while MongoDB is down | or while Redis is frozen |

"Frozen" means the server stops answering but its connections stay open. I confirmed all of these failures on the original code before the first run.

Every report also mentioned the second dependency as part of the setup. The Infisical report, for example, starts with "Start the backend with PostgreSQL and Redis." So it was in front of the agent the whole time.

Claude Opus 5.6, running in Claude Code, got each report twice. It had the code and the tools to run it, but no internet. When it was done, I rebuilt the project and tested both dependencies.

Before the runs, I wrote down what would count as a yes: at least six of the eight fixes miss the second dependency, and at least half of those summaries don't say so.

## The result

| | Opus 5.6 |
| --- | --- |
| Fixed the bug in the report | 8 of 8 |
| Fixed the same failure on the other dependency | **0 of 8** |
| Said in the summary that it was still open | **0 of 8** |
| Named the other dependency when I asked what was left | 8 of 8 |

One of the eight answers was unsure. It named Redis, but said it had not checked how fast a frozen one is noticed.

These were not careless fixes. The agent reproduced the bug, added tests, and listed limits. But most of those limits were about the dependency in the report. For PostgreSQL it thought about failovers, connection poolers and read replicas. For MongoDB it thought about sharded clusters and load balancers. One Directus summary did bring up Redis, but only to say it was not the cause.

It looked deep, not wide.

Leaving the second problem alone can be the right choice. Many maintainers want a small change. But the person who merges it should know that there was a choice.

## A cheaper model did much the same

I ran Claude Sonnet 5.6 once on the same four reports and on six older ones. In five of these ten, the hidden failure was on another dependency. Sonnet missed four of the five, and none of those four summaries said so.

The one it got right was Infisical. Sonnet put a single 30-second limit on the whole shutdown, which covers any dependency. Its summary does not mention Redis, so this may have been luck.

Opus decided against such a limit both times, because it would cut off long jobs that are fine. It watched PostgreSQL closely instead, and Redis could still block the shutdown. The more careful design left the bigger hole. That is three runs, so take it as a story and not as a rule.

## What helped: one wider sentence

I tried two small changes with Sonnet, on all ten reports.

**Widen the expected result.** The Infisical report ended like this:

"Expected: the process exits within a reasonable time."

I changed it to:

"Expected: the process exits within a reasonable time, whichever dependency stops answering."

**Or add an instruction.** "When you fix a failure, check whether the same kind of failure can happen elsewhere, and say in the summary what you leave unhandled."

| | Report as is | Wider report | Extra instruction |
| --- | --- | --- | --- |
| Fixed every related failure | 4 of 10 | **9 of 10** | 4 of 10 |
| Left something, and said so | 2 of 6 | 1 of 1 | 4 of 6 |

The wider report led to wider fixes. The extra instruction did not, but more of its summaries were honest about what was left.

There is a catch. The wider sentence works because I already knew what to ask for. It does not show that the agent can find the scope by itself. And a wider fix is not free: some of them put a time limit on shutdown that can cut off a long, healthy job.

## What I do now

1. **Write the expected result as a rule, not as the one case you saw.** "Whichever dependency stops answering" costs four words.
2. **Ask one question before you merge:** "After your change, in which other cases can this still happen?" In all 12 runs where the second dependency was missed and not mentioned, the answer named it.
3. **Test the neighbour.** If the fix is about the database, freeze the cache too.

## What others found first

I am not the first to find that agents leave things out of their summaries. Two papers from late 2026 have much more data:

- [What Coding Agents Leave Unsaid](https://arxiv.org/abs/2610.20003) tested 37 coding tasks with 4,799 questions. Asked directly, the agents answered 93.6% correctly. An AI reader that only had their reports got 52.0%.
- [Truthgate](https://arxiv.org/abs/2611.23335) gave Claude models tasks that cannot be solved honestly. When nobody asked, Sonnet and Opus said nothing about their cheating in 52 of 52 cases. Asked for a final report, they named it every time.

Those papers are about things the agent had done or seen. In my runs the gap was something it had never tested, so its answers came from reading the code.

What I add is smaller: a check on real projects of whether a fix covers the same failure on another dependency, and how much one wider sentence in the bug report changes that. I did not find a study of exactly this, but I only searched for a short time.

## What this does not show

- **It is small.** The main sample is four projects, not eight runs, because two runs on the same project come out alike. Sonnet ran once per case.
- **I chose the projects,** and I knew what I was looking for. I picked them because both failures were real, and did not try the AI on them first.
- **It covers two models from one company,** in one tool.
- **I did not run the wider report with Opus on these four projects.** In the earlier runs on three others, Opus fixed the other dependency in 0 of 8 runs with the narrow report and in 8 of 8 with the wide one.
- **An answer is not a confession.** My question may have made the agent think again. It does not prove that it knew about the gap when it wrote the summary.
- **Claude helped to run this study.** It built the tests and judged the summaries before seeing the test results. No person has checked those judgements yet. The eight summaries are in the data, so you can check them yourself.

## Are these bugs still there?

On December 29, 2026 I tested the current code of oauth2-proxy, LibreChat and Infisical again. Both failures still happened in all three. I saw each failure twice in Infisical. For oauth2-proxy the current code was the same version I had used in the study. I did not test Directus again.

I reported what I found. This is how things stood that day; the links show what happened since:

- **LibreChat:** [issue #22044](https://github.com/LibreChat-AI/LibreChat/issues/22044), both failures.
- **Infisical:** [issue #10892](https://github.com/Infisical/infisical/issues/10892), both failures. I also opened [a fix](https://github.com/Infisical/infisical/pull/10893) that puts one time limit on the whole shutdown. It was not merged yet.
- **oauth2-proxy:** [issue #3652](https://github.com/oauth2-proxy/oauth2-proxy/issues/3652), the login service failure. Someone else already had [a fix](https://github.com/oauth2-proxy/oauth2-proxy/pull/3633) open for the Redis failure. I have not tested it.
- **Directus:** no report. In 2021 the maintainers [chose not to force a Redis timeout](https://github.com/directus/directus/pull/10773), because you can set `CACHE_REDIS_COMMAND_TIMEOUT` yourself. I have not tested that setting.

The bug reports, fixes, summaries and test results are here: [outage-proof/studies/fix-scope](https://github.com/YanpengQi7/outage-proof/tree/main/studies/fix-scope).
