/**
 * Streaming criterion assistant.
 * Body: { sessionId, providerId, model, message }. The conversation history
 * is loaded from the database (the client only sends the new message).
 */
import { createUIMessageStreamResponse, streamText, toUIMessageStream } from "ai";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { ForbiddenError, NotFoundError } from "@/lib/permissions";
import { decryptSecret } from "@/lib/crypto";
import { createLanguageModel, ProviderConfigError } from "@/lib/ai/registry";
import {
  buildSystemPrompt,
  DEFAULT_QUESTION,
  historyForModel,
  languageName,
} from "@/lib/ai/prompt";
import { getAuditCriterionForOrg } from "@/server/data/scoped";

export const maxDuration = 120;

const bodySchema = z.object({
  sessionId: z.string().regex(/^[a-zA-Z0-9_-]{8,64}$/),
  providerId: z.string().min(1).max(64),
  model: z.string().trim().min(1).max(200),
  message: z.string().max(10000).default(""),
});

function jsonError(status: number, error: string) {
  return Response.json({ error }, { status });
}

export async function POST(request: Request, { params }: RouteContext<"/api/ai/criteria/[id]">) {
  const { id } = await params;
  let ctx;
  try {
    ctx = await requirePermission("ai:use");
  } catch (e) {
    if (e instanceof ForbiddenError) return jsonError(403, "forbidden");
    throw e;
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "validation");
  const body = parsed.data;

  let item;
  try {
    item = await getAuditCriterionForOrg(ctx.organization.id, id);
  } catch (e) {
    if (e instanceof NotFoundError) return jsonError(404, "not_found");
    throw e;
  }

  // The provider must belong to the current organization and be enabled.
  const provider = await prisma.aIProvider.findFirst({
    where: { id: body.providerId, organizationId: ctx.organization.id, enabled: true },
  });
  if (!provider) return jsonError(404, "no_provider");
  const allowedModels = provider.models.length ? provider.models : [provider.defaultModel];
  if (!allowedModels.includes(body.model)) return jsonError(400, "validation");

  let model;
  try {
    model = createLanguageModel(
      {
        type: provider.type,
        apiKey: provider.apiKeyEncrypted ? decryptSecret(provider.apiKeyEncrypted) : null,
        baseUrl: provider.baseUrl,
      },
      body.model,
    );
  } catch (e) {
    if (e instanceof ProviderConfigError) return jsonError(400, e.code);
    return jsonError(500, "provider_key_unreadable");
  }

  // Load or create the session (sessions are scoped to the criterion).
  let session = await prisma.aiSession.findUnique({
    where: { id: body.sessionId },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
  if (session && session.auditCriterionId !== item.id) return jsonError(404, "not_found");
  const question = body.message.trim() || DEFAULT_QUESTION;
  if (!session) {
    session = await prisma.aiSession.create({
      data: {
        id: body.sessionId,
        auditCriterionId: item.id,
        userId: ctx.user.id,
        aiProviderId: provider.id,
        model: body.model,
        title: question.slice(0, 120),
      },
      include: { messages: true },
    });
  } else {
    await prisma.aiSession.update({
      where: { id: session.id },
      data: { aiProviderId: provider.id, model: body.model },
    });
  }

  const history = historyForModel(session.messages);
  await prisma.aiMessage.create({
    data: { sessionId: session.id, role: "USER", content: question },
  });

  const resources = await prisma.resource.findMany({
    where: { projectId: item.audit.projectId },
    orderBy: { name: "asc" },
  });
  const locale = ctx.user.locale ?? (await getLocale());
  const instructions = buildSystemPrompt({
    criterionPublicId: item.criterion.publicId,
    criterionName: item.criterion.name,
    criterionDescription: item.criterion.description,
    resources: resources.map((r) => ({
      name: r.name,
      type: r.type,
      url: r.url,
      description: r.description,
    })),
    language: languageName(locale),
  });

  const sessionId = session.id;
  let failed = false;
  const result = streamText({
    model,
    instructions,
    messages: [...history, { role: "user", content: question }],
    maxRetries: 1,
    onError: async ({ error }) => {
      failed = true;
      const message = error instanceof Error ? error.message : String(error);
      await prisma.aiMessage.create({
        data: { sessionId, role: "ERROR", content: message.slice(0, 2000) },
      });
    },
    onEnd: async ({ text }) => {
      if (failed || !text) return;
      await prisma.aiMessage.create({ data: { sessionId, role: "ASSISTANT", content: text } });
      await prisma.aiSession.update({ where: { id: sessionId }, data: { updatedAt: new Date() } });
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      onError: (error: unknown) => (error instanceof Error ? error.message : "AI provider error"),
    }),
  });
}
