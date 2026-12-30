# yanpengqi.com

The source of [yanpengqi.com](https://yanpengqi.com): project pages, a blog, and [a chat](https://yanpengqi.com/chat) that answers questions from the site's own text. Built with Next.js 16, Tailwind CSS v4 and the Vercel AI SDK.

The projects themselves are in their own repositories. Most are about one problem: a dependency that hangs without disconnecting.

## Local Development

Install dependencies and start the dev server:

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

Copy `.env.example` to `.env.local` and fill in the values you need:

```bash
cp .env.example .env.local
```

- `GOOGLE_GENERATIVE_AI_API_KEY`: primary chat model
- `GROQ_API_KEY`: optional last fallback, for when no Gemini model answers
- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, or `KV_REST_API_URL` and `KV_REST_API_TOKEN`: optional Redis for chat rate limiting and saved conversations. Without it, or when it is down, the chat still works and counts requests in memory.

## How it works

- **Content** is Markdown in `content/`. A small converter in `lib/content.ts` turns it into HTML. It covers what the posts use, not all of Markdown.
- **Scheduled posts** wait in `content/scheduled/`. A daily GitHub Action moves a post to `content/blog/` when its `date` has come, and that push deploys the site.
- **The chat** sends all published pages in `content/` to the model with the question (`lib/ai/retrieval.ts`). A model with a small limit gets a selection made by keyword. There are no embeddings.
- **Model fallback** (`lib/ai/answer.ts`): when a model fails or stays silent before its first word, the next one in `lib/ai/models.ts` answers.
- **Rate limits** for `/api/chat`: 5 questions a minute and 60 a day for each address, shared through Redis when it is configured. When Redis is missing or does not answer within a second, the server counts in memory.
- **Search and previews**: every page gets its canonical address and preview data from `lib/site.ts`. There is a sitemap and an [RSS feed](https://yanpengqi.com/rss.xml).

## Checks

```bash
pnpm lint
pnpm test
pnpm build
```

GitHub Actions runs all three on every push. The tests also check that each scheduled post can be published.

## Deploy

The site is set up for Vercel. Add the same environment variables in the Vercel project before deploying.
