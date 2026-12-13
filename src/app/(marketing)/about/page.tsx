import type { Metadata } from "next";
import Link from "next/link";
import { ListChecks, HelpCircle, UserPlus, GraduationCap } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "About",
  description:
    "Sherryblossom is a rewards platform where members earn SBC for completing tasks, taking quizzes, referring friends and finishing short courses.",
};

const WAYS = [
  {
    icon: ListChecks,
    title: "Tasks",
    text: "Complete simple daily tasks from our partners and earn SBC for each verified action.",
  },
  {
    icon: HelpCircle,
    title: "Quizzes",
    text: "Answer short quizzes correctly to top up your balance every day.",
  },
  {
    icon: UserPlus,
    title: "Referrals",
    text: "Invite friends with your personal code and earn a commission on their activity.",
  },
  {
    icon: GraduationCap,
    title: "Skill Academy",
    text: "Finish short courses to unlock bonus rewards while you learn.",
  },
];

export default function AboutPage() {
  return (
    <article className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl font-bold text-white sm:text-4xl">
          About Sherryblossom
        </h1>
        <p className="mt-3 text-white/70">
          Sherryblossom is a rewards platform where members earn SBC — our
          in-app coin — for everyday online activity. Complete tasks, take
          quizzes, refer friends and finish short courses, then withdraw your
          balance to your local bank or mobile money account.
        </p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">Our mission</h2>
        <p className="text-white/70">
          We believe everyone should be able to earn from the time they already
          spend online. Sherryblossom turns everyday browsing, learning and
          sharing into a simple, transparent income stream that works across
          multiple countries and currencies.
        </p>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold text-white">Ways to earn</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {WAYS.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="rounded-2xl border border-white/10 bg-white/5 p-5"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-sherryblossom-gold/30 bg-sherryblossom-gold/15 text-sherryblossom-gold">
                <Icon size={18} aria-hidden />
              </span>
              <h3 className="mt-3 text-base font-semibold text-white">
                {title}
              </h3>
              <p className="mt-1 text-sm text-white/60">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">Built for trust</h2>
        <p className="text-white/70">
          Every account is email-verified, and withdrawals are reviewed before
          payout so the community stays fair. Your balance, earnings history and
          payout details live in your dashboard, and you can download a receipt
          for every withdrawal you make.
        </p>
      </section>

      <div className="flex flex-col gap-3 rounded-2xl border border-sherryblossom-gold/30 bg-sherryblossom-gold/10 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Ready to start earning?
          </h2>
          <p className="text-sm text-white/70">
            Create a free account in under a minute.
          </p>
        </div>
        <Link
          href="/register"
          className={buttonVariants({ variant: "primary" })}
        >
          Get started
        </Link>
      </div>
    </article>
  );
}
