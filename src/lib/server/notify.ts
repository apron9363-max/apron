import "server-only";
import { createNotification } from "@/lib/firestore";
import { sendMail } from "@/lib/server/mailer";
import { buildNotificationEmail } from "@/lib/server/emails";
import { SITE_URL } from "@/lib/constants";
import type { NotificationKind } from "@/types";

export interface NotifyUserInput {
  userId: string;
  /** Recipient email. When absent (or blank) only the in-app notification runs. */
  email?: string | null;
  /** Recipient display name, used to personalise the email greeting. */
  name?: string | null;
  title: string;
  body: string;
  kind: NotificationKind;
  /** Optional call-to-action button label. */
  actionLabel?: string;
  /** App-relative path the call-to-action links to, e.g. "/wallet". */
  actionPath?: string;
}

/**
 * Create an in-app notification and send the matching email through Resend.
 *
 * Both steps are best-effort: the caller's primary action (approving a deposit,
 * activating a plan, ...) must never fail because notification delivery failed.
 */
export async function notifyUser(input: NotifyUserInput): Promise<void> {
  try {
    await createNotification({
      userId: input.userId,
      title: input.title,
      body: input.body,
      kind: input.kind,
      read: false,
      createdAt: Date.now(),
    });
  } catch {
    // In-app notification is best-effort.
  }

  const email = input.email?.trim();
  if (!email) return;

  try {
    const mail = buildNotificationEmail({
      name: input.name?.trim() || "there",
      title: input.title,
      body: input.body,
      actionLabel: input.actionLabel,
      actionUrl: input.actionPath ? `${SITE_URL}${input.actionPath}` : undefined,
    });
    await sendMail({
      to: email,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
    });
  } catch {
    // Email is best-effort.
  }
}
