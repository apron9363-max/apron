import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

/**
 * SMTP email transport. Configured entirely via environment variables so the
 * provider (Gmail, Zoho, Mailgun SMTP, etc.) can be swapped without code
 * changes:
 *
 *   SMTP_HOST, SMTP_PORT, SMTP_SECURE ("true" | "false"),
 *   SMTP_USER, SMTP_PASS, MAIL_FROM, MAIL_FROM_NAME
 *
 * When the credentials are absent the transport is skipped and callers get a
 * non-fatal `{ ok: false, skipped: true }` result, so account creation never
 * fails just because email is not configured.
 */

let cachedTransport: Transporter | null = null;

export function isMailerConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS,
  );
}

function getTransport(): Transporter | null {
  if (!isMailerConfigured()) return null;
  if (cachedTransport) return cachedTransport;
  const port = Number(process.env.SMTP_PORT ?? 587);
  const secure =
    process.env.SMTP_SECURE != null
      ? process.env.SMTP_SECURE === "true"
      : port === 465;
  cachedTransport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  return cachedTransport;
}

export interface SendMailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export type SendMailResult =
  | { ok: true }
  | { ok: false; skipped?: boolean; error: string };

export async function sendMail(input: SendMailInput): Promise<SendMailResult> {
  const transport = getTransport();
  if (!transport) {
    return { ok: false, skipped: true, error: "Email is not configured" };
  }
  try {
    const from = process.env.MAIL_FROM || process.env.SMTP_USER || "";
    const fromName = process.env.MAIL_FROM_NAME || "Sherryblossom";
    await transport.sendMail({
      from: from ? `${fromName} <${from}>` : fromName,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Failed to send email",
    };
  }
}
