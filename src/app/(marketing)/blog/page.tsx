import type { Metadata } from "next";
import { Newspaper } from "lucide-react";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Guides, tips and product updates for earning on Sherryblossom.",
};

const POSTS = [
  {
    tag: "Guide",
    title: "5 ways to maximise your daily SBC earnings",
    excerpt:
      "A practical routine that combines tasks, quizzes and referrals so you earn more without spending extra time.",
    date: "Coming soon",
  },
  {
    tag: "Referrals",
    title: "How to grow a referral network that pays every month",
    excerpt:
      "Sharing your code is only the start. Learn how to keep referred members active so your commission keeps growing.",
    date: "Coming soon",
  },
  {
    tag: "Payouts",
    title: "Getting paid faster: payout details that never fail",
    excerpt:
      "Bank and mobile money payouts go through a review step. Here is how to set up your details to avoid delays.",
    date: "Coming soon",
  },
  {
    tag: "Product",
    title: "What is new in the Sherryblossom dashboard",
    excerpt:
      "A roundup of recent improvements to tasks, the wallet and the new multi-currency display.",
    date: "Coming soon",
  },
];

export default function BlogPage() {
  return (
    <article className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl font-bold text-white sm:text-4xl">Blog</h1>
        <p className="mt-3 text-white/70">
          Guides, earning tips and product updates from the Sherryblossom team.
          Full articles are on the way — here is a preview of what is coming.
        </p>
      </header>

      <div className="flex flex-col gap-3">
        {POSTS.map((post) => (
          <div
            key={post.title}
            className="rounded-2xl border border-white/10 bg-white/5 p-5"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sherryblossom-gold/30 bg-sherryblossom-gold/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sherryblossom-gold">
                <Newspaper size={11} aria-hidden /> {post.tag}
              </span>
              <span className="text-[11px] text-white/40">{post.date}</span>
            </div>
            <h2 className="mt-3 text-base font-semibold text-white">
              {post.title}
            </h2>
            <p className="mt-1 text-sm text-white/60">{post.excerpt}</p>
          </div>
        ))}
      </div>
    </article>
  );
}
