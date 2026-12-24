---
title: Why RAG Quality Is Mostly Retrieval Design
subtitle: Before you blame the model for a wrong answer, check whether the right text ever reached the prompt.
date: 2026-04-23
updated: 2026-12-24
readingTime: 5 min read
tags:
  - RAG
  - Retrieval
  - LLM Systems
featured: true
---

# Why RAG Quality Is Mostly Retrieval Design

In a RAG system, the model answers from the text that retrieval gives it. If that text is wrong or incomplete, a better model writes a better wrong answer. So the first question about a bad answer is: was the right evidence in the prompt?

It helps to look at the pipeline as three stages. Each stage fails in its own way and needs its own fix.

<figure class="my-10">
<svg viewBox="0 0 720 220" xmlns="http://www.w3.org/2000/svg" class="w-full rounded-xl border border-white/10 bg-white/[0.02]">
  <defs>
    <linearGradient id="rag-stage" x1="0" x2="1">
      <stop offset="0" stop-color="oklch(0.72 0.18 210)" stop-opacity="0.18"/>
      <stop offset="1" stop-color="oklch(0.72 0.18 210)" stop-opacity="0.05"/>
    </linearGradient>
  </defs>
  <g font-family="ui-sans-serif, system-ui" fill="#cbd5e1">
    <rect x="40" y="60" width="180" height="100" rx="14" fill="url(#rag-stage)" stroke="oklch(0.72 0.18 210 / 50%)"/>
    <text x="130" y="92" text-anchor="middle" font-size="15" fill="#e2e8f0" font-weight="600">Recall</text>
    <text x="130" y="115" text-anchor="middle" font-size="11">hybrid: BM25 + dense</text>
    <text x="130" y="132" text-anchor="middle" font-size="11" fill="#94a3b8">"is the answer in the candidate set?"</text>
    <rect x="270" y="60" width="180" height="100" rx="14" fill="url(#rag-stage)" stroke="oklch(0.72 0.18 210 / 50%)"/>
    <text x="360" y="92" text-anchor="middle" font-size="15" fill="#e2e8f0" font-weight="600">Ranking</text>
    <text x="360" y="115" text-anchor="middle" font-size="11">RRF + reranker</text>
    <text x="360" y="132" text-anchor="middle" font-size="11" fill="#94a3b8">"is the best evidence on top?"</text>
    <rect x="500" y="60" width="180" height="100" rx="14" fill="url(#rag-stage)" stroke="oklch(0.72 0.18 210 / 50%)"/>
    <text x="590" y="92" text-anchor="middle" font-size="15" fill="#e2e8f0" font-weight="600">Packaging</text>
    <text x="590" y="115" text-anchor="middle" font-size="11">dedupe + budget + frame</text>
    <text x="590" y="132" text-anchor="middle" font-size="11" fill="#94a3b8">"does the prompt show it well?"</text>
    <path d="M220 110 L270 110" stroke="oklch(0.72 0.18 210 / 60%)" stroke-width="1.5"/>
    <path d="M450 110 L500 110" stroke="oklch(0.72 0.18 210 / 60%)" stroke-width="1.5"/>
    <polygon points="265,107 270,110 265,113" fill="oklch(0.72 0.18 210 / 80%)"/>
    <polygon points="495,107 500,110 495,113" fill="oklch(0.72 0.18 210 / 80%)"/>
    <text x="360" y="40" text-anchor="middle" font-size="12" fill="#94a3b8">Three stages, three different failure modes</text>
  </g>
</svg>
</figure>

## Recall: is the evidence among the candidates?

If the right chunk is not in the candidate set, no ranking and no prompt can bring it back. Users cannot see this kind of failure. They only see a confident answer.

**Combine keyword search and embeddings.** Embeddings find text with a similar meaning, even when the words differ. They are weaker on exact strings: product names, error codes, acronyms. Someone who searches for `ECONNRESET` wants that string. BM25, a keyword method, finds it. The [BEIR benchmark](https://arxiv.org/abs/2104.08663) tested ten retrieval systems on 18 datasets without training them on those datasets. BM25 was a robust baseline, and dense models often did worse than other approaches.

Anthropic published numbers for the combination in its article on [contextual retrieval](https://www.anthropic.com/engineering/contextual-retrieval). In that method, a model adds a short explanation of its context to each chunk before indexing. The measure is how often the relevant chunk was missing from the top 20:

| Setup | Failure rate, top 20 |
|---|---:|
| Embeddings only | 5.7% |
| Contextual embeddings | 3.7% |
| Contextual embeddings + contextual BM25 | 2.9% |
| The same, plus a reranker | 1.9% |

These are averages over Anthropic's own test sets, with one embedding model. Measure on your own data.

To merge the two result lists you can use [reciprocal rank fusion](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking). It uses only the position of a document in each list. That avoids comparing BM25 scores with cosine similarities, which are on different scales.

**Choose chunk boundaries that fit the documents.** A fixed number of tokens per chunk is easy, but it cuts through sections. If the documents have headings, split at the headings and put the heading path at the start of each chunk. A paragraph that says "the default is 30 seconds" is of little use without the heading that says which setting it describes.

## Ranking: is the best evidence at the top?

Once the evidence is among the candidates, ranking decides what goes into the prompt.

A common setup retrieves more candidates than you need, for example 50, and lets a [cross-encoder](https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html) reorder them. A cross-encoder reads the question and the chunk together. This is slower than comparing two stored vectors, so it runs only on the short list. In the table above, this step brings the failure rate from 2.9% to 1.9%.

When an answer is bad, check two ranking failures first:

- An old version of a document ranks above the current one. Use the date and the source as ranking signals, or remove old versions from the index.
- The top results are near-copies of one paragraph. The model then sees one fact three times instead of three facts.

## Packaging: does the prompt show the evidence well?

Good chunks can still be presented badly. Some defaults that help:

- **Remove near-duplicates.** Compare the selected chunks with each other and drop those above a similarity threshold. Choose the threshold on your own data.
- **Set a context budget.** More text is not always better. The paper [Lost in the Middle](https://arxiv.org/abs/2307.03172) found that models often used information best at the beginning or the end of the input and worse in the middle.
- **Label each chunk** with its source and section, for example "Source: handbook, section 3.2". The model can then cite it, and a person can check it.
- **Say what to do when the evidence is missing.** An instruction such as "if the context does not contain the answer, say so" gives the model an alternative to guessing. Test it with questions that your documents cannot answer.

## What to measure

One score for answer quality tells you that something is wrong, but not where. Four measurements separate the stages:

- **Recall at K** on a set of questions with known sources. Did the evidence get in?
- **Mean reciprocal rank** on the same set. How far up was it?
- **Faithfulness.** Is every claim in the answer supported by the chunks in the prompt?
- **Failures by cause.** For each bad answer, note the stage: not retrieved, ranked too low, badly presented, or ignored by the model.

The last one takes manual work, and it tells you what to fix next. If most failures are in the first group, a new prompt will not help.

## "Just use a long context window"

For a small corpus, that is right. The same Anthropic article says that a knowledge base below 200,000 tokens can go into the prompt as a whole, without retrieval.

For a larger corpus, something still has to choose what goes in. That is retrieval, whatever it is called.

## Summary

Treat a bad answer as a question about the pipeline. Was the evidence retrieved, was it near the top, and was it presented clearly? Only when all three are true is it a question about the model.
