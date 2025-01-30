"use client";

import "@rainbow-me/rainbowkit/styles.css";
import { getDefaultConfig, RainbowKitProvider } from "@rainbow-me/rainbowkit";
import { WagmiProvider } from "wagmi";
import { baseSepolia } from "wagmi/chains";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

import PacaModel from "@/components/PacaModel";
import Spline from "@splinetool/react-spline";
console.log(process.env.NEXT_PUBLIC_PROJECT_ID);

const config = getDefaultConfig({
  appName: "Alpaca Network AI",
  projectId: process.env.NEXT_PUBLIC_PROJECT_ID || "",
  chains: [baseSepolia],
  ssr: true, // If your dApp uses server side rendering (SSR)
});
const queryClient = new QueryClient();

export default function Home() {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>
          <main className="flex min-h-screen  flex-col items-center justify-center ">
            <div
              className="absolute inset-0 z-0"
              style={{ pointerEvents: "none" }}
            >
              <Spline scene="https://prod.spline.design/lNb0tvYWsjwHIllK/scene.splinecode" />
            </div>
            <PacaModel />
          </main>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
