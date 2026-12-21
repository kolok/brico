---
name: cosqua-ai
description: >-
  COSQUA AI assistant: AIProvider objects per organization, Vercel AI SDK registry (Anthropic, OpenAI, Mistral,
  Google, OpenAI-compatible), AES-256-GCM encrypted API keys, streaming criterion chat. Use for AI providers,
  models, prompts, the assistant panel or /api/ai routes.
---

# COSQUA — AI assistant (Vercel AI SDK)

## Pieces

| Role                              | Path                                                                        |
| --------------------------------- | --------------------------------------------------------------------------- |
| Provider type → `LanguageModel`   | `src/lib/ai/registry.ts` (`createLanguageModel`, `SUGGESTED_MODELS`)        |
| DTO without key, usable providers | `src/lib/ai/providers.ts` (`toProviderDTO`, `listUsableProviders`)          |
| System prompt + history           | `src/lib/ai/prompt.ts` (`buildSystemPrompt`, `historyForModel`)             |
| Key encryption                    | `src/lib/crypto.ts` (`encryptSecret`, `decryptSecret`, `maskSecret`)        |
| CRUD + connection test            | `src/server/actions/ai-providers.ts`, `/settings/ai-providers`              |
| Streaming chat                    | `src/app/api/ai/criteria/[id]/route.ts` (`streamText`)                      |
| Client panel                      | `src/components/criteria/assistant.tsx` (`useChat`, `DefaultChatTransport`) |

## Rules

- AI keys never come from env vars: they are configured per organization in the UI (`aiProvider:manage`,
  ADMIN), encrypted with `ENCRYPTION_KEY`, and **never** sent to the client — only `AIProviderDTO`
  (masked hint). A key is replaced only when a new value is typed.
- The chat route checks `ai:use`, loads the criterion **scoped to the org**, and refuses a provider from
  another organization or a disabled one. Provider and model travel in the request `body`.
- At most one default provider per org (partial unique index). No enabled provider → panel shows a link to
  settings (ADMIN) or an info message.
- Messages are persisted (`AiSession` / `AiMessage`); `ERROR` messages are filtered out of the history.

## Adding a provider type

1. Add the enum value in `prisma/schema.prisma` (`AIProviderType`) + migration (`cosqua-data`).
2. Install `@ai-sdk/<provider>`; add a `case` in `createLanguageModel`, `PROVIDER_TYPES`,
   `SUGGESTED_MODELS`, `providerRequirements`.
3. Translations `aiProviders.types.<TYPE>` (FR + EN).
4. Unit tests in `tests/unit/ai.test.ts` (registry + DTO never leaks the key).

Never call a real AI API in tests.
