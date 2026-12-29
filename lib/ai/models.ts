// The models the chat uses, in the order it tries them. This file is also read
// by client components, so it holds names only, no keys and no SDK code.
//
// Flash-Lite is first because of its free quota: about 500 requests a day,
// against about 20 for each larger Flash model. Google counts the quota per
// model, so a 429 from one says nothing about the next. Google does not publish
// these numbers; aistudio.google.com/rate-limit shows the ones for this key.
export const CHAT_MODELS = [
  { id: 'gemini-3.5-flash-lite', provider: 'google', label: 'Gemini 3.5 Flash-Lite' },
  { id: 'gemini-3.8-flash', provider: 'google', label: 'Gemini 3.8 Flash' },
  { id: 'gemini-2.5-flash', provider: 'google', label: 'Gemini 2.5 Flash' },
  { id: 'openai/gpt-oss-120b', provider: 'groq', label: 'GPT-OSS 120B on Groq' },
] as const

export const PRIMARY_MODEL_LABEL = CHAT_MODELS[0].label
