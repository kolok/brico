import { getTranslations } from "next-intl/server";
import { AuthShell } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/password-forms";

export default async function ResetPasswordPage({ params }: PageProps<"/reset-password/[token]">) {
  const { token } = await params;
  const t = await getTranslations("auth");
  return (
    <AuthShell title={t("resetPassword")} description={t("resetDescription")}>
      <ResetPasswordForm token={token} />
    </AuthShell>
  );
}
