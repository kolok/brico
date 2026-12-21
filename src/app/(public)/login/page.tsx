import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AuthShell } from "@/components/auth/auth-card";
import { GitHubButton, OrDivider } from "@/components/auth/github-button";
import { LoginForm } from "@/components/auth/login-form";
import { githubEnabled } from "@/auth";
import { getCurrentUser } from "@/lib/session";

export async function generateMetadata() {
  const t = await getTranslations("auth");
  return { title: t("signIn") };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getCurrentUser()) redirect("/dashboard");
  const t = await getTranslations("auth");
  const sp = await searchParams;
  const callbackUrl = typeof sp.callbackUrl === "string" ? sp.callbackUrl : undefined;
  const authError =
    typeof sp.error === "string"
      ? sp.error === "OAuthAccountNotLinked"
        ? "account_not_linked"
        : "oauth_error"
      : undefined;
  return (
    <AuthShell
      title={t("welcomeBack")}
      description={t("signInDescription")}
      footer={
        <>
          {t("noAccount")}{" "}
          <Link
            href="/signup"
            className="text-foreground font-medium underline-offset-4 hover:underline"
          >
            {t("signUp")}
          </Link>
        </>
      }
    >
      {githubEnabled && (
        <>
          <GitHubButton callbackUrl={callbackUrl} />
          <OrDivider />
        </>
      )}
      <LoginForm callbackUrl={callbackUrl} initialError={authError} />
    </AuthShell>
  );
}
