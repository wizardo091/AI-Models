"use client";

import { useState } from "react";
import "@rainbow-me/rainbowkit/styles.css";
import { RainbowKitProvider } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, createConfig, http } from "wagmi";
import { createPublicClient } from "viem";
import { base } from "wagmi/chains";
import { ENVS } from "../configuration";

export const config = createConfig({
  chains: [base] as const,
  transports: {
    [base.id]: http(ENVS.BASE_RPC_URL),
  },
});

export const publicClient = createPublicClient({
  chain: base,
  transport: http(ENVS.BASE_RPC_URL),
});

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>{children}</RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
