"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Bot, MoreHorizontal, Pencil, Plug, Plus, Star, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { FieldGroup } from "@/components/ui/field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { FormField } from "@/components/common/form-field";
import { SubmitButton } from "@/components/common/submit-button";
import { ConfirmDialog } from "@/components/common/confirm-button";
import {
  useActionToast,
  useErrorMessage,
  useFieldError,
} from "@/components/common/use-action-feedback";
import { PROVIDER_TYPES, SUGGESTED_MODELS, providerRequirements } from "@/lib/ai/registry";
import type { AIProviderDTO } from "@/lib/ai/providers";
import type { AIProviderType } from "@/generated/prisma/enums";
import {
  deleteAIProviderAction,
  saveAIProviderAction,
  setDefaultAIProviderAction,
  testAIProviderAction,
} from "@/server/actions/ai-providers";

function ProviderForm({ provider, onDone }: { provider?: AIProviderDTO; onDone: () => void }) {
  const t = useTranslations();
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const [state, action] = useActionState(saveAIProviderAction, null);
  const [type, setType] = useState<AIProviderType>(provider?.type ?? "ANTHROPIC");
  const [defaultModel, setDefaultModel] = useState(
    provider?.defaultModel ?? SUGGESTED_MODELS.ANTHROPIC[0],
  );
  const [models, setModels] = useState((provider?.models ?? SUGGESTED_MODELS.ANTHROPIC).join("\n"));
  const [enabled, setEnabled] = useState(provider?.enabled ?? true);
  const fe = state && !state.ok ? state.fieldErrors : undefined;
  const req = providerRequirements(type);

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(t("aiProviders.saved"));
      onDone();
    } else if (!state.fieldErrors) toast.error(errorMessage(state.error));
  }, [state, onDone, t, errorMessage]);

  const changeType = (next: AIProviderType) => {
    setType(next);
    if (!provider) {
      setDefaultModel(SUGGESTED_MODELS[next][0]);
      setModels(SUGGESTED_MODELS[next].join("\n"));
    }
  };

  return (
    <form action={action}>
      {provider && <input type="hidden" name="id" value={provider.id} />}
      <input type="hidden" name="enabled" value={enabled ? "on" : ""} />
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label={t("aiProviders.name")}
            htmlFor="p-name"
            required
            error={fieldError(fe, "name")}
          >
            <Input
              id="p-name"
              name="name"
              defaultValue={provider?.name}
              required
              maxLength={255}
              placeholder="Claude"
            />
          </FormField>
          <FormField label={t("aiProviders.type")} htmlFor="p-type" required>
            <NativeSelect
              id="p-type"
              name="type"
              value={type}
              onChange={(e) => changeType(e.target.value as AIProviderType)}
              className="w-full"
            >
              {PROVIDER_TYPES.map((pt) => (
                <NativeSelectOption key={pt} value={pt}>
                  {t(`aiProviders.types.${pt}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
        </div>
        <FormField
          label={t("aiProviders.apiKey")}
          htmlFor="p-key"
          required={req.apiKey && !provider?.hasApiKey}
          description={
            provider?.hasApiKey
              ? t("aiProviders.apiKeyKeep", { hint: provider.apiKeyHint ?? "" })
              : t("aiProviders.apiKeyHint")
          }
          error={fieldError(fe, "apiKey")}
        >
          <Input
            id="p-key"
            name="apiKey"
            type="password"
            autoComplete="off"
            placeholder={provider?.hasApiKey ? "••••••••" : "sk-…"}
          />
        </FormField>
        {provider?.hasApiKey && !req.apiKey && (
          <div className="flex items-center gap-2">
            <Checkbox id="p-clear" name="clearApiKey" />
            <Label htmlFor="p-clear" className="font-normal">
              {t("aiProviders.clearKey")}
            </Label>
          </div>
        )}
        <FormField
          label={t("aiProviders.baseUrl")}
          htmlFor="p-url"
          required={req.baseUrl}
          description={
            req.baseUrl ? t("aiProviders.baseUrlCompatible") : t("aiProviders.baseUrlOptional")
          }
          error={fieldError(fe, "baseUrl")}
        >
          <Input
            id="p-url"
            name="baseUrl"
            type="url"
            defaultValue={provider?.baseUrl ?? ""}
            placeholder={req.baseUrl ? "http://localhost:11434/v1" : ""}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label={t("aiProviders.defaultModel")}
            htmlFor="p-model"
            required
            error={fieldError(fe, "defaultModel")}
          >
            <Input
              id="p-model"
              name="defaultModel"
              value={defaultModel}
              onChange={(e) => setDefaultModel(e.target.value)}
              required
            />
          </FormField>
          <FormField
            label={t("aiProviders.models")}
            htmlFor="p-models"
            description={t("aiProviders.modelsHint")}
          >
            <Textarea
              id="p-models"
              name="models"
              value={models}
              onChange={(e) => setModels(e.target.value)}
              rows={3}
              className="font-mono text-xs"
            />
          </FormField>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={enabled} onCheckedChange={setEnabled} /> {t("aiProviders.enabled")}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox name="isDefault" defaultChecked={provider?.isDefault} />{" "}
            {t("aiProviders.isDefault")}
          </label>
        </div>
      </FieldGroup>
      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onDone}>
          {t("common.cancel")}
        </Button>
        <SubmitButton>{t("common.save")}</SubmitButton>
      </DialogFooter>
    </form>
  );
}

export function AIProvidersManager({ providers }: { providers: AIProviderDTO[] }) {
  const t = useTranslations();
  const toastResult = useActionToast();
  const errorMessage = useErrorMessage();
  const [editing, setEditing] = useState<AIProviderDTO | "new" | null>(null);
  const [deleting, setDeleting] = useState<AIProviderDTO | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [, start] = useTransition();

  const test = (p: AIProviderDTO) => {
    setTesting(p.id);
    start(async () => {
      const result = await testAIProviderAction(p.id);
      setTesting(null);
      if (result.ok)
        toast.success(t("aiProviders.testOk", { reply: result.data.reply.trim() || "OK" }));
      else {
        const detail = result.fieldErrors?._?.[0];
        toast.error(errorMessage(result.error), detail ? { description: detail } : undefined);
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setEditing("new")}>
          <Plus /> {t("aiProviders.add")}
        </Button>
      </div>
      {providers.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Bot />
            </EmptyMedia>
            <EmptyTitle>{t("aiProviders.emptyTitle")}</EmptyTitle>
            <EmptyDescription>{t("aiProviders.emptyText")}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => setEditing("new")}>
              <Plus /> {t("aiProviders.add")}
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {providers.map((p) => (
            <li key={p.id} className="bg-card flex flex-col gap-3 rounded-xl border p-4">
              <div className="flex items-start gap-3">
                <div className="bg-muted flex size-9 shrink-0 items-center justify-center rounded-lg">
                  <Bot className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate font-medium">{p.name}</span>
                    {p.isDefault && (
                      <Badge>
                        <Star className="size-3" /> {t("aiProviders.default")}
                      </Badge>
                    )}
                    {!p.enabled && <Badge variant="outline">{t("aiProviders.disabled")}</Badge>}
                  </div>
                  <div className="text-muted-foreground text-xs">
                    {t(`aiProviders.types.${p.type}`)}
                    {p.baseUrl && (
                      <>
                        {" "}
                        · <span className="break-all">{p.baseUrl}</span>
                      </>
                    )}
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button variant="ghost" size="icon-sm" aria-label={t("common.actions")} />
                    }
                  >
                    <MoreHorizontal />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => setEditing(p)}>
                      <Pencil /> {t("common.edit")}
                    </DropdownMenuItem>
                    {!p.isDefault && (
                      <DropdownMenuItem
                        onClick={() =>
                          start(async () => {
                            toastResult(
                              await setDefaultAIProviderAction(p.id),
                              t("aiProviders.defaultSet"),
                            );
                          })
                        }
                      >
                        <Star /> {t("aiProviders.makeDefault")}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onClick={() => setDeleting(p)}>
                      <Trash2 /> {t("common.delete")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="flex flex-wrap gap-1">
                {p.models.map((m) => (
                  <Badge
                    key={m}
                    variant={m === p.defaultModel ? "secondary" : "outline"}
                    className="font-mono text-[11px]"
                  >
                    {m}
                  </Badge>
                ))}
              </div>
              <div className="text-muted-foreground flex items-center justify-between gap-2 text-xs">
                <span>
                  {p.hasApiKey
                    ? t("aiProviders.keyStored", { hint: p.apiKeyHint ?? "" })
                    : t("aiProviders.noKey")}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => test(p)}
                  disabled={testing !== null}
                >
                  {testing === p.id ? <Spinner /> : <Plug />} {t("aiProviders.test")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing === "new" ? t("aiProviders.add") : t("aiProviders.edit")}
            </DialogTitle>
            <DialogDescription>{t("aiProviders.dialogDescription")}</DialogDescription>
          </DialogHeader>
          {editing !== null && (
            <ProviderForm
              key={editing === "new" ? "new" : editing.id}
              provider={editing === "new" ? undefined : editing}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t("aiProviders.deleteTitle")}
        description={deleting ? t("aiProviders.deleteText", { name: deleting.name }) : undefined}
        confirmLabel={t("common.delete")}
        successMessage={t("aiProviders.deleted")}
        onConfirm={() => deleteAIProviderAction(deleting!.id)}
      />
    </div>
  );
}
