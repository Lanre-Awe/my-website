import type { Metadata, Viewport } from "next";
import "@fontsource-variable/schibsted-grotesk";
import "@fontsource/ibm-plex-mono/400.css";
import "./globals.css";
import { profile } from "@/lib/profile";

const description =
  "Olanrewaju Awe is an AI engineer and full stack developer in Lagos who fine-tunes and ships language models, builds products people use, and writes benchmark tasks for frontier AI agents.";

export const metadata: Metadata = {
  metadataBase: new URL(profile.site),
  title: { default: `${profile.name}, ${profile.title}`, template: `%s | ${profile.name}` },
  description,
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: profile.name, url: "/", description },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#7cc7ee" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1a21" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
