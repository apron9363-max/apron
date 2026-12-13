import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms that govern your use of the Sherryblossom platform.",
};

const UPDATED = "December 14, 2026";
const SUPPORT_EMAIL = "support@sherryblossom.com";

export default function TermsPage() {
  return (
    <article className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold text-white sm:text-4xl">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-white/50">Last updated: {UPDATED}</p>
      </header>

      <p className="text-white/70">
        These Terms govern your access to and use of Sherryblossom. By creating
        an account or using the platform you agree to be bound by them. If you
        do not agree, please do not use the service.
      </p>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">Eligibility</h2>
        <p className="text-white/70">
          You must be old enough to enter a binding agreement in your country
          and provide accurate registration information. One account per person;
          duplicate or automated accounts are not allowed.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">Your account</h2>
        <p className="text-white/70">
          You are responsible for keeping your login details secure and for all
          activity on your account. Keep your payout details up to date so we can
          pay you correctly.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">Earnings and rewards</h2>
        <p className="text-white/70">
          Earnings are credited in SBC based on completed and verified
          activities such as tasks, quizzes, courses and referrals. We may
          reverse rewards that resulted from errors, abuse or activity that does
          not meet the stated requirements.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">Withdrawals</h2>
        <p className="text-white/70">
          Withdrawal requests are reviewed before payout and may be declined if
          an account is under review for suspected abuse. Processing times and
          minimum amounts are shown in your wallet.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">Prohibited conduct</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-white/70">
          <li>Creating multiple accounts or using bots to farm rewards.</li>
          <li>Submitting false, misleading or fraudulent activity.</li>
          <li>Attempting to interfere with or disrupt the platform.</li>
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">
          Suspension and termination
        </h2>
        <p className="text-white/70">
          We may suspend or close accounts that violate these Terms. Where an
          account is closed for abuse, related rewards and pending withdrawals
          may be forfeited.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">Changes</h2>
        <p className="text-white/70">
          We may update these Terms from time to time. Material changes will be
          reflected by the date above and, where appropriate, notified in the
          app. Continued use after a change means you accept the updated Terms.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">Contact</h2>
        <p className="text-white/70">
          Questions about these Terms? Email{" "}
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
