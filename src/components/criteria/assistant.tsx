"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { AlertTriangle, Bot, History, Plus, Send, Settings2, Square } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { Markdown } from "@/components/common/markdown";
import { useErrorMessage } from "@/components/common/use-action-feedback";
import { cn } from "@/lib/utils";

export type AssistantProvider = {
  id: string;
  name: string;
  models: string[];
  defaultModel: string;
  isDefault: boolean;
};
export type AssistantSession = {
  id: string;
  title: string;
  updatedAt: string;
  providerId: string | null;
  model: string;
  messages: { id: string; role: "USER" | "ASSISTANT" | "ERROR"; content: string }[];
};

type Meta = { error?: boolean };

/** API errors come back as `{"error": "<code>"}`; anything else is shown as-is. */
function errorCode(message: string): string | null {
  try {
    const parsed: unknown = JSON.parse(message);
    if (
      parsed &&
      typeof parsed === "object" &&
      "error" in parsed &&
      typeof parsed.error === "string"
    )
      return parsed.error;
  } catch {
    /* not JSON */
  }
  return null;
}

function newSessionId() {
  return crypto.randomUUID();
}

function toUIMessages(session: AssistantSession | undefined): UIMessage<Meta>[] {
  if (!session) return [];
  return session.messages.map((m) => ({
    id: m.id,
    role: m.role === "USER" ? "user" : "assistant",
    metadata: m.role === "ERROR" ? { error: true } : undefined,
    parts: [{ type: "text", text: m.content }],
  }));
}

function textOf(message: UIMessage<Meta>) {
  return message.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
}

function Chat({
  auditCriterionId,
  session,
  sessionId,
  providerId,
  model,
  onFinished,
}: {
  auditCriterionId: string;
  session: AssistantSession | undefined;
  sessionId: string;
  providerId: string;
  model: string;
  onFinished: () => void;
}) {
  const t = useTranslations("ai");
  const [input, setInput] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  const transport = useMemo(
    () =>
      new DefaultChatTransport<UIMessage<Meta>>({
        api: `/api/ai/criteria/${auditCriterionId}`,
        prepareSendMessagesRequest: ({ messages, body }) => ({
          body: {
            ...body,
            sessionId,
            message: textOf(messages[messages.length - 1]),
          },
        }),
      }),
    [auditCriterionId, sessionId],
  );

  const errorMessage = useErrorMessage();
  const { messages, sendMessage, status, error, stop } = useChat<UIMessage<Meta>>({
    id: sessionId,
    messages: toUIMessages(session),
    transport,
    onFinish: () => onFinished(),
  });
  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, status]);

  const send = () => {
    if (busy || !providerId) return;
    void sendMessage(
      { text: input.trim() || t("defaultQuestion") },
      { body: { providerId, model } },
    );
    setInput("");
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-48 flex-1 space-y-4 overflow-y-auto p-1">
        {messages.length === 0 && (
          <div className="text-muted-foreground rounded-xl border border-dashed p-4 text-sm">
            {t("intro")}
          </div>
        )}
        {messages.map((m) => {
          const text = textOf(m);
          if (m.metadata?.error) {
            return (
              <div
                key={m.id}
                className="border-destructive/30 bg-destructive/5 text-destructive flex items-start gap-2 rounded-lg border p-3 text-sm"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <span className="break-words">
                  {t("errorPrefix")} {text}
                </span>
              </div>
            );
          }
          return m.role === "user" ? (
            <div
              key={m.id}
              className="bg-primary text-primary-foreground ml-auto max-w-[85%] rounded-2xl rounded-br-sm px-3.5 py-2 text-sm whitespace-pre-wrap"
            >
              {text}
            </div>
          ) : (
            <div key={m.id} className="flex gap-2">
              <span className="bg-muted mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full">
                <Bot className="size-4" />
              </span>
              <div className="bg-card min-w-0 flex-1 rounded-2xl rounded-tl-sm border px-3.5 py-2">
                {text ? <Markdown>{text}</Markdown> : <Spinner className="text-muted-foreground" />}
              </div>
            </div>
          );
        })}
        {status === "submitted" && (
          <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <Spinner /> {t("thinking")}
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="border-destructive/30 bg-destructive/5 text-destructive flex items-start gap-2 rounded-lg border p-3 text-sm"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span className="break-words">
              {t("errorPrefix")}{" "}
              {errorCode(error.message) ? errorMessage(errorCode(error.message)!) : error.message}
            </span>
          </div>
        )}
        <div ref={bottom} />
      </div>
      <form
        className="mt-3 space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={2}
          placeholder={t("placeholder")}
          aria-label={t("placeholder")}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground hidden text-xs sm:block">{t("enterHint")}</span>
          {busy ? (
            <Button type="button" variant="outline" size="sm" onClick={() => stop()}>
              <Square /> {t("stop")}
            </Button>
          ) : (
            <Button type="submit" size="sm" disabled={!providerId}>
              <Send /> {input.trim() ? t("send") : t("askGeneral")}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}

export function Assistant({
  auditCriterionId,
  providers,
  sessions,
  canConfigure,
}: {
  auditCriterionId: string;
  providers: AssistantProvider[];
  sessions: AssistantSession[];
  canConfigure: boolean;
}) {
  const t = useTranslations("ai");
  const format = useFormatter();
  const router = useRouter();
  const fallback = providers.find((p) => p.isDefault) ?? providers[0];
  const [sessionId, setSessionId] = useState<string>(() => sessions[0]?.id ?? newSessionId());
  const current = sessions.find((s) => s.id === sessionId);
  const initialProvider = providers.find((p) => p.id === current?.providerId) ?? fallback;
  const [providerId, setProviderId] = useState(initialProvider?.id ?? "");
  const [model, setModel] = useState(
    initialProvider && current && initialProvider.models.includes(current.model)
      ? current.model
      : (initialProvider?.defaultModel ?? ""),
  );
  const [showHistory, setShowHistory] = useState(false);

  if (providers.length === 0) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Bot />
          </EmptyMedia>
          <EmptyTitle>{t("noProviderTitle")}</EmptyTitle>
          <EmptyDescription>
            {canConfigure ? t("noProviderAdmin") : t("noProviderMember")}
          </EmptyDescription>
        </EmptyHeader>
        {canConfigure && (
          <EmptyContent>
            <Link href="/settings/ai-providers" className={buttonVariants({ size: "sm" })}>
              <Settings2 /> {t("configure")}
            </Link>
          </EmptyContent>
        )}
      </Empty>
    );
  }

  const selectModel = (value: string) => {
    const [pid, ...rest] = value.split("::");
    setProviderId(pid);
    setModel(rest.join("::"));
  };

  return (
    <div className="flex flex-col">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <NativeSelect
          value={`${providerId}::${model}`}
          onChange={(e) => selectModel(e.target.value)}
          className="w-full sm:w-auto sm:min-w-64"
          aria-label={t("model")}
        >
          {providers.map((p) => (
            <NativeSelectOptGroup key={p.id} label={p.name}>
              {p.models.map((m) => (
                <NativeSelectOption key={m} value={`${p.id}::${m}`}>
                  {m}
                </NativeSelectOption>
              ))}
            </NativeSelectOptGroup>
          ))}
        </NativeSelect>
        <div className="flex gap-2 sm:ml-auto">
          {sessions.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowHistory((v) => !v)}
              aria-expanded={showHistory}
            >
              <History /> {t("history", { count: sessions.length })}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSessionId(newSessionId());
              setShowHistory(false);
            }}
          >
            <Plus /> {t("newChat")}
          </Button>
        </div>
      </div>
      {showHistory && (
        <ul className="bg-card mb-3 max-h-56 divide-y overflow-y-auto rounded-lg border text-sm">
          {sessions.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => {
                  setSessionId(s.id);
                  setShowHistory(false);
                }}
                className={cn(
                  "hover:bg-accent flex w-full items-center gap-2 px-3 py-2 text-left",
                  s.id === sessionId && "bg-accent",
                )}
              >
                <span className="min-w-0 flex-1 truncate">{s.title || t("untitled")}</span>
                <span className="text-muted-foreground shrink-0 text-xs">
                  {format.relativeTime(new Date(s.updatedAt))}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Chat
        key={sessionId}
        auditCriterionId={auditCriterionId}
        session={current}
        sessionId={sessionId}
        providerId={providerId}
        model={model}
        onFinished={() => router.refresh()}
      />
    </div>
  );
}
