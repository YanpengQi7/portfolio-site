---
title: AI Code Review in CI Needs Scopes, Rubrics, and Escalation
subtitle: A bot that comments on everything gets ignored. Narrow scopes, written criteria and a posting threshold keep the useful findings visible.
date: 2026-04-23
updated: 2026-12-24
readingTime: 5 min read
tags:
  - CI/CD
  - Code Review
  - LLM Systems
featured: false
---

# AI Code Review in CI Needs Scopes, Rubrics, and Escalation

The main risk of an AI reviewer is noise. If most of its comments say "consider adding a comment here", people stop reading them. Then a real finding, such as an SQL injection in a new endpoint, gets skipped along with the rest.

Static analysis tools had this problem first. Google's book on software engineering describes how its Tricorder platform handles it. An issue counts as an [effective false positive](https://abseil.io/resources/swe-book/html/ch20.html) if developers took no positive action after seeing it. New checks must stay below 10% of those, and an analyzer with too many "Not useful" clicks can be switched off. An AI reviewer deserves the same standard.

This post describes a design that aims for it: one narrow scope per prompt, a written rubric, a threshold for posting, and a log of what people did with each finding.

## Limit the scope before you improve the prompt

Asking a model to review a diff "for quality" invites comments on everything. Ask for one named class of issue at a time. Four scopes that can run separately, each with its own prompt:

- **Security.** New authentication code, secret handling, input validation before privileged operations, anything that builds an SQL query.
- **Concurrency and error handling.** Async code, retries, transaction boundaries. These bugs often pass CI and show up under load.
- **API contracts.** Renamed fields, changed response shapes, removed endpoints. The author of the diff may not know every consumer.
- **Operability.** Logs that could leak a secret, wrong log levels, error messages that do not help the person on call.

Each prompt says what it looks for and what it does not cover. Style is not on the list. Linters and human reviewers handle it.

```ts
type ReviewScope = 'security' | 'concurrency' | 'api-contract' | 'operability'

type Finding = {
  scope: ReviewScope
  severity: 'block' | 'warn' | 'note'
  location: { file: string; line: number }
  evidence: string  // exact code that triggered the finding
  why: string       // why it matters in this scope
  confidence: number // 0-1, see below
}
```

The structure matters because CI acts on it. A security finding with severity `block` can fail the build. An operability finding with severity `note` can go into a collapsed summary. Free text does not allow that.

## Write down what counts as a finding

Without criteria, two runs on the same diff can report different things. A rubric turns the scope into concrete questions. Here is an example for the security scope:

```ts
const securityRubric = {
  // Each item is a concrete question with a concrete failure mode.
  unvalidated_input_to_privileged_op: {
    question: 'Does this diff pass user-controlled input into a privileged operation without validation?',
    privileged_ops: ['raw SQL', 'shell exec', 'eval', 'file path construction', 'auth decisions'],
    not_a_finding: 'input is validated upstream and the diff preserves that validation',
  },
  weakened_auth_or_isolation: {
    question: 'Does this diff weaken an existing authz check, tenant isolation, or secret handling?',
    require_evidence: 'cite the prior check being weakened',
    not_a_finding: 'the check is moved to a different layer that still enforces it',
  },
}
```

The `not_a_finding` field deals with a predictable kind of false positive. The model recognizes the shape of an unsafe pattern, but the code is safe because of a check somewhere else. Naming the safe variant tells the model to look for that check first.

## Decide what gets posted

Every finding carries a confidence value. A number that a model reports about itself is not a probability. It becomes useful once you have compared it with what reviewers decided.

A second pass helps. Give an independent model call only the finding and the cited code, and ask: does this evidence support this finding? Findings that fail are not posted.

The rest is a routing decision:

| Confidence after the second pass | Where the finding goes |
|---|---|
| High | A comment on the exact line. It may block the merge. |
| Medium | A non-blocking note in one summary comment |
| Low | A periodic digest, outside the pull request |

Take the boundaries from your own log. Start strict and post little. Then lower the threshold for a scope while people keep accepting its findings. The digest matters because it shows what the threshold hides.

## A person decides

The AI reviewer is one input to the review. The engineer who knows the code makes the decision, and the comment should make that quick:

- It names the file and line, quotes the code, and gives a reason. The reviewer can accept it, dismiss it, or pass it to a specialist.
- The reason is mandatory. "Possible SQL injection" is not enough. "Line 42 concatenates `req.body.name` into a raw query" can be checked in seconds.
- Dismissing a finding asks for a short reason. Those reasons are the best input for the next version of the prompt.
- No comments about style, and no generic "tests should be added".

## What to log

The first version will be wrong in ways that you cannot predict. The log shows which ways:

- Scope, prompt version and model version for each finding.
- Both confidence values, before and after the second pass.
- The outcome: accepted, dismissed, dismissed as noise, or escalated.
- The time between the comment and the outcome.

This gives each scope an acceptance rate. If a scope posts a lot and little is accepted, narrow it. If it posts little and most is accepted, it can probably be wider. If the acceptance rate drops over time, check whether the code base or its conventions changed while the prompt stayed the same.

## Where to start

Pick the one or two scopes where your code base has had real problems. Write a rubric with specific failure modes. Post only findings that pass the second check. Log every outcome.

The goal is not to replace code review. It is to take over part of the search for predictable risks, so that reviewers have more time for design and judgment.
