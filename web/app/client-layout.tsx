"use client";

import { RainbowKitProvider, getDefaultConfig } from "@rainbow-me/rainbowkit";
import { WagmiProvider } from "wagmi";
import { base } from "wagmi/chains";
import { http } from "viem";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import "@rainbow-me/rainbowkit/styles.css";
import { ENVS } from "../configuration";

const config = getDefaultConfig({
  appName: "HuggingFace Launcher",
  projectId: ENVS.WALLET_CONNECT_PROJECT_ID || "",
  chains: [base],
  transports: {
    [base.id]: http(ENVS.BASE_RPC_URL),
  },
});

const queryClient = new QueryClient();

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
} 