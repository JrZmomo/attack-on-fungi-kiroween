import type { Metadata, Viewport } from "next";
import { Fraunces, UnifrakturMaguntia } from "next/font/google";
import "./globals.css";

// Variable font: covers the medium (500) weight used throughout, plus italics.
const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-display",
});

// Blackletter for the start-screen title only.
const gothic = UnifrakturMaguntia({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-gothic",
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
      <body className={`${fraunces.variable} ${gothic.variable}`}>{children}</body>
    </html>
  );
}
