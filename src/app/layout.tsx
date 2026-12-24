import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Cadence", template: "%s · Cadence" },
  description: "Product analytics for growing teams.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  // The theme is a cookie, so the server already sends the right colours and nothing flashes.
  const theme = (await cookies()).get("cadence-theme")?.value === "light" ? "light" : "dark";
  return (
    <html lang="en" data-theme={theme} className={inter.variable}>
      <body>
        <noscript><p className="bg-amber-soft px-4 py-2 text-center text-[13px] text-amber">Cadence needs JavaScript. Please turn it on and reload.</p></noscript>
        {children}
      </body>
    </html>
  );
}
