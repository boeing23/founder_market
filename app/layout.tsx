import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import { Logo } from "@/components/ui";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Founder Market",
  description: "Stop chasing warm intros. Post your round and let VCs compete for it.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <Suspense fallback={<div className="h-[104px] border-b border-line" />}>
          <SiteHeader />
        </Suspense>
        <main className="min-h-[70vh]">{children}</main>
        <footer className="mt-24 border-t border-line">
          <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-4 py-10 text-sm text-muted md:flex-row md:items-center md:justify-between md:px-6">
            <Logo />
            <p className="max-w-xl">
              Hackathon prototype. Bids are non-binding indications of interest. No money moves, and investors are not verified as accredited.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
