"use client";

import React, {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { formatUnits } from "viem";
import { ENVS } from "@/configuration";
import { useAccount } from "wagmi";

export interface Balances {
  PACA: string;
  USDC: string;
  WETH: string;
}

interface BalanceContextType {
  balances: Balances;
  loading: boolean;
  error: string | null;
  lastUpdated: number | null;
  refresh: () => Promise<void>;
  getBalance: (tokenAddress: string) => Promise<string>;
}

const BalanceContext = createContext<BalanceContextType | undefined>(undefined);

export const useBalances = () => {
  const context = useContext(BalanceContext);
  if (context === undefined) {
    throw new Error("useBalances must be used within a BalanceProvider");
  }
  return context;
};

export const BalanceProvider: React.FC<{
  children: ReactNode;
}> = ({ children }) => {
  const { address: userAddress, isConnected } = useAccount();

  const [balances, setBalances] = useState<Balances>({
    PACA: "0",
    USDC: "0",
    WETH: "0",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  const fetchBalance = async (
    tokenAddress: string,
    retries = 2,
    delay = 500
  ): Promise<string> => {
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const response = await fetch(
          `/api/token-balance?tokenAddress=${tokenAddress}&userAddress=${userAddress}`
        );
        if (!response.ok) {
          throw new Error(await response.text());
        }
        const data = await response.json();
        return formatUnits(data.value, data.decimals);
      } catch (err) {
        await new Promise((res) => setTimeout(res, delay));
        if (attempt === retries) {
          console.error(`Failed to fetch balance for ${tokenAddress}`, err);
        }
      }
    }
    return "0";
  };

  const refresh = useCallback(async () => {
    if (!isConnected || !userAddress) {
      setBalances({ PACA: "0", USDC: "0", WETH: "0" });
      setLastUpdated(Date.now());
      return;
    }

    setLoading(true);
    setError(null);
    try {
      console.log("Refreshing token balances");
      const [PACA, USDC, WETH] = await Promise.all([
        fetchBalance(ENVS.PACAAI_CONTRACT_ADDRESS),
        fetchBalance(ENVS.USDC_CONTRACT_ADDRESS),
        fetchBalance(ENVS.WETH_CONTRACT_ADDRESS),
      ]);
      console.log("Token balances refreshed", { PACA, USDC, WETH });
      setBalances({ PACA, USDC, WETH });
      setLastUpdated(Date.now());
    } catch (err: any) {
      setError(err.message || "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [userAddress, isConnected]);

  const getBalance = useCallback(
    async (tokenAddress: string): Promise<string> => {
      if (!userAddress) return "0";
      return fetchBalance(tokenAddress);
    },
    [userAddress]
  );

  useEffect(() => {
    refresh();
  }, [isConnected, userAddress, refresh]);

  return (
    <BalanceContext.Provider
      value={{
        balances,
        loading,
        error,
        lastUpdated,
        refresh,
        getBalance,
      }}
    >
      {children}
    </BalanceContext.Provider>
  );
};
