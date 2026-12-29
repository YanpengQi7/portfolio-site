---
title: Your Personal GPT Should Be a Knowledge System, Not a Prompt Wrapper
subtitle: A system prompt sets the tone. A useful personal assistant also has to find the right material in your own notes.
date: 2026-04-23
updated: 2026-12-24
readingTime: 5 min read
tags:
  - Personal AI
  - Retrieval
  - System Design
featured: false
---

# Your Personal GPT Should Be a Knowledge System, Not a Prompt Wrapper

"I want my own GPT" can mean two things. One is an assistant with a certain style: a long system prompt that describes who you are and how you like to write. The other is an assistant that can answer questions about your own notes, documents and projects.

The first takes an afternoon. The second is the useful one, and most of the work in it is retrieval.

## What a system prompt cannot do

A system prompt can make answers shorter, more direct, or closer to your style. It does not know what you know.

Think of the questions you would ask a personal assistant. What did I decide about this project last quarter? Which question did I leave open? What have I written about this topic? With only a system prompt, you have to find the notes and paste them in. You do the search, and the model does the writing.

A knowledge system turns that around. It finds the material, and the model writes an answer from it.

The chat on this site is a small example. It [puts every published page of the site into the prompt](https://github.com/YanpengQi7/portfolio-site/blob/main/lib/ai/retrieval.ts), next to the question. Only a model with a small limit gets a selection, made by keyword. It uses no embeddings. For a few dozen files about one person, that is a reasonable start. A collection of notes from several years does not fit in a prompt, so it needs a real search.

## A simple architecture

For notes in Markdown, five parts are enough:

- **Ingestion.** Read the files, split them at the headings, and store each chunk with its file name, heading path and date. A scheduled job repeats this for files whose content hash changed.
- **Retrieval.** Keyword search and embeddings, merged into one list. Filters for date and tags run before the ranking.
- **A few narrow tools.** For example `find_note`, `summarize_note` and `get_calendar_today`. Each returns structured data.
- **Generation.** The model gets the question, the retrieved chunks and a short description of the style. It names the file behind each claim. If the notes do not contain the answer, it says so.
- **Preferences.** A small file with explicit settings, for example "drafts have 200 to 300 words".

There is no planning loop and no agent that decides on its next step. Add those when a real task needs them.

## Keep three kinds of memory apart

"It remembers everything" sounds good and causes trouble, because it mixes three different things:

- **Knowledge.** Your notes and documents. The assistant looks them up when needed.
- **Session state.** The current conversation, with its corrections. It ends with the task.
- **Preferences.** Stable choices that you made on purpose, such as "use Markdown" or "keep summaries under 150 words".

If all three end up in one store, a remark from one conversation can appear in another, and you cannot tell where it came from. Store them separately. Nothing should move from a session into permanent memory unless you say so.

## Spend the effort on retrieval

If the assistant finds the wrong note, a better prompt does not help. These points matter most:

- **Split at headings.** Notes already have sections. Put the heading path at the start of each chunk, so that a short paragraph keeps its topic.
- **Use metadata.** For "what did I write last week about onboarding", filter by date first and rank afterwards. The date is usually not in the text.
- **Combine two search methods.** Embeddings help with "what did I say about retrieval quality". Keyword search helps with "find the note about `pgvector`". [Why RAG quality is mostly retrieval design](/blog/rag-quality-is-mostly-retrieval-design) explains this in more detail, with published numbers.
- **Keep the index fresh.** For personal notes, a nightly update of the changed files is usually enough. Without any update, the assistant answers from old notes and gives no sign of it.

## Keep the tools narrow

A general tool such as `query_database` or `execute_command` leaves the model to guess what is possible. A narrow tool describes one job:

- `get_calendar_events_for(date_range)` instead of `query_calendar(arbitrary_request)`
- `summarize_note(file_path, target_length)` instead of `process_document(prompt)`
- `find_notes_matching(query, date_range, tags)` instead of `search(everything)`

Narrow tools are easier to test, and a failure is easier to understand. The price is that a new job needs a new tool. That is acceptable, because it makes you define the job.

## Four questions to test your system

- **What is it based on?** "My notes folder, indexed last night, split by heading" is an answer. "It learns about me over time" is not.
- **What can it do?** There should be a list of tools with defined inputs.
- **What does it remember between sessions?** You should be able to open the file and read it.
- **How do you know that it helps?** Keep a small set of questions with the note that should be found for each. Run it after every change to the index. Also note how often you had to search by hand after asking.

If the answers are vague, it is still a prompt wrapper. That can be fun to build, but it will not know your work.
