import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import ClientLayout from "./client-layout";
import BetaLabel from "@/components/beta-release";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "Alpaca Network AI",
  description: "The decentralized AI research lab",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased font-Ubuntu bg-black text-white`}
      >
        <ClientLayout>
        <a className="relative">
          {/* <BetaLabel /> */}
            </a>{children}
                <BetaLabel />
          </ClientLayout>
      </body>
    </html>
  );
}
