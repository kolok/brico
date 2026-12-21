"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { MessageSquare, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { CRITERION_STATUSES } from "@/lib/kpi";
import type { CriterionStatus } from "@/generated/prisma/enums";
import { StatusSelect } from "./status-select";

export type CriterionRow = {
  id: string;
  publicId: string;
  name: string;
  status: CriterionStatus;
  tags: string[];
  comments: number;
};

export function CriteriaTable({
  rows,
  basePath,
  canUpdate,
}: {
  rows: CriterionRow[];
  basePath: string;
  canUpdate: boolean;
}) {
  const t = useTranslations();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"" | CriterionStatus>("");
  const [tag, setTag] = useState("");

  const tags = useMemo(
    () => [...new Set(rows.flatMap((r) => r.tags))].sort((a, b) => a.localeCompare(b)),
    [rows],
  );
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!status || r.status === status) &&
        (!tag || r.tags.includes(tag)) &&
        (!q || r.publicId.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)),
    );
  }, [rows, query, status, tag]);
  const hasFilters = Boolean(query || status || tag);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative w-full sm:max-w-xs">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("criteria.search")}
            className="pl-8"
          />
        </div>
        <NativeSelect
          value={status}
          onChange={(e) => setStatus(e.target.value as CriterionStatus | "")}
          className="w-full sm:w-52"
          aria-label={t("criteria.filterStatus")}
        >
          <NativeSelectOption value="">{t("criteria.allStatuses")}</NativeSelectOption>
          {CRITERION_STATUSES.map((s) => (
            <NativeSelectOption key={s} value={s}>
              {t(`status.${s}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {tags.length > 0 && (
          <NativeSelect
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            className="w-full sm:w-44"
            aria-label={t("criteria.filterTag")}
          >
            <NativeSelectOption value="">{t("criteria.allTags")}</NativeSelectOption>
            {tags.map((tg) => (
              <NativeSelectOption key={tg} value={tg}>
                {tg}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setQuery("");
              setStatus("");
              setTag("");
            }}
          >
            <X /> {t("criteria.clearFilters")}
          </Button>
        )}
        <span className="text-muted-foreground text-xs sm:ml-auto">
          {t("criteria.shown", { shown: filtered.length, total: rows.length })}
        </span>
      </div>

      {filtered.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>{t("criteria.noMatch")}</EmptyTitle>
            <EmptyDescription>{t("criteria.noMatchText")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="bg-card divide-y overflow-hidden rounded-xl border">
          {filtered.map((r) => (
            <li
              key={r.id}
              className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:gap-4 sm:px-4"
            >
              <Link href={`${basePath}/criteria/${r.id}`} className="group min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-muted-foreground shrink-0 font-mono text-xs">
                    {r.publicId}
                  </span>
                  <span className="font-medium group-hover:underline">{r.name}</span>
                </div>
                {(r.tags.length > 0 || r.comments > 0) && (
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {r.tags.map((tg) => (
                      <Badge key={tg} variant="outline" className="text-[11px]">
                        {tg}
                      </Badge>
                    ))}
                    {r.comments > 0 && (
                      <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                        <MessageSquare className="size-3" /> {r.comments}
                      </span>
                    )}
                  </div>
                )}
              </Link>
              <StatusSelect
                auditCriterionId={r.id}
                status={r.status}
                disabled={!canUpdate}
                className="w-full sm:w-56"
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
