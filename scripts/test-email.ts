import "server-only";
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { isMailerConfigured, sendMail } from "@/lib/server/mailer";
import { buildNotificationEmail } from "@/lib/server/emails";

/**
 * Sends a real transactional email through Resend to confirm the integration is
 * wired correctly. Run with `npm run test:email`.
 *
 *   RESEND_API_KEY  – required
 *   MAIL_FROM       – optional (defaults to onboarding@resend.dev)
 *   MAIL_TEST_TO    – recipient (falls back to ADMIN_EMAIL)
 */
async function main() {
  console.log("== Resend email test ==");

  if (!isMailerConfigured()) {
    console.log(
      "[SKIP] RESEND_API_KEY is not set. Add it to .env.local to enable email.",
    );
    return;
  }

  const to = process.env.MAIL_TEST_TO || process.env.ADMIN_EMAIL;
  if (!to) {
    console.log(
      "[FAIL] No recipient. Set MAIL_TEST_TO (or ADMIN_EMAIL) to a real address.",
    );
    process.exitCode = 1;
    return;
  }

  const mail = buildNotificationEmail({
    name: "Test User",
    title: "Resend integration is working",
    body: "This is a test email sent from the Sherryblossom platform via Resend.",
    actionLabel: "Open the dashboard",
    actionUrl: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://sherryblossom.com"}/dashboard`,
  });

  console.log(`[..] Sending test email to ${to} ...`);
  const res = await sendMail({
    to,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
  });

  if (res.ok) {
    console.log(`[OK] Email sent (id=${res.id ?? "n/a"}).`);
  } else {
    console.log(`[FAIL] ${res.skipped ? "not configured" : res.error}`);
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
