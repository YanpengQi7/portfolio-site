---
title: flake8-tmo
subtitle: Find Python clients that can wait forever because nobody set a timeout
slug: flake8-tmo
tech: [Python, Static Analysis, flake8, pre-commit, GitHub Actions]
status: Open Source
year: 2026
order: 5
featured: true
repoUrl: https://github.com/YanpengQi7/flake8-tmo
---

# flake8-tmo

## What it is
Many Python clients for databases, Redis and network services wait forever by default. If the server hangs without closing the connection, so does your code.

This tool reads your code and reports clients that were created without a timeout. It runs as a command on any project, as a flake8 plugin, as a pre-commit hook or as a GitHub Action. It never imports or runs your code.

```
uvx flake8-tmo .
```

## What it found
It reported calls without a timeout in Apache Airflow, Dagster, Feast, Great Expectations, Prefect and LlamaIndex. I ran the calls in [this table](https://github.com/YanpengQi7/flake8-tmo#what-it-found-in-real-projects) against a local server that stops answering but keeps the connection open. Each one was still waiting when I stopped it after 2 minutes. This shows that a call can hang, not how often it does.

I opened pull requests that add a timeout in [Airflow](https://github.com/apache/airflow/pull/80116), [Dagster](https://github.com/dagster-io/dagster/pull/34722) and [Prefect](https://github.com/PrefectHQ/prefect/pull/24753). They were waiting for review on December 29, 2026.

## How it works
- Each rule knows one library: which calls wait forever, and which setting ends the wait. Clients for PostgreSQL, MySQL, MongoDB, Redis, Valkey and memcached are covered, and so are the network modules of the standard library.
- The defaults were measured, not only read in the docs. I ran the clients against servers that accept a connection and never answer, or that are frozen after the client connects. The [measurements](https://github.com/YanpengQi7/flake8-tmo#measurements) are in the README.
- redis-py added a default timeout in version 8, so the tool checks which version your project allows before it reports anything.

## Limits
- It reads the code and does not follow values across files.
- By default it does not report a client whose address comes from a setting, because the timeout could be inside that address. An optional rule reports those too.
- It finds missing timeouts, not every way to hang.
- It leaves requests and httpx to ruff and bandit, which already check them.
