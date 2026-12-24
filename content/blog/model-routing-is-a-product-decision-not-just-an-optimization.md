---
title: Model Routing Is a Product Decision, Not Just an Optimization
subtitle: The router is easy to build. Deciding which calls need the best model is the work.
date: 2026-04-23
updated: 2026-12-24
readingTime: 5 min read
tags:
  - Model Routing
  - AI Product
  - Cost Engineering
featured: true
---

# Model Routing Is a Product Decision, Not Just an Optimization

Model routing means that different calls in a product go to different models. The topic usually comes up because of the bill. Cost is a good reason to start, but it does not tell you which calls can use a cheaper model.

That depends on what each call does for the user, and on what happens when it is wrong. Those are product questions. The saving follows from the answers.

## A worked example

Say a research assistant makes seven model calls per session, and all of them use a frontier model. Let the whole session cost 100 units. Assume that a mid-tier model costs a third as much for the same call, and a small model a tenth.

| Step | Cost, all frontier | Routed to | Cost after routing |
|---|---:|---|---:|
| Classify the intent | 10 | small | 1 |
| Rewrite the query | 10 | small | 1 |
| Rerank results (2 calls) | 20 | small | 2 |
| Write the answer | 40 | frontier | 40 |
| Critique the answer | 15 | mid | 5 |
| Suggest a next step | 5 | small | 0.5 |
| **Total** | **100** | | **49.5** |

All of these numbers are assumptions. Put in your own token counts and prices. The pattern is what matters: the cost falls by about half, and the step that the user reads still uses the best model. Its share of the cost goes from 40% to 81%.

The table says nothing about quality. That needs an eval for each step that changed, with the same inputs before and after.

Published results show that large savings are possible. The authors of [RouteLLM](https://arxiv.org/abs/2406.18665) report that their routers cut costs by more than two times in some cases without lower response quality on their benchmarks. Your own result depends on your calls.

<figure class="my-10">
<svg viewBox="0 0 720 240" xmlns="http://www.w3.org/2000/svg" class="w-full rounded-xl border border-white/10 bg-white/[0.02]">
  <g font-family="ui-sans-serif, system-ui" fill="#cbd5e1" font-size="11">
    <text x="360" y="28" text-anchor="middle" font-size="13" fill="#e2e8f0" font-weight="600">Choose the tier by the kind of task</text>
    <g transform="translate(40,60)">
      <rect width="190" height="140" rx="12" fill="oklch(0.7 0.16 160 / 12%)" stroke="oklch(0.7 0.16 160 / 50%)"/>
      <text x="95" y="26" text-anchor="middle" font-size="13" fill="#e2e8f0" font-weight="600">Small tier</text>
      <text x="95" y="46" text-anchor="middle">classify · extract · rewrite</text>
      <text x="95" y="64" text-anchor="middle" fill="#94a3b8">can be checked in code</text>
      <text x="95" y="82" text-anchor="middle" fill="#94a3b8">user never sees raw output</text>
      <text x="95" y="112" text-anchor="middle" font-size="12" fill="oklch(0.8 0.16 160)">lowest cost per call</text>
    </g>
    <g transform="translate(265,60)">
      <rect width="190" height="140" rx="12" fill="oklch(0.65 0.16 280 / 12%)" stroke="oklch(0.65 0.16 280 / 50%)"/>
      <text x="95" y="26" text-anchor="middle" font-size="13" fill="#e2e8f0" font-weight="600">Mid tier</text>
      <text x="95" y="46" text-anchor="middle">critique · planning</text>
      <text x="95" y="64" text-anchor="middle" fill="#94a3b8">needs some reasoning</text>
      <text x="95" y="82" text-anchor="middle" fill="#94a3b8">used inside the pipeline</text>
      <text x="95" y="112" text-anchor="middle" font-size="12" fill="oklch(0.78 0.16 280)">medium cost per call</text>
    </g>
    <g transform="translate(490,60)">
      <rect width="190" height="140" rx="12" fill="oklch(0.72 0.18 30 / 12%)" stroke="oklch(0.72 0.18 30 / 50%)"/>
      <text x="95" y="26" text-anchor="middle" font-size="13" fill="#e2e8f0" font-weight="600">Frontier tier</text>
      <text x="95" y="46" text-anchor="middle">synthesis · final answer</text>
      <text x="95" y="64" text-anchor="middle" fill="#94a3b8">user reads it, hard to verify</text>
      <text x="95" y="82" text-anchor="middle" fill="#94a3b8">later steps build on it</text>
      <text x="95" y="112" text-anchor="middle" font-size="12" fill="oklch(0.8 0.18 30)">highest cost per call</text>
    </g>
    <text x="360" y="222" text-anchor="middle" fill="#64748b" font-size="10">A starting point. An eval per task decides where a call really belongs.</text>
  </g>
</svg>
</figure>

## Ask what catches the error

For each call, ask: *if this call is wrong, what catches it?*

If the next step validates the format, or a rule in code checks the result, or a failed check triggers a retry on a better model, a small model is a reasonable choice. The error stays inside the pipeline.

If the user is the first one who can notice the error, use the better model, or add a check before the output is shown.

The risky case is in between: a small model writes something plausible but wrong, the pipeline accepts it, and the error shows up much later. Then someone has to trace it back through several steps. When you move a call to a smaller model, look for this case first.

## Tag calls by task

Give every model call a tag that names its job. Routing then becomes a lookup table:

```ts
type CallTag =
  | 'classify-intent'
  | 'rewrite-query'
  | 'rerank-candidates'
  | 'synthesize-answer'
  | 'critique-draft'
  | 'extract-structured'

// Example values
const route: Record<CallTag, { model: string; maxTokens: number; tempCap: number }> = {
  'classify-intent':     { model: 'haiku',  maxTokens: 64,  tempCap: 0 },
  'rewrite-query':       { model: 'haiku',  maxTokens: 128, tempCap: 0.2 },
  'rerank-candidates':   { model: 'haiku',  maxTokens: 256, tempCap: 0 },
  'synthesize-answer':   { model: 'opus',   maxTokens: 1500, tempCap: 0.4 },
  'critique-draft':      { model: 'sonnet', maxTokens: 600, tempCap: 0.2 },
  'extract-structured':  { model: 'haiku',  maxTokens: 400, tempCap: 0 },
}
```

Every tag has one documented choice. A change to `synthesize-answer` is visible as a product change and can be reviewed as one.

The alternative is to route by the input, with rules on prompt length or a learned classifier. RouteLLM is an example of the learned kind. It can find savings within one task, because some questions are easier than others. It is also one more model to evaluate and keep up to date. I would start with tags, since they follow from what the code asks for, and add input-based routing only for a tag with enough volume to justify it.

## Measure whether the choice was right

A log that says "called the small model" does not tell you whether that was a good idea. Four numbers per tag do:

- **Cost per session.**
- **Eval score**, with a rubric for that task. A classification and a written answer need different criteria.
- **Fallback rate.** How often did the output fail its check and go to a better model?
- **Correction rate.** For output that users see, how often did a person change or reject it?

The fallback rate is a useful early warning. If it rises after a release, either the inputs changed or the prompt did. You can see that before users complain.

## "Just use the best model everywhere"

The argument is that engineering time costs more than tokens. For a product with one or two calls per action, that is often right.

With more calls it gets weaker. Costs add up per call, and so does latency when the calls run one after the other. Moving the short internal steps to a faster model leaves more of the time budget for the answer that the user is waiting for.

## Summary

List the calls in your product. For each one, write down what it does for the user and what catches its errors. Choose the model from that, tag the call, and measure. Even if you end up with a single model, you will know why each step exists.
