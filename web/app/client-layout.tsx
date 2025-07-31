"use client";

import { EmailOptInPopup } from "@/components/Popup/EmailOptInPopup";
import { ENVS } from "@/configuration";
import { RainbowKitProvider, getDefaultConfig } from "@rainbow-me/rainbowkit";
import "@rainbow-me/rainbowkit/styles.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { createPublicClient } from "viem";
import { WagmiProvider, http, useAccount } from "wagmi";
import { base } from "wagmi/chains";
import { BalanceProvider } from "@/contexts/BalanceContext";

// Get wallet connect project ID from environment variables
const projectId = ENVS.WALLET_CONNECT_PROJECT_ID;

// Use getDefaultConfig to simplify the configuration
export const config = getDefaultConfig({
  appName: "PACA Models",
  projectId,
  chains: [base],
  transports: {
    [base.id]: http(
      "https://base-mainnet.g.alchemy.com/v2/VRHsPNVnXECb3UOwvV4zPprZze0f6rah"
    ),
  },
});

// Create and export publicClient for other components to use
export const publicClient = createPublicClient({
  chain: base,
  transport: http(
    "https://base-mainnet.g.alchemy.com/v2/VRHsPNVnXECb3UOwvV4zPprZze0f6rah"
  ),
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

      // Check if user has already opted in for emails or opted out
      const emailOptIn = localStorage.getItem("emailOptIn");
      const emailOptInHide = localStorage.getItem("emailOptInHide");

      // If user hasn't opted in or opted out, show the popup
      if (!emailOptIn && !emailOptInHide) {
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
          <BalanceProvider>
            {children}
            <EmailOptInHandler />
          </BalanceProvider>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
