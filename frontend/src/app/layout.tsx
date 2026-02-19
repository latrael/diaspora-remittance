import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Navbar } from "@/components/Navbar";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Diaspora Remit — Send Money Home in Seconds",
  description:
    "Stablecoin escrow for the North African diaspora. Send from the US or Europe, receive in DZD, MAD or TND via BaridiMob, CCP, or Orange Money.",
  openGraph: {
    title: "Diaspora Remit",
    description: "Send money from the US or Europe to Algeria and Morocco in minutes. 0.3% fee, no FX markup.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans antialiased bg-[#0a0a0a] text-white min-h-screen`}>
        <Providers>
          <Navbar />
          <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
          <footer className="border-t border-white/10 py-6 text-center text-sm text-gray-500">
            Built for EthDenver 2026 · Powered by Base · US &amp; Europe → North Africa
          </footer>
        </Providers>
      </body>
    </html>
  );
}
