import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const SITE_URL = "https://apron.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Sherryblossom — Earn daily with tasks, quizzes & referrals",
    template: "%s | Sherryblossom",
  },
  description:
    "Complete daily tasks, take quizzes, and invite friends to earn SBC coins on Sherryblossom. Join 12,000+ members earning every day. Free to start, withdraw anytime.",
  applicationName: "Sherryblossom",
  keywords: [
    "earn money online",
    "daily tasks",
    "online quizzes",
    "referral program",
    "SBC coins",
    "side income",
    "Nigeria earning app",
    "make money daily",
  ],
  authors: [{ name: "Sherryblossom" }],
  creator: "Sherryblossom",
  category: "finance",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "Sherryblossom — Earn daily with tasks, quizzes & referrals",
    description:
      "Complete daily tasks, take quizzes, and invite friends to earn SBC coins on Sherryblossom. Join 12,000+ members earning every day.",
    url: SITE_URL,
    siteName: "Sherryblossom",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sherryblossom — Earn daily with tasks, quizzes & referrals",
    description:
      "Complete daily tasks, take quizzes, and invite friends to earn SBC coins. Join 12,000+ members earning every day.",
    creator: "@sherryblossom",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    shortcut: [{ url: "/favicon.ico", type: "image/x-icon" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  // Match the site's red page background (see globals.css `--background`)
  // so Android Chrome / mobile browser toolbars blend with the app instead
  // of showing the old purple brand colour.
  themeColor: "#C0392B",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans bg-sherryblossom-gradient`}>
        {children}
      </body>
    </html>
  );
}
