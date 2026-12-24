---
title: Agent Systems Need Evals Before They Need More Tools
subtitle: Every tool adds a step that can fail. An eval shows which step is failing now.
date: 2026-04-23
updated: 2026-12-24
readingTime: 5 min read
tags:
  - Agents
  - Evals
  - Production AI
featured: true
---

# Agent Systems Need Evals Before They Need More Tools

When an agent gives bad answers, a common reaction is to add something: web search, memory, a planning loop, a self-critique pass. Each addition is one more step that can fail. If nobody has measured which step fails today, nobody can tell whether the addition helped.

This post explains why agents are hard to debug without evals, what a small eval suite contains, and what to check before adding a tool.

## Errors multiply across steps

A single LLM call has one place to be wrong. An agent has one in every step.

Take an agent with four steps: retrieve, plan, act, summarize. Assume that the steps fail independently and that one wrong step makes the answer wrong. If each step is right 90% of the time, the whole run is right 0.9⁴ ≈ 66% of the time. At 95% per step it is 0.95⁴ ≈ 81%. A fifth step that is also right 90% of the time brings the first figure down to 0.9⁵ ≈ 59%.

Real steps are not fully independent, so this is an illustration and not a prediction. The direction still holds: more steps need better steps.

The final answer often hides the step that failed. The last step writes fluent text about whatever it was given, even when it was given the wrong document. That is why the steps in between need their own scores.

## What a small eval suite contains

**Scenarios.** Anthropic's guide to agent evals says that [20 to 50 simple tasks drawn from real failures](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) are a good start. The mix matters. An incident-analysis agent, for example, could have five database scenarios, five network scenarios, five authentication scenarios, five inputs in an odd format, and five cases that are known to be hard. A set with only easy cases can catch a regression, but it cannot show where the agent is weak.

**A rubric with anchors.** "Rate this from 1 to 5" means something different to every grader. Write down what a 1 looks like and what a 5 looks like for each dimension. For "specificity", a 1 could be "check the logs" and a 5 could be a command with the right flags that can be pasted into a terminal. The [post about my incident-report rubric](/blog/i-scored-my-llm-incident-reports-against-a-rubric) shows a complete example.

**Scores per step.** Did retrieval return the right document? Did the planner pick the right tool? Did the last step use the evidence it was given? If the only result is "good answer" or "bad answer", it does not tell you where to look.

Use the outcome to decide pass or fail. The same guide says that it is [often better to grade what the agent produced, not the path it took](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents), because a fixed sequence of steps is too brittle as a test. Step scores have a different job. They locate the failure.

## What happens when the tool comes first

Here is a hypothetical case. An agent answers some questions wrongly because retrieval returns an outdated version of a document. The team does not know that. It adds a web-search step.

- The few examples that people looked at may improve.
- Other inputs may get worse, and nobody is checking them.
- Each request now makes more model calls, so latency and cost go up.
- The outdated document is still in the index.
- The next wrong answer has one more step to search through.

With an eval, the order is different. The team writes 25 scenarios and scores the current agent. The failures cluster in retrieval, on one class of questions. The team removes the outdated document and runs the same scenarios again. The scores show whether the fix worked and whether anything else changed.

## How to read the scores

**Look at the dimensions, not only the average.** Say two systems both average 3.4 over two dimensions. The first has 4.2 for specificity and 2.6 for correctness. It is precise and often wrong. The second has 2.1 for specificity and 4.7 for correctness. It is right and too vague to act on. They need different fixes, and the average hides that.

**Do not trust an LLM judge blindly.** The [MT-Bench paper](https://arxiv.org/abs/2306.05685) describes position, verbosity and self-enhancement biases in LLM judges. A long and well-organized wrong answer can score too high. One guard is a cap: if correctness is below 3, the overall score cannot be above 3. Another is to have people score a sample and compare.

**Repeat each scenario.** Model outputs vary between runs. If you run every scenario once, a difference between two versions can be chance. Run each one several times and report the spread next to the mean.

## Production shows the cases you missed

An offline suite catches regressions on cases you already know. It cannot contain a failure that nobody has thought of.

A simple loop covers that:

- Sample real sessions, with personal data removed, into a review queue.
- Score them with the same rubric, on a fixed schedule.
- When a new kind of failure appears, add it to the suite as a scenario.

The suite grows over time. That is expected.

## Before adding a tool

1. Write about 20 scenarios for the current system.
2. Score them, per step.
3. Find out where the failures are.
4. Add the tool only if a missing capability is the cause.
5. Run the same scenarios again and compare.

If the answer to step 3 is "we don't know, it is just wrong sometimes", start there. A new tool in a system without measurements makes the next failure harder to find.
