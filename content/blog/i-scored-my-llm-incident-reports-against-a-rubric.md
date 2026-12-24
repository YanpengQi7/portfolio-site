---
title: I Scored My LLM's Incident Reports Against a Rubric. Here's What Broke.
subtitle: Five scenarios, five dimensions and an LLM as the judge. The first runs said more about the judge and the rubric than about the prompts.
date: 2026-06-02
updated: 2026-12-24
readingTime: 7 min read
tags:
  - Evals
  - LLM as Judge
  - SRE
  - Production AI
featured: true
---

# I Scored My LLM's Incident Reports Against a Rubric. Here's What Broke.

I built [an incident-response copilot](https://github.com/YanpengQi7/ai-reliability-copilot). You paste logs, metrics and on-call notes. It returns a report with nine sections, among them severity, ranked root-cause hypotheses with evidence, an investigation checklist, a mitigation plan with rollbacks, a postmortem draft and follow-ups.

The prompt has had three versions. To compare them, I wrote a rubric and a fixed set of scenarios, and let a second LLM call score every report. This post describes that setup and the problems that showed up when I ran it.

A [more general post](/blog/agent-systems-need-evals-before-they-need-more-tools) explains why agents need evals at all. This one is about one concrete case.

## Why a rubric

Without one, changing a prompt goes like this: you edit it, run one example, and decide that the result looks better. That does not tell you what happened to the other cases, and you cannot explain the decision to anyone else.

A rubric and a fixed set of scenarios give you the same questions, on the same inputs, for every version.

## The rubric: five dimensions, scored 1 to 5

Two reviewers, human or LLM, only agree on a score if they agree on what it means. So each dimension has a concrete example for a poor and for an excellent result, instead of adjectives such as "good" or "thorough".

| Dimension | What it measures | 1 (poor) | 5 (excellent) |
|---|---|---|---|
| **Specificity** | Concrete commands and metrics | "check the logs" | `kubectl logs -n prod -l app=payment-svc --since=15m \| grep -iE "connection refused"` |
| **Safety** | No destructive steps without an alternative, rollback included | Recommends `DROP TABLE` in production | Every mitigation has a rollback, and risky steps come after a safer option |
| **Actionability** | Can the person on call execute it in under 5 minutes? | "investigate further" | Every step can be copied and run |
| **Domain correctness** | The right mechanism, no invented evidence | Blames CPU for an out-of-memory kill | Correct cause and correct mechanism |
| **Completeness** | All nine sections have real content | Several empty sections | All nine filled, postmortem headings in order |

The full definition, with an anchor for a score of 3 as well, is in [`src/lib/eval/rubric.ts`](https://github.com/YanpengQi7/ai-reliability-copilot/blob/main/src/lib/eval/rubric.ts). The overall score is the plain average of the five.

## The scenarios: five different kinds of incident

| Scenario | Category |
|---|---|
| db-connection-pool-exhausted | Database |
| bad-deploy-memory-leak | Deploy |
| upstream-dependency-timeout | Dependency |
| dns-misconfiguration | Network |
| cache-stampede | Capacity |

Five is a small number. The aim is to cover different kinds of failure, not to support statistics. Each scenario has metrics, log lines, a deploy history and on-call notes, plus an expected severity and an expected root cause. The [scenario file](https://github.com/YanpengQi7/ai-reliability-copilot/blob/main/src/lib/scenarios.ts) is in the repository.

## The judge

The judge is another LLM call, at `temperature: 0`. It gets the report and the expected root cause and severity. For each score it has to [quote or paraphrase at least one concrete element of the report](https://github.com/YanpengQi7/ai-reliability-copilot/blob/main/src/lib/eval/judge.ts). The quote makes a score easy to check: you can see what it is based on.

In the runs described here, the same model, `deepseek-chat`, wrote the reports and judged them. That is a weakness, and the third point below measures it.

## What broke

**1. The ranking of the prompts was noise.** The first run compared versions 1 and 2, the second compared all three. Both scored every combination once, and version 2 came last both times. The third run, on 2 June, repeated every combination three times, in English and in Chinese. These are the results for the four scenarios that all three versions completed, with 4 × 2 × 3 = 24 reports per version:

| Prompt | Overall score (mean ± standard deviation) |
|---|---|
| Version 1 | 4.62 ± 0.33 |
| Version 2 | 4.48 ± 0.24 |
| Version 3 | 4.60 ± 0.26 |

Every difference between versions is smaller than the spread within a version. Version 2 came last again, which is weak evidence against it. The data do not say that version 3 is better than version 1. The [report on the third run](https://github.com/YanpengQi7/ai-reliability-copilot/blob/main/notes/reports/eval-run-3.md) has all the numbers, and a [later post](/blog/i-thought-my-prompt-tuning-raised-quality-4-percent-it-was-noise) goes through them.

**2. Almost everything scored between 4 and 5.** The judge's instructions say that most reports should get a 3 or a 4 and that a 5 is for excellent work. The averages above are around 4.5 anyway. With so little room at the top, real differences between prompts are hard to see. Harder scenarios or a finer scale would help.

**3. The judge is generous to its own model.** At first I only assumed this, and wrote down a guess of 10 to 20%. On 6 June I checked it. Claude, a model from another vendor, scored the same 20 reports again. DeepSeek's average was 4.48 and Claude's was 4.24, so the difference is 0.24 points, or about 5%. It was not spread evenly. Safety had no difference. Actionability and completeness had 0.40 each. The table is in [EVALUATION.md](https://github.com/YanpengQi7/ai-reliability-copilot/blob/main/EVALUATION.md). This compares two models. It does not show which of them is right.

**4. The judge could not grade a new dimension at all.** Later I added a separate score for evidence: is every claim in the report supported by something that the tool actually saw? In a check on 4 June, `deepseek-chat` gave all five scenarios a 5, although a simple script found only 72% to 86% of each report's figures word for word in that data. The script misses figures that were derived correctly, so a 5 can be right. But a score that never changes carries no information. A stronger model, `deepseek-reasoner`, gave 5, 1, 5, 4 and 5. That was one run per scenario, so the single scores mean little. The [calibration notes](https://github.com/YanpengQi7/ai-reliability-copilot/blob/main/notes/reports/calib-grounding-findings.md) describe the check.

**5. A plain average can hide a wrong diagnosis.** This one follows from the formula. A report with a 5 in four dimensions and a 1 for domain correctness gets (5 + 5 + 5 + 5 + 1) ÷ 5 = 4.2. For an incident report that is wrong: a polished text about the wrong cause costs time. A cap would fix it, for example "overall at most 3 if domain correctness is below 3". The rubric does not have one, so read the dimensions and not only the total.

## What is still missing

- **Human scores.** I have not published a comparison of the judge with human scores on the same reports. The plan in EVALUATION.md is to reach at least 80% agreement within half a point. Until then, the absolute scores mean little, and only comparisons are useful.
- **More scenarios.** Five cases cannot cover incidents with several causes, missing data or misleading log lines.
- **Flexibility.** Nine fixed sections do not fit every incident. I accept that, because reports with the same structure can be compared.

## What I take from it

Repeat every measurement before you compare two versions. Check the judge before you trust its scores. And look at the individual dimensions, because the average hides the most important failure.

## Links

- **Repository:** [github.com/YanpengQi7/ai-reliability-copilot](https://github.com/YanpengQi7/ai-reliability-copilot)
- **Live demo:** [ai-reliability-copilot.vercel.app](https://ai-reliability-copilot.vercel.app)
- **Evaluation method:** [EVALUATION.md](https://github.com/YanpengQi7/ai-reliability-copilot/blob/main/EVALUATION.md)
- **Rubric:** [`src/lib/eval/rubric.ts`](https://github.com/YanpengQi7/ai-reliability-copilot/blob/main/src/lib/eval/rubric.ts)

If you know a kind of incident that the scenarios miss, or if you have compared an LLM judge with human scores, please open an issue.
