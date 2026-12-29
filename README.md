Portfolio site built with Next.js 16 App Router, Tailwind CSS v4, and Vercel AI SDK.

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

## Implemented

- App Router portfolio pages
- MD content-backed project detail pages
- AI chat over the site's own text. All published pages in `content/` go to the model with the question (`lib/ai/retrieval.ts`). A model with a small limit gets a selection made by keyword. There are no embeddings.
- Model fallback (`lib/ai/answer.ts`): when a model fails or stays silent before its first word, the next one in `lib/ai/models.ts` answers
- Rate limiting for `/api/chat`, shared through Redis when it is configured
- Optional saved conversations for `/api/chat`

## Deploy

The site is set up for Vercel. Add the same environment variables in the Vercel project before deploying.
