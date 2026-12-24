---
title: Continuous Batching Changes How I Think About LLM Serving
subtitle: Before you change the model or buy a bigger GPU, check whether the scheduler keeps the GPU busy with useful work.
date: 2026-04-23
updated: 2026-12-24
readingTime: 5 min read
tags:
  - LLM Serving
  - Continuous Batching
  - Systems
featured: false
---

# Continuous Batching Changes How I Think About LLM Serving

It is natural to think of LLM throughput as a property of the model: use a smaller one, quantize it, split it across GPUs. The scheduler in front of the model can matter just as much.

Anyscale published a [benchmark of batching strategies](https://www.anyscale.com/blog/continuous-batching-llm-inference) with OPT-13B on one A100 with 40 GB. Compared with static batching, continuous batching with vLLM's memory optimizations reached up to 23 times the throughput. The model and the GPU were the same. The gain depends on the workload: when all outputs have a similar length, static batching and simple continuous batching perform about the same.

This post explains where the difference comes from, why memory limits it, and what to check on your own system.

## Why static batching wastes work

A language model generates one token at a time. The requests in a batch finish at different times, but a static batch ends only when its longest request is done.

Say a batch has eight sequences with output lengths of 32, 40, 50, 64, 80, 96, 200 and 512 tokens. The batch runs for 512 steps. The first sequence is done after 32 steps, and its slot does nothing useful for the other 480. In total the batch has 8 × 512 = 4,096 slot-steps and produces 1,074 tokens. That is 26%.

GPU utilization does not show this. The value in `nvidia-smi` is the [percentage of time during which one or more kernels was executing](https://docs.nvidia.com/deploy/nvidia-smi/index.html). It says that the GPU was busy, not that the work was useful.

<figure class="my-10">
<svg viewBox="0 0 720 260" xmlns="http://www.w3.org/2000/svg" class="w-full rounded-xl border border-white/10 bg-white/[0.02]">
  <g font-family="ui-sans-serif, system-ui" fill="#cbd5e1" font-size="11">
    <text x="20" y="28" font-size="13" fill="#e2e8f0" font-weight="600">Static batching</text>
    <text x="380" y="28" font-size="13" fill="#e2e8f0" font-weight="600">Continuous batching</text>
    <g>
      <rect x="20" y="50" width="80" height="14" fill="oklch(0.72 0.18 210 / 60%)"/>
      <rect x="100" y="50" width="240" height="14" fill="#475569" opacity="0.4"/>
      <rect x="20" y="70" width="120" height="14" fill="oklch(0.72 0.18 210 / 60%)"/>
      <rect x="140" y="70" width="200" height="14" fill="#475569" opacity="0.4"/>
      <rect x="20" y="90" width="180" height="14" fill="oklch(0.72 0.18 210 / 60%)"/>
      <rect x="200" y="90" width="140" height="14" fill="#475569" opacity="0.4"/>
      <rect x="20" y="110" width="320" height="14" fill="oklch(0.72 0.18 210 / 60%)"/>
      <text x="180" y="140" fill="#94a3b8">↑ idle slots until longest finishes</text>
    </g>
    <g>
      <rect x="380" y="50" width="80" height="14" fill="oklch(0.72 0.18 210 / 60%)"/>
      <rect x="460" y="50" width="80" height="14" fill="oklch(0.65 0.16 280 / 60%)"/>
      <rect x="540" y="50" width="160" height="14" fill="oklch(0.7 0.16 160 / 60%)"/>
      <rect x="380" y="70" width="120" height="14" fill="oklch(0.72 0.18 210 / 60%)"/>
      <rect x="500" y="70" width="100" height="14" fill="oklch(0.65 0.16 280 / 60%)"/>
      <rect x="600" y="70" width="100" height="14" fill="oklch(0.7 0.16 160 / 60%)"/>
      <rect x="380" y="90" width="180" height="14" fill="oklch(0.72 0.18 210 / 60%)"/>
      <rect x="560" y="90" width="140" height="14" fill="oklch(0.65 0.16 280 / 60%)"/>
      <rect x="380" y="110" width="320" height="14" fill="oklch(0.72 0.18 210 / 60%)"/>
      <text x="540" y="140" fill="#94a3b8">↑ finished slots admit new sequences</text>
    </g>
    <text x="20" y="180" fill="#94a3b8">Each row is one slot in the batch over time. Each color is a different request. Grey is wasted.</text>
    <text x="20" y="198" fill="#94a3b8">With continuous batching, a waiting request takes over a slot as soon as it is free.</text>
    <text x="20" y="230" fill="#64748b" font-size="10">Schematic, not a measurement. The benefit depends on output-length variance and KV memory.</text>
  </g>
</svg>
</figure>

Continuous batching makes the decision at every step instead of once per batch. Which sequences are finished? Which waiting requests can take their place? The idea comes from the [Orca paper](https://www.usenix.org/conference/osdi22/presentation/yu), which calls it iteration-level scheduling. In simplified form:

```python
while True:
    active = [seq for seq in active if not seq.is_complete()]

    while waiting and fits_in_memory(active, waiting[0]):
        active.append(waiting.pop(0))

    if active:
        run_one_step(active)
```

The `fits_in_memory` check is where the next two sections come in.

## Prefill and decode are different jobs

**Prefill** reads the prompt. It processes many tokens in parallel and uses the GPU's compute well.

**Decode** writes the answer, one token per request and step. Each step is short, and with few requests in the batch it uses little of the GPU's compute.

A long prefill can hold up the requests that are already decoding. Users see that as a pause in the middle of an answer. There are two known ways to reduce it:

- Split the prefill into chunks and mix them with decode steps, as [Sarathi-Serve](https://arxiv.org/abs/2403.02310) does. vLLM has this as [chunked prefill](https://docs.vllm.ai/en/stable/configuration/optimization/).
- Run prefill and decode on different GPUs, as [DistServe](https://arxiv.org/abs/2401.09670) does.

Either way, measure the two phases separately. Time to first token mostly reflects queueing and prefill. Time between tokens reflects decode.

## Memory limits the batch

Every active sequence keeps its attention keys and values in GPU memory, the KV cache. You can estimate the size from the model's [configuration](https://huggingface.co/NousResearch/Meta-Llama-3-8B/blob/main/config.json). Llama-3-8B has 32 layers, 8 key-value heads and 128 dimensions per head. With 2 bytes per value:

- Per token: 2 (key and value) × 32 × 8 × 128 × 2 bytes = 128 KiB.
- Per sequence of 4,096 tokens: 512 MiB.
- The weights take about 16 GB (8 billion parameters × 2 bytes).
- On a GPU with 80 GB, about 64 GB are left. That is room for roughly 120 full sequences, before any overhead.

This is an upper limit. How close a server gets to it depends on how it allocates memory. The [vLLM paper](https://arxiv.org/abs/2309.06180) measured earlier systems and found that only [20.4% to 38.2% of the KV cache memory](https://ar5iv.labs.arxiv.org/html/2309.06180) held actual token states. Those systems reserved one contiguous block per request, sized for the maximum length.

PagedAttention, the method in that paper, stores the cache in small blocks that do not have to be next to each other, like pages in virtual memory. Less memory is wasted, so more sequences fit. The scheduler and the memory layout depend on each other: free slots are of no use without memory for the next request.

## What to check on your system

If serving costs too much, look at these before you change the model or the hardware:

- **Batch size at peak.** Compare the number of running requests with the number that fits in the KV cache. vLLM reports both sides in its [metrics](https://docs.vllm.ai/en/stable/usage/metrics.html) as `vllm:num_requests_running` and `vllm:kv_cache_usage_perc`. If requests are waiting while the batch is small and memory is free, look at the scheduler settings.
- **Prefill and decode latency, separately.** A combined number does not say which one is slow.
- **Tokens per dollar.** You pay for the provisioned GPU, so divide its throughput by its price.

A faster GPU makes useful and wasted work faster. If the batch is mostly waste, fix that first.

## What Kubernetes does not solve

Kubernetes can deploy, restart and scale a model server. It has no influence on the scheduler inside.

The autoscaling metric needs care as well. Google's guide for LLM inference on GKE points out that [GPU utilization does not measure how much work is being done while the GPU is active](https://docs.cloud.google.com/kubernetes-engine/docs/best-practices/machine-learning/inference/autoscaling), and describes queue size and batch size as better signals.

## Summary

Serving is a scheduling and memory problem as well as a model problem. If you host a model yourself, measure how full the batches are and how much of the KV cache is in use. It is a cheap check, and it can change which fix you choose.
