import type { Metadata } from "next";
import { MapPin, Briefcase } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Careers",
  description: "Join the remote team building Sherryblossom.",
};

const CAREERS_EMAIL = "careers@sherryblossom.com";

const ROLES = [
  {
    title: "Community Manager",
    type: "Full-time",
    location: "Remote",
    text: "Own our community channels, onboard coaches and keep members engaged with weekly campaigns.",
  },
  {
    title: "Customer Support Specialist",
    type: "Full-time",
    location: "Remote",
    text: "Help members with verification, payouts and account questions while keeping response times low.",
  },
  {
    title: "Backend Engineer",
    type: "Full-time",
    location: "Remote",
    text: "Work on our Firebase-powered rewards engine, payout pipelines and fraud-prevention tooling.",
  },
  {
    title: "Growth Marketer",
    type: "Contract",
    location: "Remote",
    text: "Drive referrals and acquisition across new countries and currencies.",
  },
];

export default function CareersPage() {
  return (
    <article className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl font-bold text-white sm:text-4xl">Careers</h1>
        <p className="mt-3 text-white/70">
          We are a small, fully remote team building the simplest way to earn
          online. If you care about payments, growth and community, we would love
          to hear from you.
        </p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">Open roles</h2>
        <div className="flex flex-col gap-3">
          {ROLES.map((role) => (
            <div
              key={role.title}
              className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-5 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-white">
                  {role.title}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-white/50">
                  <span className="inline-flex items-center gap-1">
                    <Briefcase size={12} aria-hidden /> {role.type}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={12} aria-hidden /> {role.location}
                  </span>
                </div>
                <p className="mt-2 text-sm text-white/60">{role.text}</p>
              </div>
              <a
                href={`mailto:${CAREERS_EMAIL}?subject=${encodeURIComponent(
                  `Application: ${role.title}`,
                )}`}
                className={`${buttonVariants({ variant: "outline", size: "sm" })} w-fit shrink-0`}
              >
                Apply
              </a>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-white">
          Nothing that fits?
        </h2>
        <p className="text-white/70">
          Send an introduction and your portfolio to{" "}
          <a
            href={`mailto:${CAREERS_EMAIL}`}
            className="font-semibold text-sherryblossom-gold hover:underline"
          >
            {CAREERS_EMAIL}
          </a>{" "}
          and we will keep you in mind for future openings.
        </p>
      </section>
    </article>
  );
}
