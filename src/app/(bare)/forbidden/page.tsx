import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ShieldAlert } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default async function ForbiddenPage() {
  const t = await getTranslations("errorsPage");
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 px-4 text-center">
      <ShieldAlert className="text-destructive size-10" />
      <h1 className="text-2xl font-semibold">{t("forbiddenTitle")}</h1>
      <p className="text-muted-foreground max-w-md">{t("forbiddenText")}</p>
      <Link href="/dashboard" className={buttonVariants()}>
        {t("backHome")}
      </Link>
    </div>
  );
}
