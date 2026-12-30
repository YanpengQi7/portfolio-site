---
title: inference-outage-lab
subtitle: What users see when one of your model servers breaks
slug: inference-outage-lab
tech: [Python, vLLM, LiteLLM, Kubernetes, Prometheus]
status: Open Source
year: 2026
order: 2
featured: true
repoUrl: https://github.com/YanpengQi7/inference-outage-lab
---

# inference-outage-lab

## What it is
This lab runs two real vLLM servers behind a LiteLLM gateway. It breaks one of them under load and records what each client got. The [raw results](https://github.com/YanpengQi7/inference-outage-lab/tree/main/results) for all tables are in the repository.

You can repeat the LiteLLM cases in about 5 minutes without a GPU or a model. The gateway and the faults are real, and a small script stands in for the model servers:

```
git clone https://github.com/YanpengQi7/inference-outage-lab && cd inference-outage-lab
uv run demo.py
```

## A frozen server is worse than a dead one
This is light load, 4 requests per second. One of two servers was broken for 15 seconds. Each case was run twice, and both numbers are shown.

| Fault | Requests sent during the fault | Failed | Waited over 1s | Longest wait for the first token |
| --- | --- | --- | --- | --- |
| Killed | 60, 60 | 2, 2 | 0, 0 | under 1s |
| Frozen (connects, never answers) | 60, 60 | 0, 0 | 28, 29 | 15.2s, 15.1s |
| Frozen, with a 2s timeout and 2 retries | 60, 60 | 2, 2 | 16, 14 | 4.1s, 4.1s |

The gateway moved away from the killed server within about 3 seconds. It kept sending the frozen one about half of the requests until it came back.

## Other results
- **The health check does not see a stuck engine.** On Kubernetes, the API server still said it was healthy, so the broken server kept getting about half of the requests. They all failed, with status 200. A readiness probe on `/health_generate` with short limits took it out after 7 seconds.
- **Two safety features can work against each other.** At 14 requests per second with one server gone, the last healthy server was set to refuse extra work. The gateway counted that as failure and stopped using it for a while. In 18 seconds of the outage, 24 of 252 requests were answered. With the gateway's cooldown off, it was 98.
- **A check that runs the engine helped every gateway.** I froze one engine behind LiteLLM, the production-stack router, SGLang Router and vLLM Router, with stand-ins for the model servers. None of them had such a check on in this setup. The [comparison](https://github.com/YanpengQi7/inference-outage-lab#four-gateways-one-frozen-engine) has the numbers.
- **Spare capacity decides how bad it gets.** At 5 requests per second, one server could carry the load and few users noticed. At 7 it could not, and a queue built up.

The repository also has an SLO and [alert rules](https://github.com/YanpengQi7/inference-outage-lab/blob/main/slo/DESIGN.md) that find a stuck engine in about a minute, with recordings from a real server to test them.

## Limits
- One Apple laptop, with both servers sharing one GPU. No NVIDIA GPU yet.
- Small models, and two runs per case. The direction was the same both times, but the exact numbers moved a lot.
- The Kubernetes runs use one node in a virtual machine and run vLLM on the CPU.
- A process frozen with `SIGSTOP` may not look like a real GPU hang.
- The tests with real vLLM servers under load use one gateway, LiteLLM 1.114.2, with its default routing. The comparison of four gateways mostly uses stand-ins.
