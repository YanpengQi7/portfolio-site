---
title: Config-Driven Systems Scale Teams Better Than Hard-Coded Flows
subtitle: If every new variant of a flow needs a code change, the platform team becomes the queue. What to move into config, what to keep in code, and how to check it.
date: 2026-04-23
updated: 2026-12-24
readingTime: 6 min read
tags:
  - System Design
  - Config-Driven Design
  - Platform Engineering
featured: false
---

# Config-Driven Systems Scale Teams Better Than Hard-Coded Flows

Say a product has an onboarding flow in several regions. Each region needs slightly different steps, other documents and another provider for identity checks. If the regions are hard-coded, a new region means changes in several services, a review for each of them, and a wait for the next release. The work is not difficult. There is just a lot of it, and only engineers can do it.

A config-driven design moves the parts that vary into data: the order of the steps, the provider, the required documents. The parts that need engineering judgment stay in code: the engine that runs the flow, the validation, the handling of failures. A new region then becomes a config change, a check and a smoke test.

This post is about where to draw that line, and what has to exist before a config change is safe.

## When config is the right tool

Config works when there are many variants of the same kind of thing. Onboarding flows that all go through request, verify, review and activate, with different steps per market. Pricing rules that all combine tier, feature and region. Notification rules that all match on event type, audience and channel.

When the structure is stable, you can model it once in code, validate it, and keep the variants as data. A new variant is a new row.

It does not work when the structure is still unknown. "Let's put it in config so that it stays flexible" often means that nobody can describe the next variant yet. A useful test: *can you describe the next three variants without changing the schema?* If yes, use config. If not, write the next variants in code until the pattern is clear.

## What belongs in config and what stays in code

- **Config holds the variants.** Which steps in which order, which provider, which fields are required for which document, which feature flag controls which path. These are changes that a product or operations person could propose, with a review.
- **Code holds the engine.** The state machine that runs the steps, retries, permission checks, the audit log, and the decision about what happens when the config is wrong.

The line gets lost when config gains conditions, loops and arithmetic. Google's SRE workbook lists this as the first pitfall of configuration systems: [programming language features creep in, and the result is a complex language that nobody designed](https://sre.google/workbook/configuration-specifics/).

A simple rule prevents most of it: config is data, not behavior. The same behavior with other inputs is a config change. New behavior is a code change.

```ts
// Config: declarative, validated, owned by the product team.
type RouteRule = {
  id: string
  productType: 'savings' | 'checking' | 'loan'
  region: 'us' | 'eu' | 'sg' | 'br'
  nextStep: 'overview' | 'eligibility' | 'checkout'
  requires?: string[] // feature flags that must be on
}

// Code: the engine that decides which rule applies, owned by the platform team.
function resolveNextStep(rules: RouteRule[], ctx: { productType: string; region: string; flags: string[] }) {
  const matched = rules.find(r =>
    r.productType === ctx.productType &&
    r.region === ctx.region &&
    (r.requires ?? []).every(f => ctx.flags.includes(f))
  )
  if (!matched) throw new ConfigGapError(ctx) // explicit failure, no silent default
  return { ruleId: matched.id, nextStep: matched.nextStep }
}
```

Two details matter here. `ConfigGapError` makes a missing rule visible. A silent default would hide it. And `find` returns the first match, so the order of the rules has a meaning. If two rules can match the same input, validation should reject them or require an explicit priority.

## Validate before the change is live

Config lets people change production quickly, so it also lets them break it quickly. The SRE workbook says that [configuration changes tend to dominate the root causes of outages in a system over time](https://sre.google/workbook/configuration-specifics/), and that checking the syntax alone finds few bugs.

Three checks cover most of the risk:

- **Schema and references, in the pull request.** Types, allowed values, required fields. Also references: does the provider that this rule names exist?
- **Compatibility.** If you remove a rule, which sessions still depend on it? If you change the order of steps, what happens to users who are in the middle of the flow?
- **A dry run on recorded traffic.** Resolve recent requests with the old and the new config and compare the results. The difference shows what the change does before any user sees it.

Then [roll the change out gradually and keep the rollback simple](https://sre.google/workbook/configuration-design/), as you would for code. Without these steps, config only moves bugs from code review to production.

## Make the system explain its decision

The other common problem is that nobody can say why a request got a certain result. Several rules looked right. Which one was used, and why not the others?

Return enough information to answer that later:

```ts
return {
  matchedRuleId: matched.id,
  nextStep: matched.nextStep,
  reason: `matched product=${ctx.productType} region=${ctx.region} flags=[${ctx.flags.join(',')}]`,
  rejected: rejectedRules.map(r => ({ id: r.id, missedOn: diffOf(r, ctx) })),
}
```

When a user ends up in an unexpected step, the log line shows which rule was used and which condition the other rules failed. Nobody has to work through the rules by hand.

## Why this helps teams

The main benefit is not performance or elegance. Routine changes leave the engineering queue.

"Launch in a new region" becomes a defined path: edit the config, run the checks, look at the dry run, release. Engineers are needed when the structure itself changes, for example for a new kind of step or a new rule that must always hold.

This only works if people trust the config layer enough to use it without asking an engineer each time. The validation and the explanations are what create that trust.

## When not to do it

Do not use config to postpone a decision about the domain. If nobody can write down the schema and explain it in one paragraph, build the next two variants in code. Look at what stayed the same and what changed. Then extract the config.

In short: the engine in code, the variants in config, and validation between them and production.
