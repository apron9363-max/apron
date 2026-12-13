import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Sherryblossom collects, uses and protects your personal information.",
};

const UPDATED = "December 14, 2026";
const SUPPORT_EMAIL = "support@sherryblossom.com";

export default function PrivacyPage() {
  return (
    <article className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold text-white sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-white/50">Last updated: {UPDATED}</p>
      </header>

      <p className="text-white/70">
        This Privacy Policy explains what information Sherryblossom collects,
        how we use it and the choices you have. By using the platform you agree
        to the practices described here.
      </p>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">
          Information we collect
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-white/70">
          <li>
            Account details such as your name, email address, phone number and
            country.
          </li>
          <li>
            Profile and payout details you add, including bank or mobile money
            information used to pay you.
          </li>
          <li>
            Activity data such as tasks completed, quizzes taken, referrals and
            wallet transactions.
          </li>
          <li>
            Technical data such as device type, browser and approximate
            location, used to keep the service secure.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">
          How we use your information
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-white/70">
          <li>To create and secure your account and verify your email.</li>
          <li>To credit earnings, process withdrawals and send receipts.</li>
          <li>To detect fraud, abuse and duplicate accounts.</li>
          <li>To send service and account notifications.</li>
          <li>To improve and support the platform.</li>
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">Sharing</h2>
        <p className="text-white/70">
          We do not sell your personal information. We share it only with
          service providers that help us run the platform (for example
          authentication and email delivery), and where required by law.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">Retention and security</h2>
        <p className="text-white/70">
          We keep your information for as long as your account is active and as
          needed to meet legal and accounting obligations. We use industry
          standard measures to protect it, but no system can be guaranteed to be
          completely secure.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">Your choices</h2>
        <p className="text-white/70">
          You can review and update your profile in your settings, and you may
          request access to or deletion of your data by contacting us. Some
          records may be retained where the law requires.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">Contact</h2>
        <p className="text-white/70">
          Questions about this policy? Email{" "}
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
