import { useTranslations } from "next-intl";
import { CRITERION_STATUSES, type AuditKpis } from "@/lib/kpi";
import { cn } from "@/lib/utils";
import { STATUS_DOT } from "./status";

/** Stacked bar of criteria by status. */
export function StatusBar({ kpis, className }: { kpis: AuditKpis; className?: string }) {
  const t = useTranslations("status");
  const total = kpis.counts.ALL || 1;
  const order = [
    "COMPLIANT",
    "PARTIALLY_COMPLIANT",
    "NOT_COMPLIANT",
    "NOT_APPLICABLE",
    "NOT_HANDLED_YET",
  ] as const;
  return (
    <div
      className={cn("bg-muted flex h-2.5 w-full overflow-hidden rounded-full", className)}
      role="img"
      aria-label={order.map((s) => `${t(s)}: ${kpis.counts[s]}`).join(", ")}
    >
      {order.map((s) =>
        kpis.counts[s] ? (
          <div
            key={s}
            className={cn("h-full", STATUS_DOT[s], "ring-0")}
            style={{ width: `${(kpis.counts[s] / total) * 100}%` }}
          />
        ) : null,
      )}
    </div>
  );
}

export function StatusLegend({ kpis }: { kpis: AuditKpis }) {
  const t = useTranslations("status");
  return (
    <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
      {CRITERION_STATUSES.map((s) => (
        <li key={s} className="flex items-center gap-1.5">
          <span className={cn("size-2 rounded-full", STATUS_DOT[s])} />
          {t(s)} <span className="text-foreground font-medium tabular-nums">{kpis.counts[s]}</span>
        </li>
      ))}
    </ul>
  );
}

function Metric({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: string;
}) {
  return (
    <div className="bg-card rounded-xl border p-4">
      <div className="text-muted-foreground text-xs font-medium">{label}</div>
      <div className={cn("mt-1 text-2xl font-semibold tabular-nums", accent)}>{value}</div>
      {hint && <div className="text-muted-foreground mt-0.5 text-xs">{hint}</div>}
    </div>
  );
}

export function formatPercent(n: number) {
  return `${Number.isInteger(n) ? n : n.toFixed(1)} %`;
}

/** KPI cards + stacked bar for an audit. */
export function AuditKpiPanel({ kpis }: { kpis: AuditKpis }) {
  const t = useTranslations("audits.kpi");
  const handled = kpis.counts.ALL - kpis.counts.NOT_HANDLED_YET;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric
          label={t("completion")}
          value={formatPercent(kpis.completion)}
          hint={t("handled", { handled, total: kpis.counts.ALL })}
        />
        <Metric
          label={t("compliant")}
          value={formatPercent(kpis.compliance.compliant)}
          accent="text-status-compliant"
        />
        <Metric
          label={t("partial")}
          value={formatPercent(kpis.compliance.partiallyCompliant)}
          accent="text-amber-600 dark:text-status-partial"
        />
        <Metric
          label={t("nonCompliant")}
          value={String(kpis.counts.NOT_COMPLIANT)}
          accent="text-status-noncompliant"
          hint={t("criteria")}
        />
      </div>
      <div className="bg-card space-y-2 rounded-xl border p-4">
        <StatusBar kpis={kpis} />
        <StatusLegend kpis={kpis} />
      </div>
    </div>
  );
}

/** Compact progress used in lists/cards. */
export function CompactKpi({ kpis }: { kpis: AuditKpis }) {
  const t = useTranslations("audits.kpi");
  return (
    <div className="space-y-1.5">
      <StatusBar kpis={kpis} className="h-1.5" />
      <div className="text-muted-foreground flex justify-between text-xs tabular-nums">
        <span>{t("completionShort", { value: formatPercent(kpis.completion) })}</span>
        <span>{t("complianceShort", { value: formatPercent(kpis.compliance.compliant) })}</span>
      </div>
    </div>
  );
}
