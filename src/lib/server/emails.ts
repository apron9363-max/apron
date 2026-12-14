import "server-only";
import { SITE_URL } from "@/lib/constants";

/** Brand red background, matching the app's auth screens. */
const EMAIL_BG = "#C0392B";
/** Absolute URL of the brand logo, shown at the top of every email body. */
const LOGO_URL = `${SITE_URL}/icon-512.png`;

export interface CoachWelcomeEmailInput {
  name: string;
  email: string;
  password: string;
  referralCode: string;
  /** Absolute URL of the coach sign-in page. */
  loginUrl: string;
  /** Public site base URL, used to build the referral link. */
  siteUrl: string;
}

export interface BuiltEmail {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Welcome email sent to a coach when an administrator registers their account.
 * Contains the credentials they need to sign in to the coach dashboard.
 */
export function buildCoachWelcomeEmail(
  input: CoachWelcomeEmailInput,
): BuiltEmail {
  const { name, email, password, referralCode, loginUrl, siteUrl } = input;
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safePassword = escapeHtml(password);
  const referralLink = `${siteUrl}/register?ref_name=${encodeURIComponent(name)}`;

  const subject = "Your Sherryblossom coach account is ready";

  const text = [
    `Welcome, ${name}!`,
    "",
    "An administrator has created a coach account for you on Sherryblossom.",
    "",
    "Your sign-in details:",
    `  Email: ${email}`,
    `  Temporary password: ${password}`,
    "",
    `Sign in here: ${loginUrl}`,
    "",
    "As a coach you can access the full dashboard, complete tasks, manage your",
    "wallet, and share your referral link to earn commission.",
    "",
    `Your referral link: ${referralLink}`,
    `Your referral code: ${referralCode}`,
    "",
    "For your security, please change your password after your first sign-in.",
    "",
    "— The Sherryblossom Team",
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background-color:${EMAIL_BG};font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${EMAIL_BG};padding:24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#1a1220;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,0.08);">
            <tr>
              <td style="padding:28px 32px 8px;">
                <img src="${LOGO_URL}" width="52" height="52" alt="Sherryblossom" style="display:block;border:0;outline:none;width:52px;height:52px;" />
                <div style="margin-top:10px;color:#e7b76a;font-size:20px;font-weight:bold;letter-spacing:0.5px;">Sherryblossom</div>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 0;">
                <h1 style="margin:0;color:#ffffff;font-size:22px;">Welcome, ${safeName}!</h1>
                <p style="margin:12px 0 0;color:rgba(255,255,255,0.7);font-size:14px;line-height:1.6;">
                  An administrator has created a <strong style="color:#e7b76a;">coach account</strong> for you on Sherryblossom.
                  Use the credentials below to sign in to your coach dashboard.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px 0;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:12px;">
                  <tr>
                    <td style="padding:16px 18px;color:rgba(255,255,255,0.6);font-size:13px;">Email</td>
                    <td style="padding:16px 18px;color:#ffffff;font-size:14px;font-weight:bold;text-align:right;">${safeEmail}</td>
                  </tr>
                  <tr>
                    <td style="padding:0 18px 16px;color:rgba(255,255,255,0.6);font-size:13px;">Temporary password</td>
                    <td style="padding:0 18px 16px;color:#e7b76a;font-size:14px;font-weight:bold;text-align:right;font-family:monospace;">${safePassword}</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:22px 32px 0;">
                <a href="${loginUrl}" style="display:inline-block;background-color:#e7b76a;color:#1a1220;font-weight:bold;font-size:14px;text-decoration:none;padding:12px 24px;border-radius:10px;">Sign in to your dashboard</a>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px 0;">
                <p style="margin:0;color:rgba(255,255,255,0.7);font-size:13px;line-height:1.6;">
                  Your referral link: <br />
                  <a href="${referralLink}" style="color:#e7b76a;word-break:break-all;">${referralLink}</a><br />
                  Referral code: <strong style="color:#ffffff;">${referralCode}</strong>
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px 28px;">
                <p style="margin:0;color:rgba(255,255,255,0.5);font-size:12px;line-height:1.6;">
                  For your security, please change your password after your first sign-in.
                </p>
                <p style="margin:16px 0 0;color:rgba(255,255,255,0.4);font-size:12px;">— The Sherryblossom Team</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}

export interface NotificationEmailInput {
  /** Recipient's display name. */
  name: string;
  /** Short headline, e.g. "Deposit approved". */
  title: string;
  /** One or two sentence explanation of what happened. */
  body: string;
  /** Optional call-to-action button. */
  actionLabel?: string;
  /** Absolute URL the call-to-action button links to. */
  actionUrl?: string;
}

/**
 * Generic transactional email used for account notifications (deposits,
 * withdrawals, plan activations, ...). Mirrors the coach welcome email's
 * branding so every message a member receives looks consistent.
 */
export function buildNotificationEmail(
  input: NotificationEmailInput,
): BuiltEmail {
  const { name, title, body, actionLabel, actionUrl } = input;
  const safeName = escapeHtml(name);
  const safeTitle = escapeHtml(title);
  const safeBody = escapeHtml(body);

  const text = [
    `Hi ${name},`,
    "",
    title,
    "",
    body,
    "",
    ...(actionLabel && actionUrl ? [`${actionLabel}: ${actionUrl}`, ""] : []),
    "— The Sherryblossom Team",
  ].join("\n");

  const actionBlock =
    actionLabel && actionUrl
      ? `<tr>
              <td style="padding:22px 32px 0;">
                <a href="${actionUrl}" style="display:inline-block;background-color:#e7b76a;color:#1a1220;font-weight:bold;font-size:14px;text-decoration:none;padding:12px 24px;border-radius:10px;">${escapeHtml(actionLabel)}</a>
              </td>
            </tr>`
      : "";

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background-color:${EMAIL_BG};font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${EMAIL_BG};padding:24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#1a1220;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,0.08);">
            <tr>
              <td style="padding:28px 32px 8px;">
                <img src="${LOGO_URL}" width="52" height="52" alt="Sherryblossom" style="display:block;border:0;outline:none;width:52px;height:52px;" />
                <div style="margin-top:10px;color:#e7b76a;font-size:20px;font-weight:bold;letter-spacing:0.5px;">Sherryblossom</div>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 0;">
                <h1 style="margin:0;color:#ffffff;font-size:22px;">${safeTitle}</h1>
                <p style="margin:12px 0 0;color:rgba(255,255,255,0.7);font-size:14px;line-height:1.6;">Hi ${safeName},</p>
                <p style="margin:8px 0 0;color:rgba(255,255,255,0.7);font-size:14px;line-height:1.6;">${safeBody}</p>
              </td>
            </tr>
            ${actionBlock}
            <tr>
              <td style="padding:24px 32px 28px;">
                <p style="margin:0;color:rgba(255,255,255,0.5);font-size:12px;line-height:1.6;">
                  You are receiving this email because you have an account on Sherryblossom.
                </p>
                <p style="margin:16px 0 0;color:rgba(255,255,255,0.4);font-size:12px;">— The Sherryblossom Team</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject: title, html, text };
}

export interface VerificationEmailInput {
  /** Absolute URL that verifies the account when opened. */
  link: string;
  /** Optional recipient display name. */
  name?: string;
}

/**
 * Email-verification message. The link is generated by Firebase Auth (opening
 * it applies the one-time code that marks the address verified), but delivery
 * is handled by Resend so the sender/domain and styling stay under our control.
 */
export function buildVerificationEmail(
  input: VerificationEmailInput,
): BuiltEmail {
  const { link, name } = input;
  const safeLink = escapeHtml(link);
  const greeting = name ? `Hi ${escapeHtml(name)},` : "Hi there,";

  const subject = "Verify your email for Sherryblossom";

  const text = [
    greeting,
    "",
    "Thanks for signing up to Sherryblossom. Confirm this email address to activate your account:",
    "",
    link,
    "",
    "This link expires in 1 hour. If you didn't create an account, you can safely ignore this email.",
    "",
    "— The Sherryblossom Team",
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background-color:${EMAIL_BG};font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${EMAIL_BG};padding:24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#1a1220;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,0.08);">
            <tr>
              <td style="padding:28px 32px 8px;">
                <img src="${LOGO_URL}" width="52" height="52" alt="Sherryblossom" style="display:block;border:0;outline:none;width:52px;height:52px;" />
                <div style="margin-top:10px;color:#e7b76a;font-size:20px;font-weight:bold;letter-spacing:0.5px;">Sherryblossom</div>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 0;">
                <h1 style="margin:0;color:#ffffff;font-size:22px;">Verify your email</h1>
                <p style="margin:12px 0 0;color:rgba(255,255,255,0.7);font-size:14px;line-height:1.6;">${greeting}</p>
                <p style="margin:8px 0 0;color:rgba(255,255,255,0.7);font-size:14px;line-height:1.6;">
                  Thanks for signing up to Sherryblossom. Confirm this email address to activate your account.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:22px 32px 0;">
                <a href="${safeLink}" style="display:inline-block;background-color:#e7b76a;color:#1a1220;font-weight:bold;font-size:14px;text-decoration:none;padding:12px 24px;border-radius:10px;">Verify email address</a>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px 28px;">
                <p style="margin:0;color:rgba(255,255,255,0.5);font-size:12px;line-height:1.6;">
                  This link expires in 1 hour. If you didn't create an account, you can safely ignore this email.
                </p>
                <p style="margin:16px 0 0;color:rgba(255,255,255,0.4);font-size:12px;">— The Sherryblossom Team</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}

export interface PasswordResetEmailInput {
  /** Absolute URL that lets the recipient choose a new password. */
  link: string;
  /** Optional recipient display name. */
  name?: string;
}

/**
 * Password-reset message. The link is generated by Firebase Auth (opening it
 * lets the user set a new password), but delivery is handled by Resend so the
 * sender/domain and styling stay under our control.
 */
export function buildPasswordResetEmail(
  input: PasswordResetEmailInput,
): BuiltEmail {
  const { link, name } = input;
  const safeLink = escapeHtml(link);
  const greeting = name ? `Hi ${escapeHtml(name)},` : "Hi there,";

  const subject = "Reset your Sherryblossom password";

  const text = [
    greeting,
    "",
    "We received a request to reset the password for your Sherryblossom account.",
    "",
    link,
    "",
    "This link expires in 1 hour. If you didn't request a password reset, you can safely ignore this email.",
    "",
    "— The Sherryblossom Team",
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background-color:${EMAIL_BG};font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${EMAIL_BG};padding:24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#1a1220;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,0.08);">
            <tr>
              <td style="padding:28px 32px 8px;">
                <img src="${LOGO_URL}" width="52" height="52" alt="Sherryblossom" style="display:block;border:0;outline:none;width:52px;height:52px;" />
                <div style="margin-top:10px;color:#e7b76a;font-size:20px;font-weight:bold;letter-spacing:0.5px;">Sherryblossom</div>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 0;">
                <h1 style="margin:0;color:#ffffff;font-size:22px;">Reset your password</h1>
                <p style="margin:12px 0 0;color:rgba(255,255,255,0.7);font-size:14px;line-height:1.6;">${greeting}</p>
                <p style="margin:8px 0 0;color:rgba(255,255,255,0.7);font-size:14px;line-height:1.6;">
                  We received a request to reset the password for your Sherryblossom account. Click the button below to choose a new one.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:22px 32px 0;">
                <a href="${safeLink}" style="display:inline-block;background-color:#e7b76a;color:#1a1220;font-weight:bold;font-size:14px;text-decoration:none;padding:12px 24px;border-radius:10px;">Reset password</a>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px 28px;">
                <p style="margin:0;color:rgba(255,255,255,0.5);font-size:12px;line-height:1.6;">
                  This link expires in 1 hour. If you didn't request a password reset, you can safely ignore this email.
                </p>
                <p style="margin:16px 0 0;color:rgba(255,255,255,0.4);font-size:12px;">— The Sherryblossom Team</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}
