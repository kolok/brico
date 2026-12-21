/**
 * Build an AI SDK LanguageModel from an organization's AIProvider settings.
 * The AI SDK (`ai` + `@ai-sdk/*`) plays the role pydantic-ai had in the Django
 * app: one API over many providers/models.
 */
import type { LanguageModel } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import { createMistral } from "@ai-sdk/mistral";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { AIProviderType } from "@/generated/prisma/enums";

export type ProviderConfig = {
  type: AIProviderType;
  apiKey?: string | null;
  baseUrl?: string | null;
};

export const PROVIDER_TYPES: readonly AIProviderType[] = [
  "ANTHROPIC",
  "OPENAI",
  "MISTRAL",
  "GOOGLE",
  "OPENAI_COMPATIBLE",
];

/** Suggested models per provider type (editable per provider in the UI). */
export const SUGGESTED_MODELS: Record<AIProviderType, string[]> = {
  ANTHROPIC: ["claude-sonnet-5-5", "claude-opus-5-5", "claude-haiku-5-5"],
  OPENAI: ["gpt-5", "gpt-5-mini"],
  MISTRAL: ["mistral-large-latest", "mistral-small-latest"],
  GOOGLE: ["gemini-2.5-pro", "gemini-2.5-flash"],
  OPENAI_COMPATIBLE: ["llama3.1", "qwen2.5"],
};

/** Whether the provider type needs an API key / a base URL. */
export function providerRequirements(type: AIProviderType): { apiKey: boolean; baseUrl: boolean } {
  if (type === "OPENAI_COMPATIBLE") return { apiKey: false, baseUrl: true };
  return { apiKey: true, baseUrl: false };
}

export class ProviderConfigError extends Error {
  constructor(public readonly code: "missing_api_key" | "missing_base_url" | "missing_model") {
    super(code);
    this.name = "ProviderConfigError";
  }
}

export function createLanguageModel(config: ProviderConfig, modelId: string): LanguageModel {
  if (!modelId.trim()) throw new ProviderConfigError("missing_model");
  const req = providerRequirements(config.type);
  const apiKey = config.apiKey?.trim() || undefined;
  const baseURL = config.baseUrl?.trim() || undefined;
  if (req.apiKey && !apiKey) throw new ProviderConfigError("missing_api_key");
  if (req.baseUrl && !baseURL) throw new ProviderConfigError("missing_base_url");

  switch (config.type) {
    case "ANTHROPIC":
      return createAnthropic({ apiKey, baseURL })(modelId);
    case "OPENAI":
      return createOpenAI({ apiKey, baseURL })(modelId);
    case "MISTRAL":
      return createMistral({ apiKey, baseURL })(modelId);
    case "GOOGLE":
      return createGoogleGenerativeAI({ apiKey, baseURL })(modelId);
    case "OPENAI_COMPATIBLE":
      return createOpenAICompatible({ name: "openai-compatible", apiKey, baseURL: baseURL! })(
        modelId,
      );
  }
}
