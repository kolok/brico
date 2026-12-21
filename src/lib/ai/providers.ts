import "server-only";
import { prisma } from "@/lib/db";
import { decryptSecret, maskSecret } from "@/lib/crypto";
import type { AIProvider } from "@/generated/prisma/client";
import type { AIProviderType } from "@/generated/prisma/enums";

/** What may be sent to the browser about a provider — never the key. */
export type AIProviderDTO = {
  id: string;
  name: string;
  type: AIProviderType;
  baseUrl: string | null;
  models: string[];
  defaultModel: string;
  enabled: boolean;
  isDefault: boolean;
  hasApiKey: boolean;
  apiKeyHint: string | null;
};

export function toProviderDTO(p: AIProvider): AIProviderDTO {
  let hint: string | null = null;
  if (p.apiKeyEncrypted) {
    try {
      hint = maskSecret(decryptSecret(p.apiKeyEncrypted));
    } catch {
      hint = "⚠";
    }
  }
  return {
    id: p.id,
    name: p.name,
    type: p.type,
    baseUrl: p.baseUrl,
    models: p.models,
    defaultModel: p.defaultModel,
    enabled: p.enabled,
    isDefault: p.isDefault,
    hasApiKey: Boolean(p.apiKeyEncrypted),
    apiKeyHint: hint,
  };
}

/** Enabled providers for the chat picker (default first). */
export async function listUsableProviders(organizationId: string) {
  const providers = await prisma.aIProvider.findMany({
    where: { organizationId, enabled: true },
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
  });
  return providers.map((p) => ({
    id: p.id,
    name: p.name,
    type: p.type,
    models: p.models.length ? p.models : [p.defaultModel],
    defaultModel: p.defaultModel,
    isDefault: p.isDefault,
  }));
}

export type UsableProvider = Awaited<ReturnType<typeof listUsableProviders>>[number];
