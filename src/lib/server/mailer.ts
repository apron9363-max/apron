import "server-only";
import { Resend } from "resend";

/**
 * Outbound email transport powered by Resend.
 *
 * Configured entirely via environment variables:
 *
 *   RESEND_API_KEY   – Resend API key (required to enable sending)
 *   MAIL_FROM        – verified sender address (e.g. "hello@yourdomain.com")
 *   MAIL_FROM_NAME   – display name for the sender (defaults to "Sherryblossom")
 *
 * When `RESEND_API_KEY` is absent the transport is skipped and callers get a
 * non-fatal `{ ok: false, skipped: true }` result, so account creation and
 * other flows never fail just because email is not configured.
 */

let cachedClient: Resend | null = null;

export function isMailerConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

function getClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  if (cachedClient) return cachedClient;
  cachedClient = new Resend(apiKey);
  return cachedClient;
}

function formatFrom(): string {
  // Resend's shared test sender works without a verified domain, so it is a
  // safe fallback during local development.
  const from = (process.env.MAIL_FROM || "onboarding@resend.dev").trim();
  const name = (process.env.MAIL_FROM_NAME || "Sherryblossom").trim();
  return `${name} <${from}>`;
}

export interface SendMailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

export type SendMailResult =
  | { ok: true; id?: string }
  | { ok: false; skipped?: boolean; error: string };

export async function sendMail(input: SendMailInput): Promise<SendMailResult> {
  const client = getClient();
  if (!client) {
    return { ok: false, skipped: true, error: "Email is not configured" };
  }
  try {
    const { data, error } = await client.emails.send({
      from: formatFrom(),
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      replyTo: input.replyTo,
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true, id: data?.id };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Failed to send email",
    };
  }
}
