import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, MessageCircle, Phone, UserPlus } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { listPublicCoachesAction } from "@/server/actions/coachActions";
import { REGISTER_COUNTRIES } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact a coach · Sherryblossom",
};

const WHATSAPP_TEXT = encodeURIComponent(
  "Hi, I'd like to get a referral code to join Sherryblossom.",
);

function whatsappHref(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  return `https://wa.me/${digits}?text=${WHATSAPP_TEXT}`;
}

export default async function CoachesDirectoryPage() {
  const coaches = await listPublicCoachesAction();

  const orderedNames = REGISTER_COUNTRIES.map((c) => c.name as string);
  const grouped = new Map<string, typeof coaches>();
  for (const coach of coaches) {
    const list = grouped.get(coach.country) ?? [];
    list.push(coach);
    grouped.set(coach.country, list);
  }
  const countries = [
    ...orderedNames.filter((name) => grouped.has(name)),
    ...[...grouped.keys()].filter((name) => !orderedNames.includes(name)).sort(),
  ];

  return (
    <div className="flex flex-col gap-5">
      <Link
        href="/register"
        className="inline-flex items-center gap-1.5 self-start text-xs text-white/60 hover:text-white"
      >
        <ArrowLeft size={14} /> Back to register
      </Link>

      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold text-white">
          <UserPlus size={20} className="text-sherryblossom-gold" /> Contact a coach
        </h1>
        <p className="mt-1 text-sm text-white/60">
          Referral codes are issued by coaches. Find a coach in your country and
          message them to obtain your referral code.
        </p>
      </div>

      {coaches.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-white/70 text-center">
          No coaches are available right now. Please try again later.
        </div>
      ) : (
        countries.map((country) => (
          <section key={country} className="flex flex-col gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-sherryblossom-gold">
              {country}
            </h2>
            <div className="flex flex-col gap-2">
              {(grouped.get(country) ?? []).map((coach) => (
                <div
                  key={`${country}-${coach.phone}`}
                  className="glass !p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-white">
                      {coach.name}
                    </div>
                    <div className="text-[11px] text-white/50">{country}</div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <a
                      href={whatsappHref(coach.phone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Message ${coach.name} on WhatsApp`}
                      className={buttonVariants({ variant: "primary", size: "sm" })}
                    >
                      <MessageCircle size={14} /> WhatsApp
                    </a>
                    <a
                      href={`tel:${coach.phone}`}
                      aria-label={`Call ${coach.name}`}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      <Phone size={14} /> Call
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
