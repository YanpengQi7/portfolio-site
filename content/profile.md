---
title: Profile
---

# Yanpeng Qi — Senior Site Reliability Engineer & AI Builder

## Summary
Senior Site Reliability Engineer (SRE) at Instacart. Software engineer with 5+ years of production experience across consumer platforms, AI-powered systems, distributed services, infrastructure-minded backend engineering, and full-stack web development. I build systems that combine LLMs, RAG pipelines, multi-agent orchestration, and modern cloud infrastructure at scale. Currently building Admitly — an AI-native platform for graduate school admissions — as a side project.

## Education
- **M.S. Computer and Information Technology**, University of Pennsylvania, 2018–2020
- **B.S. Material Physics**, Sun Yat-Sen University, 2013–2017

## Work Experience

### Senior Site Reliability Engineer — Instacart (June 2026 – Present)

Currently a Senior SRE at Instacart. Working on production reliability: incident management, kill switches and database query tracing.

### Software Development Engineer — Large-Scale Consumer Platform (2021 – 2026) | Greater Seattle Area

**Consumer Experience Platform**

Led engineering across multiple high-impact initiatives on a 1M+ user product at ~1,000 TPS peak load.

- Built a Python pipeline to auto-extract API endpoints, pull historical traffic from internal observability systems, and apply growth-curve models for TPS forecasting — condensing a 4-month manual capacity planning process into 2 months. Directed peak-readiness planning for the team.
- Led end-to-end platform migration using percentage-based rollouts and URL-based state handoffs, eliminating full-page reloads and reducing average page load latency by 40%.
- Re-architected the product from a legacy server-rendered UI stack to React + Spring Boot. Designed a config-driven rule engine for onboarding flow routing — partner teams can now add new device journeys through JSON config without changing core logic.
- Built an internal AI knowledge assistant using a RAG pipeline and custom MCP server, consolidating scattered team docs into a single queryable interface. Mentored two interns through onboarding and early delivery.

**Identity and Platform Services**

- Built an identity-aware microservice on AWS Fargate for automated membership validation with fine-grained IAM policies ensuring secure cross-account data isolation.
- Led a cross-region migration of a Redis-backed device-awareness workload across EU infrastructure. Designed the migration plan and rollout docs, stood up the destination Lambda + Redis stack in advance, and used async dual-writes plus a full TTL overlap window to preserve cache consistency during cutover without meaningful latency impact.
- Integrated an AI code review assistant into CI/CD using AWS Lambda and a managed cloud LLM platform. Designed tiered prompt templates (critical vs. suggestions) — reduced manual review cycles by 25%.
- Deployed an async job orchestration system for large-scale metadata sync with custom CloudWatch alerting to detect authentication anomalies proactively.

## Open Source Contributions
Status as of December 30, 2026.

Merged pull requests:
- NodeBB: restart after a crash and survive a PostgreSQL restart (released in 4.17.2). github.com/NodeBB/NodeBB/pull/15278
- Feast: give each thread its own MySQL connection, so that simultaneous requests cannot fail or get another entity's values. github.com/feast-dev/feast/pull/7545
- AIBrix: document a readiness probe that notices a stuck vLLM engine. github.com/vllm-project/aibrix/pull/3990
- RealtimeSTT: two fixes, so that cancelling a transcription cannot wait forever, and the worker process stops when the recorder is gone. github.com/KoljaB/RealtimeSTT/pull/361 and github.com/KoljaB/RealtimeSTT/pull/360
- IMAPClient: keep incomplete lines between idle checks. github.com/mjs/imapclient/pull/692
- LobeHub: run a scheduled task whose time is skipped when the clocks go forward. github.com/lobehub/lobehub/pull/25910
- devbox: keep the binary in place when several installs run at once. github.com/jetify-com/devbox/pull/3214
- awesome-prometheus-alerts: an alert for a vLLM server that answers 200 but makes no tokens. github.com/samber/awesome-prometheus-alerts/pull/717
- pg-boss: stop() no longer waits forever when PostgreSQL stops answering. github.com/timgit/pg-boss/pull/1084

Open pull requests, waiting for review:
- Apache Airflow: add a timeout setting to the FTP hooks. github.com/apache/airflow/pull/80116
- LiteLLM: keep the last working deployment in use when the others are down. github.com/BerriAI/litellm/pull/61165
- Dagster: add a timeout to the failure alerts sent by mail. github.com/dagster-io/dagster/pull/34722
- Prefect: keep a silent mail server from blocking the event loop. github.com/PrefectHQ/prefect/pull/24753
- vLLM Router: send requests with the same prompt to the same server again, with a default vLLM. github.com/vllm-project/router/pull/852
- Feast: add read and write timeouts to the MySQL online store. github.com/feast-dev/feast/pull/7569
- llm-d: document a readiness probe that notices a stuck vLLM engine. github.com/llm-d/llm-d/pull/3389

Own projects: ai-reliability-copilot, inference-outage-lab, outage-proof, bowout, flake8-tmo, mcp-recall.

## Contact
- Email: qyanpeng1995@gmail.com
- Location: Greater Seattle Area
- GitHub: github.com/YanpengQi7
- LinkedIn: linkedin.com/in/yanpeng-qi
