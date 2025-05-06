"use client";

import { useState, useEffect } from "react";
import "@rainbow-me/rainbowkit/styles.css";
import { RainbowKitProvider, useConnectModal } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, createConfig, http } from "wagmi";
import { createPublicClient } from "viem";
import { useAccount } from "wagmi";
import { base } from "wagmi/chains";
import { ENVS } from "../configuration";
import { EmailOptInPopup } from "@/components/Popup/EmailOptInPopup";

export const config = createConfig({
  chains: [base] as const,
  transports: {
    [base.id]: http(ENVS.BASE_RPC_URL),
  },
});
export const configContract = createConfig({
  chains: [base] as const,
  transports: {
    [base.id]: http(base.rpcUrls.default.http[0]),
  },
});
export const publicClient = createPublicClient({
  chain: base,
  transport: http(ENVS.BASE_RPC_URL),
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
