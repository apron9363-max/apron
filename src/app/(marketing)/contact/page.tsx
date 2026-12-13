import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MessageCircle, Clock, UserPlus } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with the Sherryblossom support team.",
};

const SUPPORT_EMAIL = "support@sherryblossom.com";

export default function ContactPage() {
  return (
    <article className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl font-bold text-white sm:text-4xl">
          Contact us
        </h1>
        <p className="mt-3 text-white/70">
          Need a hand with your account, a withdrawal or a referral code? Our
          support team is here to help.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-sherryblossom-gold/30 bg-sherryblossom-gold/15 text-sherryblossom-gold">
            <Mail size={18} aria-hidden />
          </span>
          <h2 className="mt-3 text-base font-semibold text-white">
            Email support
          </h2>
          <p className="mt-1 text-sm text-white/60">
            The fastest way to reach us for account and payout issues.
          </p>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-sherryblossom-gold hover:underline"
          >
            {SUPPORT_EMAIL}
          </a>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-sherryblossom-gold/30 bg-sherryblossom-gold/15 text-sherryblossom-gold">
            <Clock size={18} aria-hidden />
          </span>
          <h2 className="mt-3 text-base font-semibold text-white">
            Response time
          </h2>
          <p className="mt-1 text-sm text-white/60">
            We usually reply within 24–48 hours on business days. Include your
            registered email so we can find your account quickly.
          </p>
        </div>
      </div>

      <section className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-6">
        <div className="flex items-center gap-2">
          <UserPlus size={18} className="text-sherryblossom-gold" aria-hidden />
          <h2 className="text-base font-semibold text-white">
            Looking for a referral code?
          </h2>
        </div>
        <p className="text-sm text-white/70">
          Referral codes are issued by coaches. Find a coach in your country and
          message them to get your code before you register.
        </p>
        <Link
          href="/coaches"
          className={`${buttonVariants({ variant: "outline", size: "sm" })} w-fit`}
        >
          <MessageCircle size={14} aria-hidden /> Browse coaches
        </Link>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">Before you write</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-white/70">
          <li>
            To resend your verification email, open the verify screen from your
            sign-in page.
          </li>
          <li>
            Withdrawals are reviewed before payout, so a pending status is
            normal — check your history for the latest update.
          </li>
          <li>
            Keep your bank and mobile money details up to date in your settings.
          </li>
        </ul>
      </section>
    </article>
  );
}
