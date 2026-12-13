import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "How Sherryblossom uses cookies and similar technologies.",
};

const UPDATED = "December 14, 2026";
const SUPPORT_EMAIL = "support@sherryblossom.com";

export default function CookiesPage() {
  return (
    <article className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold text-white sm:text-4xl">
          Cookie Policy
        </h1>
        <p className="mt-2 text-sm text-white/50">Last updated: {UPDATED}</p>
      </header>

      <p className="text-white/70">
        Cookies are small text files stored on your device. We use them, and
        similar browser storage, to keep you signed in and to remember your
        preferences.
      </p>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">
          Cookies we use
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-white/70">
          <li>
            <span className="font-semibold text-white/90">Essential</span> —
            required to sign you in, secure your session and protect against
            fraud. The platform cannot work without these.
          </li>
          <li>
            <span className="font-semibold text-white/90">Preferences</span> —
            remember your choices, such as the display currency you select.
          </li>
          <li>
            <span className="font-semibold text-white/90">Analytics</span> —
            help us understand how the platform is used so we can improve it.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">
          Managing cookies
        </h2>
        <p className="text-white/70">
          You can block or delete cookies in your browser settings. If you
          disable essential cookies you may not be able to sign in or use parts
          of the platform.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">Changes</h2>
        <p className="text-white/70">
          We may update this policy from time to time. Changes take effect when
          posted, as indicated by the date above.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">Contact</h2>
        <p className="text-white/70">
          Questions about cookies? Email{" "}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-semibold text-sherryblossom-gold hover:underline"
          >
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </section>
    </article>
  );
}
