import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AuthShell } from "@/components/auth/auth-card";
import { GitHubButton, OrDivider } from "@/components/auth/github-button";
import { SignupForm } from "@/components/auth/signup-form";
import { githubEnabled } from "@/auth";
import { getCurrentUser } from "@/lib/session";

export async function generateMetadata() {
  const t = await getTranslations("auth");
  return { title: t("signUp") };
}

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  const t = await getTranslations("auth");
  return (
    <AuthShell
      title={t("createAccount")}
      description={t("signUpDescription")}
      footer={
        <>
          {t("haveAccount")}{" "}
          <Link
            href="/login"
            className="text-foreground font-medium underline-offset-4 hover:underline"
          >
            {t("signIn")}
          </Link>
        </>
      }
    >
      {githubEnabled && (
        <>
          <GitHubButton callbackUrl="/onboarding" />
          <OrDivider />
        </>
      )}
      <SignupForm />
    </AuthShell>
  );
}
