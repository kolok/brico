import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Bot, FileSpreadsheet, Gauge, ShieldCheck, Users } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Logo } from "@/components/layout/logo";
import { getCurrentUser } from "@/lib/session";

export default async function LandingPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  const t = await getTranslations("landing");
  const features = [
    { icon: FileSpreadsheet, title: t("f1Title"), text: t("f1Text") },
    { icon: Gauge, title: t("f2Title"), text: t("f2Text") },
    { icon: Bot, title: t("f3Title"), text: t("f3Text") },
    { icon: Users, title: t("f4Title"), text: t("f4Text") },
  ];
  return (
    <div className="relative min-h-svh overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(70rem_35rem_at_50%_-15%,color-mix(in_oklch,var(--primary)_22%,transparent),transparent)]"
      />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link href="/login" className={buttonVariants({ variant: "ghost" })}>
            {t("signIn")}
          </Link>
          <Link href="/signup" className={buttonVariants()}>
            {t("getStarted")}
          </Link>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <section className="flex flex-col items-center py-16 text-center sm:py-24">
          <span className="bg-card/70 text-muted-foreground inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs backdrop-blur">
            <ShieldCheck className="text-primary size-3.5" /> {t("badge")}
          </span>
          <h1 className="mt-6 max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            {t("title")}
          </h1>
          <p className="text-muted-foreground mt-5 max-w-2xl text-base text-pretty sm:text-lg">
            {t("subtitle")}
          </p>
          <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <Link href="/signup" className={buttonVariants({ size: "lg", className: "h-11 px-6" })}>
              {t("getStarted")}
            </Link>
            <Link
              href="/login"
              className={buttonVariants({ size: "lg", variant: "outline", className: "h-11 px-6" })}
            >
              {t("signIn")}
            </Link>
          </div>
        </section>
        <section className="grid gap-4 pb-24 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="bg-card/70 rounded-2xl border p-5 backdrop-blur">
              <f.icon className="text-primary size-5" />
              <h2 className="mt-3 font-medium">{f.title}</h2>
              <p className="text-muted-foreground mt-1 text-sm">{f.text}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
