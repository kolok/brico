import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { CriterionStatus } from "@/generated/prisma/enums";

export const STATUS_DOT: Record<CriterionStatus, string> = {
  NOT_HANDLED_YET: "bg-status-pending ring-1 ring-inset ring-foreground/15",
  NOT_COMPLIANT: "bg-status-noncompliant",
  PARTIALLY_COMPLIANT: "bg-status-partial",
  COMPLIANT: "bg-status-compliant",
  NOT_APPLICABLE: "bg-status-na",
};

export const STATUS_SOFT: Record<CriterionStatus, string> = {
  NOT_HANDLED_YET: "bg-muted text-muted-foreground border-border",
  NOT_COMPLIANT: "bg-status-noncompliant/10 text-status-noncompliant border-status-noncompliant/30",
  PARTIALLY_COMPLIANT:
    "bg-status-partial/15 text-amber-700 dark:text-status-partial border-status-partial/40",
  COMPLIANT: "bg-status-compliant/10 text-status-compliant border-status-compliant/30",
  NOT_APPLICABLE: "bg-status-na/10 text-status-na border-status-na/30",
};

export function StatusDot({ status, className }: { status: CriterionStatus; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-2.5 shrink-0 rounded-full", STATUS_DOT[status], className)}
    />
  );
}

export function StatusBadge({
  status,
  className,
}: {
  status: CriterionStatus;
  className?: string;
}) {
  const t = useTranslations("status");
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        STATUS_SOFT[status],
        className,
      )}
    >
      <StatusDot status={status} className="size-2" />
      {t(status)}
    </span>
  );
}
