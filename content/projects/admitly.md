---
title: Admitly
subtitle: AI-Powered Graduate Admission Copilot
slug: admitly
tech: [Next.js, Claude, RAG, pgvector, Multi-Agent, Supabase, TypeScript]
status: In Development
year: 2025
featured: true
demoUrl: https://admitly-smoky.vercel.app/
---

# Admitly — AI-Powered Graduate Admission Copilot

## What it is
An AI-native platform for Chinese students applying to US graduate programs. The application process is information-dense and highly personal — exactly what LLMs excel at, given the right context architecture.

## At a glance
- **16 task-tagged AI operations** across 4 agent pipelines
- **Deep Research agent** with a budget of up to 12 steps
- **5-stage essay coaching pipeline**, plus an LLM judge that scores finished essays

## AI Architecture

### RAG Pipeline
Program data lives in Supabase with pgvector. Retrieval runs two searches: a keyword match on the text (for names such as schools and labs) and a vector search for meaning. Reciprocal Rank Fusion (RRF) merges the two rankings.

Vector search alone can miss exact names. A keyword match keeps them in the results.

### Model Routing
Every Claude call goes through a central router with a `task_tag` — strings like `"school.match"` or `"essay.critic"`. The router maps tags to models based on three factors: reasoning depth required, expected token count, and budget per query.

- **Haiku** — parsing, classification, form validation (fast + cheap)
- **Sonnet** — evaluation, routing decisions, program matching (reasoning without Opus cost)
- **Opus** — Deep Research agent, essay critique (quality is the constraint)

Every call is logged with its task, model, token counts and cost.

### Multi-Agent Orchestration
The Deep Research agent runs a loop: a planner picks the next action, an executor carries it out, and the loop ends when the planner is done or the step budget is used up. A synthesizer then writes a report with citations. A critic reads the report and can ask for one revision.

The essay coach works step by step with the user: brainstorm, outline, draft, critique, polish. Agents return structured output that is checked with Zod schemas.

### Prompt Caching
The program database context is identical across most queries in a session. Caching it with `cache_control: ephemeral` makes the repeated part cheaper: cached input tokens cost 90% less to read. Structure: static cached preamble → dynamic user-specific section → query. Cache TTL is 5 minutes — optimized for session-level reuse.

## What I Learned
- When a domain is full of names, add a keyword search. Vector search alone can miss proper nouns.
- A separate critic step is worth its cost. Without it, an error in one stage goes into the next.
- Prompt caching requires discipline: the cached block must be byte-identical, so you can't inject per-user data into it. Structure your prompts accordingly.
- Model routing closes a feedback loop only if you log it: task, model, token counts and cost per call.

## Tech Stack
Next.js 15, TypeScript, Tailwind, shadcn/ui, Supabase (Postgres + pgvector + Auth + Storage), Anthropic Claude (Opus/Sonnet/Haiku), Vercel AI SDK, Zod, pnpm
