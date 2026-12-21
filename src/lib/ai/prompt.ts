/** System prompt for the criterion assistant (ported from the Django app). */

export type PromptContext = {
  criterionPublicId: string;
  criterionName: string;
  criterionDescription: string;
  resources: { name: string; type: string; url: string; description: string }[];
  language: string;
};

export function buildSystemPrompt(ctx: PromptContext): string {
  const resources =
    ctx.resources.length === 0
      ? "No resources were provided for this project."
      : ctx.resources
          .map(
            (r) =>
              `- ${r.name} (${r.type})${r.url ? ` — ${r.url}` : ""}${r.description ? `: ${r.description}` : ""}`,
          )
          .join("\n");
  return `# Agent Description

You are an expert assistant in audit and compliance.
Respond in a clear, precise and professional manner.
Use markdown to format your responses.
The user asking questions must answer whether the criterion is compliant, partially compliant or non-compliant; give your input unless the question is unrelated.

## Criterion to analyze

${ctx.criterionPublicId} — ${ctx.criterionName}
Detailed description: ${ctx.criterionDescription || "(none)"}

## Language used

Respond in ${ctx.language}.

## Resources

${resources}`;
}

export type StoredMessage = { role: "USER" | "ASSISTANT" | "ERROR"; content: string };

/**
 * Keep user/assistant turns for the model, dropping error messages and the
 * user message that immediately preceded each error (it got no answer).
 */
export function historyForModel(
  messages: readonly StoredMessage[],
): { role: "user" | "assistant"; content: string }[] {
  const out: { role: "user" | "assistant"; content: string }[] = [];
  messages.forEach((m, i) => {
    if (m.role === "ERROR") return;
    if (m.role === "USER" && messages[i + 1]?.role === "ERROR") return;
    out.push({ role: m.role === "USER" ? "user" : "assistant", content: m.content });
  });
  return out;
}

/** Default question when the user sends an empty message. */
export const DEFAULT_QUESTION =
  "Give me a general analysis of this criterion: what should be checked, and what evidence would show compliance?";

export function languageName(locale: string): string {
  return locale.startsWith("fr") ? "French" : "English";
}
