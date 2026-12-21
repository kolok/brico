"use client";

import { useOptimistic, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { CRITERION_STATUSES } from "@/lib/kpi";
import { cn } from "@/lib/utils";
import type { CriterionStatus } from "@/generated/prisma/enums";
import { setCriterionStatusAction } from "@/server/actions/audits";
import { useActionToast } from "@/components/common/use-action-feedback";
import { STATUS_SOFT, StatusBadge, StatusDot } from "./status";

/** Inline, optimistic status picker (native select: accessible & mobile-friendly). */
export function StatusSelect({
  auditCriterionId,
  status,
  disabled,
  className,
  onChanged,
}: {
  auditCriterionId: string;
  status: CriterionStatus;
  disabled?: boolean;
  className?: string;
  onChanged?: (status: CriterionStatus) => void;
}) {
  const t = useTranslations("status");
  const router = useRouter();
  const toastResult = useActionToast();
  const [pending, start] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(status);

  if (disabled) return <StatusBadge status={status} className={className} />;

  return (
    <label className={cn("relative inline-flex items-center", className)}>
      <span className="sr-only">{t("label")}</span>
      <StatusDot status={optimistic} className="pointer-events-none absolute left-2.5" />
      <select
        value={optimistic}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value as CriterionStatus;
          start(async () => {
            setOptimistic(next);
            const result = await setCriterionStatusAction(auditCriterionId, next);
            if (toastResult(result)) {
              onChanged?.(next);
              router.refresh();
            }
          });
        }}
        className={cn(
          "focus-visible:ring-ring/50 h-8 w-full cursor-pointer appearance-none rounded-full border py-0 pr-7 pl-7 text-xs font-medium outline-none focus-visible:ring-3 disabled:opacity-60",
          STATUS_SOFT[optimistic],
        )}
      >
        {CRITERION_STATUSES.map((s) => (
          <option key={s} value={s}>
            {t(s)}
          </option>
        ))}
      </select>
      <svg
        aria-hidden
        viewBox="0 0 16 16"
        className="pointer-events-none absolute right-2.5 size-3 opacity-60"
        fill="currentColor"
      >
        <path d="M4 6l4 4 4-4z" />
      </svg>
    </label>
  );
}
