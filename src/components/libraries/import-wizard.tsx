"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useErrorMessage } from "@/components/common/use-action-feedback";
import { cn } from "@/lib/utils";
import type { ImportPlan, ImportSummary } from "@/server/import";
import { applyImportAction, previewImportAction } from "@/server/actions/libraries";

type Mode = "file" | "existing" | "new";

export function ImportWizard({
  scope,
  libraries,
  basePath,
  initialLibraryId,
}: {
  scope: "org" | "global";
  libraries: { id: string; name: string }[];
  basePath: string;
  initialLibraryId?: string;
}) {
  const t = useTranslations("import");
  const tv = useTranslations("validation");
  const errorMessage = useErrorMessage();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [mode, setMode] = useState<Mode>(initialLibraryId ? "existing" : "file");
  const [libraryId, setLibraryId] = useState(initialLibraryId ?? libraries[0]?.id ?? "");
  const [newName, setNewName] = useState("");
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [summary, setSummary] = useState<(ImportSummary & { basePath: string }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const buildForm = () => {
    const fd = new FormData();
    fd.set("scope", scope);
    fd.set("mode", mode);
    fd.set("libraryId", libraryId);
    fd.set("newLibraryName", newName);
    if (file) fd.set("file", file);
    return fd;
  };

  const describeError = (code: string, details?: Record<string, string[]>) => {
    const detail = details ? Object.values(details).flat()[0] : undefined;
    if (detail && detail !== code)
      return `${errorMessage(code)} — ${tv.has(detail as never) ? tv(detail as never) : detail}`;
    return errorMessage(code);
  };

  const analyse = () =>
    start(async () => {
      setError(null);
      const result = await previewImportAction(buildForm());
      if (result.ok) setPlan(result.data);
      else setError(describeError(result.error, result.fieldErrors));
    });

  const confirm = () =>
    start(async () => {
      setError(null);
      const result = await applyImportAction(buildForm());
      if (result.ok) setSummary(result.data);
      else setError(describeError(result.error, result.fieldErrors));
    });

  const reset = () => {
    setPlan(null);
    setSummary(null);
    setError(null);
  };

  const steps = [t("stepFile"), t("stepPreview"), t("stepDone")];
  const step = summary ? 2 : plan ? 1 : 0;

  return (
    <div className="space-y-6">
      <ol className="flex flex-wrap items-center gap-2 text-sm">
        {steps.map((label, i) => (
          <li key={label} className="flex items-center gap-2">
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-full border text-xs font-medium",
                i <= step
                  ? "border-primary bg-primary text-primary-foreground"
                  : "text-muted-foreground",
              )}
            >
              {i + 1}
            </span>
            <span className={cn(i === step ? "font-medium" : "text-muted-foreground")}>
              {label}
            </span>
            {i < steps.length - 1 && <span className="bg-border mx-1 h-px w-6" />}
          </li>
        ))}
      </ol>

      {error && (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive/5 text-destructive flex items-start gap-2 rounded-lg border p-3 text-sm"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {error}
        </div>
      )}

      {step === 0 && (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-3">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const f = e.dataTransfer.files[0];
                if (f) setFile(f);
              }}
              className={cn(
                "hover:border-primary/50 hover:bg-accent/30 flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-8 text-center transition-colors",
                dragging && "border-primary bg-accent/40",
              )}
            >
              {file ? (
                <FileSpreadsheet className="text-primary size-8" />
              ) : (
                <Upload className="text-muted-foreground size-8" />
              )}
              <span className="font-medium">{file ? file.name : t("dropzone")}</span>
              <span className="text-muted-foreground text-xs">
                {file ? `${Math.ceil(file.size / 1024)} kB` : t("formats")}
              </span>
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="sr-only"
              aria-label={t("dropzone")}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />

            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-medium">{t("target")}</legend>
              {(
                [
                  ["file", t("modeFile"), t("modeFileHint")],
                  ["existing", t("modeExisting"), t("modeExistingHint")],
                  ["new", t("modeNew"), t("modeNewHint")],
                ] as const
              ).map(([value, label, hint]) => (
                <label
                  key={value}
                  className={cn(
                    "hover:bg-accent/30 flex cursor-pointer gap-3 rounded-lg border p-3",
                    mode === value && "border-primary ring-primary/15 ring-2",
                    value === "existing" &&
                      libraries.length === 0 &&
                      "pointer-events-none opacity-50",
                  )}
                >
                  <input
                    type="radio"
                    name="mode"
                    value={value}
                    checked={mode === value}
                    onChange={() => setMode(value)}
                    className="accent-primary mt-1"
                    disabled={value === "existing" && libraries.length === 0}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{label}</span>
                    <span className="text-muted-foreground block text-xs">{hint}</span>
                    {value === "existing" && mode === "existing" && (
                      <NativeSelect
                        value={libraryId}
                        onChange={(e) => setLibraryId(e.target.value)}
                        className="mt-2 w-full"
                        aria-label={t("modeExisting")}
                      >
                        {libraries.map((l) => (
                          <NativeSelectOption key={l.id} value={l.id}>
                            {l.name}
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                    )}
                    {value === "new" && mode === "new" && (
                      <Input
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        className="mt-2"
                        placeholder={t("newNamePlaceholder")}
                        aria-label={t("modeNew")}
                      />
                    )}
                  </span>
                </label>
              ))}
            </fieldset>

            <Button
              onClick={analyse}
              disabled={!file || pending || (mode === "new" && !newName.trim())}
            >
              {pending && <Spinner />} {t("analyse")}
            </Button>
          </div>

          <aside className="bg-muted/30 space-y-3 rounded-xl border p-4 text-sm lg:col-span-2">
            <h2 className="font-medium">{t("formatTitle")}</h2>
            <p className="text-muted-foreground">{t("formatText")}</p>
            <ul className="space-y-1.5">
              {(["public_id", "name", "description", "tags", "audit_library"] as const).map(
                (col) => (
                  <li key={col} className="flex gap-2">
                    <code className="bg-muted shrink-0 rounded px-1.5 py-0.5 text-xs">{col}</code>
                    <span className="text-muted-foreground">{t(`columns.${col}`)}</span>
                  </li>
                ),
              )}
            </ul>
            <a
              href="/samples/referentiel-exemple.csv"
              download
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Download /> {t("downloadSample")}
            </a>
          </aside>
        </div>
      )}

      {step === 1 && plan && (
        <div className="space-y-6">
          <div className="bg-card overflow-x-auto rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("library")}</TableHead>
                  <TableHead className="text-right">{t("toCreate")}</TableHead>
                  <TableHead className="text-right">{t("toUpdate")}</TableHead>
                  <TableHead className="text-right">{t("unchanged")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plan.libraries.map((l) => (
                  <TableRow key={l.key}>
                    <TableCell className="font-medium">
                      {l.name}{" "}
                      {l.isNew && (
                        <Badge variant="secondary" className="ml-1">
                          {t("newLibrary")}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{l.toCreate}</TableCell>
                    <TableCell className="text-right tabular-nums">{l.toUpdate}</TableCell>
                    <TableCell className="text-muted-foreground text-right tabular-nums">
                      {l.unchanged}
                    </TableCell>
                  </TableRow>
                ))}
                {plan.libraries.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-muted-foreground text-center">
                      {t("nothingToImport")}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {plan.errors.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-destructive flex items-center gap-2 font-medium">
                <AlertTriangle className="size-4" />{" "}
                {t("errorsTitle", { count: plan.errors.length })}
              </h2>
              <p className="text-muted-foreground text-sm">{t("errorsText")}</p>
              <ul className="bg-card max-h-72 divide-y overflow-y-auto rounded-xl border text-sm">
                {plan.errors.slice(0, 200).map((e, i) => (
                  <li key={i} className="flex flex-wrap gap-x-3 px-3 py-2">
                    <span className="text-muted-foreground font-mono text-xs">
                      {t("line", { line: e.line })}
                    </span>
                    <code className="text-xs">{e.field}</code>
                    <span>{tv.has(e.code as never) ? tv(e.code as never) : e.code}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button variant="outline" onClick={reset} disabled={pending}>
              {t("back")}
            </Button>
            <Button
              onClick={confirm}
              disabled={
                pending ||
                plan.errors.length > 0 ||
                plan.libraries.every((l) => l.toCreate + l.toUpdate === 0 && !l.isNew)
              }
            >
              {pending && <Spinner />} {t("confirm")}
            </Button>
          </div>
        </div>
      )}

      {step === 2 && summary && (
        <div className="bg-card flex flex-col items-center gap-4 rounded-xl border p-8 text-center">
          <CheckCircle2 className="text-status-compliant size-10" />
          <h2 className="text-lg font-semibold">{t("doneTitle")}</h2>
          <p className="text-muted-foreground text-sm">
            {t("doneText", { created: summary.created, updated: summary.updated })}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {summary.libraries.map((l) => (
              <Link
                key={l.id}
                href={`${summary.basePath}/${l.slug}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                {l.name}
              </Link>
            ))}
          </div>
          <Button
            variant="ghost"
            onClick={() => {
              reset();
              setFile(null);
            }}
          >
            {t("importAnother")}
          </Button>
          <Link href={basePath} className="text-primary text-sm hover:underline">
            {t("backToLibraries")}
          </Link>
        </div>
      )}
    </div>
  );
}
