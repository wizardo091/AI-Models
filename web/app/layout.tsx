import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import ClientLayout from "./client-layout";
import "./globals.css";
import Spline from "@splinetool/react-spline";
import Navbar from "@/components/ui/Navbar";
import Footer from "@/components/ui/Footer";
import { PostHogProvider } from "@/components/PostHogProvider";

declare global {
  interface Window {
    dataLayer: any[];
  }
}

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
  description: "Trade Model Tokens. Buy Inference. Power The AI Economy. 🚀",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <Script
        src="https://www.googletagmanager.com/gtag/js?id=G-MZM6XC3MQ5"
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}  
          gtag('js', new Date());
          gtag('config', 'G-MZM6XC3MQ5');
        `}
      </Script>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased font-Ubuntu bg-black text-white`}
      >
        <PostHogProvider>
          <ClientLayout>
            <main className="flex min-h-screen flex-col items-center justify-center">
              {/* 3D Background */}
              <div
                className="fixed inset-0 z-0"
                style={{ pointerEvents: "none" }}
              >
                <Spline scene="https://prod.spline.design/lNb0tvYWsjwHIllK/scene.splinecode" />
              </div>
              {/* Main content container */}
              <div
                style={{ zoom: 0.8 }}
                className="text-[#fff] font-Ubuntu items-center justify-items-center min-h-screen p-4 md:p-6 lg:p-8 mx-auto w-full"
              >
                <Navbar />
                {children}
              </div>
            </main>
            <Footer />
            <Analytics />
          </ClientLayout>
        </PostHogProvider>
      </body>
    </html>
  );
}