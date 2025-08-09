import type { Metadata } from "next";
import { Cutive_Mono, Lexend } from "next/font/google";
import "./globals.css";

const lexend = Lexend({
  subsets: ["latin"],
});

const cutiveMono = Cutive_Mono({
  variable: '--font-cutive-mono',
  subsets: ["latin"],
  weight: ['400']
});

export const metadata: Metadata = {
  title: "Truevoice - Demo",
  description: "Simulates how Truevoice's AI voice biometrics APIs can protect sensitive transactions (e.g., fund transfers) on a banking or fintech platform by verifying users identities through their unique voiceprints.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${lexend.className} ${cutiveMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
