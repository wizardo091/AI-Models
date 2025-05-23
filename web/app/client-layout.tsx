"use client";

import { useState, useEffect } from "react";
import "@rainbow-me/rainbowkit/styles.css";
import { RainbowKitProvider, getDefaultConfig } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { http } from "wagmi";
import { useAccount } from "wagmi";
import { base } from "wagmi/chains";
import { createPublicClient } from "viem";
import { EmailOptInPopup } from "@/components/Popup/EmailOptInPopup";
import { ENVS } from "@/configuration";

// Get wallet connect project ID from environment variables
const projectId = ENVS.WALLET_CONNECT_PROJECT_ID;

// Use getDefaultConfig to simplify the configuration
export const config = getDefaultConfig({
  appName: "PACA Models",
  projectId,
  chains: [base],
  transports: {
    [base.id]: http(),
  },
});

// Create and export publicClient for other components to use
export const publicClient = createPublicClient({
  chain: base,
  transport: http(),
});

// Email opt-in handler component
const EmailOptInHandler = () => {
  const [showEmailPopup, setShowEmailPopup] = useState(false);
  const [hasConnected, setHasConnected] = useState(false);
  const { isConnected } = useAccount();

  useEffect(() => {
    // If user just connected and wasn't connected before
    if (isConnected && !hasConnected) {
      setHasConnected(true);

      // Check if user has already opted in for emails
      const emailOptIn = localStorage.getItem("emailOptIn");

      // If user hasn't opted in, show the popup
      if (!emailOptIn) {
        setShowEmailPopup(true);
      }
    }
  }, [isConnected, hasConnected]);

  return (
    <EmailOptInPopup
      isOpen={showEmailPopup}
      onClose={() => setShowEmailPopup(false)}
    />
  );
};

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>
          {children}
          <EmailOptInHandler />
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
