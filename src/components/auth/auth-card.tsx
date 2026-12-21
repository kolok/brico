import { Logo } from "@/components/layout/logo";

export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-4 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_50%_-10%,color-mix(in_oklch,var(--primary)_18%,transparent),transparent)]"
      />
      <Logo className="mb-8 text-lg" />
      <div className="bg-card/90 shadow-primary/5 w-full max-w-sm rounded-2xl border p-6 shadow-xl backdrop-blur sm:p-8">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-muted-foreground mt-1 text-sm">{description}</p>}
        <div className="mt-6">{children}</div>
      </div>
      {footer && <div className="text-muted-foreground mt-6 text-center text-sm">{footer}</div>}
    </div>
  );
}
