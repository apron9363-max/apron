import Starfield from "@/components/landing/Starfield";
import Header from "@/components/landing/Header";
import Footer from "@/components/landing/Footer";

/**
 * Shared chrome for the public marketing pages (About, Contact, Blog,
 * Careers, Privacy, Terms, Cookies). The landing page at "/" composes its
 * own copy of this same structure.
 */
export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Starfield />
      <Header />
      <main className="relative z-10 min-h-screen w-full overflow-x-hidden bg-sherryblossom-gradient px-5 pb-16 pt-28 sm:px-8">
        <div className="mx-auto w-full max-w-3xl">{children}</div>
      </main>
      <Footer />
    </>
  );
}
