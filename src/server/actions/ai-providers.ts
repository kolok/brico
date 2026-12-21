"use server";

import { revalidatePath } from "next/cache";
import { generateText } from "ai";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { ActionError, formToObject, runAction, type ActionResult } from "@/lib/action";
import { NotFoundError } from "@/lib/permissions";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { createLanguageModel, ProviderConfigError, providerRequirements } from "@/lib/ai/registry";
import { nameSchema } from "@/lib/schemas";

const typeSchema = z.enum(["ANTHROPIC", "OPENAI", "MISTRAL", "GOOGLE", "OPENAI_COMPATIBLE"]);

const providerSchema = z.object({
  name: nameSchema,
  type: typeSchema,
  apiKey: z.string().trim().max(2000, "too_long").default(""),
  clearApiKey: z.string().optional(),
  baseUrl: z
    .string()
    .trim()
    .max(2000, "too_long")
    .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "invalid_url")
    .default(""),
  models: z.string().default(""),
  defaultModel: z.string().trim().min(1, "required").max(200, "too_long"),
  enabled: z.string().optional(),
  isDefault: z.string().optional(),
});

function parseModels(raw: string, defaultModel: string) {
  const list = raw
    .split(/[\n,]/)
    .map((m) => m.trim())
    .filter(Boolean);
  if (!list.includes(defaultModel)) list.unshift(defaultModel);
  return [...new Set(list)].slice(0, 50);
}

async function loadProvider(id: string, organizationId: string) {
  const provider = await prisma.aIProvider.findFirst({ where: { id, organizationId } });
  if (!provider) throw new NotFoundError("AIProvider");
  return provider;
}

export async function saveAIProviderAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await requirePermission("aiProvider:manage");
    const { id, ...rest } = formToObject(formData);
    const data = providerSchema.parse(rest);
    const organizationId = ctx.organization.id;
    const existing = id ? await loadProvider(id, organizationId) : null;

    const req = providerRequirements(data.type);
    let apiKeyEncrypted = existing?.apiKeyEncrypted ?? null;
    if (data.apiKey) apiKeyEncrypted = encryptSecret(data.apiKey);
    else if (data.clearApiKey === "on") apiKeyEncrypted = null;
    if (req.apiKey && !apiKeyEncrypted)
      throw new ActionError("validation", { apiKey: ["required"] });
    if (req.baseUrl && !data.baseUrl)
      throw new ActionError("validation", { baseUrl: ["required"] });

    const clash = await prisma.aIProvider.findFirst({
      where: { organizationId, name: data.name, ...(id ? { NOT: { id } } : {}) },
    });
    if (clash) throw new ActionError("conflict", { name: ["name_taken"] });

    const isDefault =
      data.isDefault === "on" ||
      (await prisma.aIProvider.count({ where: { organizationId } })) === 0;
    const payload = {
      name: data.name,
      type: data.type,
      apiKeyEncrypted,
      baseUrl: data.baseUrl || null,
      models: parseModels(data.models, data.defaultModel),
      defaultModel: data.defaultModel,
      enabled: data.enabled === "on",
      isDefault,
    };
    await prisma.$transaction(async (tx) => {
      if (isDefault) {
        await tx.aIProvider.updateMany({
          where: { organizationId, isDefault: true },
          data: { isDefault: false },
        });
      }
      if (existing) await tx.aIProvider.update({ where: { id: existing.id }, data: payload });
      else await tx.aIProvider.create({ data: { ...payload, organizationId } });
    });
    revalidatePath("/settings/ai-providers");
    return undefined;
  });
}

export async function deleteAIProviderAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await requirePermission("aiProvider:manage");
    const provider = await loadProvider(id, ctx.organization.id);
    await prisma.aIProvider.delete({ where: { id: provider.id } });
    revalidatePath("/settings/ai-providers");
    return undefined;
  });
}

export async function setDefaultAIProviderAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await requirePermission("aiProvider:manage");
    const provider = await loadProvider(id, ctx.organization.id);
    await prisma.$transaction([
      prisma.aIProvider.updateMany({
        where: { organizationId: ctx.organization.id, isDefault: true },
        data: { isDefault: false },
      }),
      prisma.aIProvider.update({
        where: { id: provider.id },
        data: { isDefault: true, enabled: true },
      }),
    ]);
    revalidatePath("/settings/ai-providers");
    return undefined;
  });
}

/** Minimal round-trip to check credentials / endpoint / model. */
export async function testAIProviderAction(id: string): Promise<ActionResult<{ reply: string }>> {
  return runAction(async () => {
    const ctx = await requirePermission("aiProvider:manage");
    const provider = await loadProvider(id, ctx.organization.id);
    try {
      const model = createLanguageModel(
        {
          type: provider.type,
          apiKey: provider.apiKeyEncrypted ? decryptSecret(provider.apiKeyEncrypted) : null,
          baseUrl: provider.baseUrl,
        },
        provider.defaultModel,
      );
      const { text } = await generateText({
        model,
        prompt: "Reply with the single word: OK",
        maxOutputTokens: 16,
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(20_000),
      });
      return { reply: text.slice(0, 200) };
    } catch (error) {
      if (error instanceof ProviderConfigError) throw new ActionError(error.code);
      const message = error instanceof Error ? error.message : String(error);
      throw new ActionError("connection_failed", { _: [message.slice(0, 300)] });
    }
  });
}
