import "server-only";
import nodemailer from "nodemailer";

type Mail = { to: string; subject: string; text: string };

/** Send an email via SMTP when configured, otherwise log it (development). */
export async function sendMail(mail: Mail): Promise<void> {
  const host = process.env.SMTP_HOST;
  if (!host) {
    console.info(
      `[mail] SMTP not configured — would send to ${mail.to}\n${mail.subject}\n${mail.text}`,
    );
    return;
  }
  const transport = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
      : undefined,
  });
  await transport.sendMail({
    from: process.env.SMTP_FROM ?? "COSQUA <no-reply@cosqua.local>",
    ...mail,
  });
}
