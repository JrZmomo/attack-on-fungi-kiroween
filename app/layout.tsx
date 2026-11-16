import type { Metadata, Viewport } from "next";
import { Fraunces } from "next/font/google";
import "./globals.css";

// Variable font: covers the medium (500) weight used throughout, plus italics.
const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  title: "Attack on Fungi: Nightfall",
  description: "Conquer the garden before dawn. A Halloween mushroom-growing game.",
  icons: { icon: "/assets/fungi/spotted-cap/3-mature.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#070a1a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={fraunces.variable}>{children}</body>
    </html>
  );
}
