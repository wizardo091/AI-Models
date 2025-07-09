import { useCallback, useEffect, useState } from "react";
import { formatUnits } from "viem";
import { ENVS } from "@/configuration";
import { useAccount } from "wagmi";

export const useTokenBalances = () => {
  const { address: userAddress, isConnected } = useAccount();

  const [balances, setBalances] = useState({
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
        if (attempt === retries) throw err;
        await new Promise((res) => setTimeout(res, delay));
      }
    }
    return "0";
  };

  const refresh = useCallback(async () => {
    if (!isConnected || !userAddress) return;

    setLoading(true);
    setError(null);

    try {
      const [PACA, USDC, WETH] = await Promise.all([
        fetchBalance(ENVS.PACAAI_CONTRACT_ADDRESS),
        fetchBalance(ENVS.USDC_CONTRACT_ADDRESS),
        fetchBalance(ENVS.WETH_CONTRACT_ADDRESS),
      ]);
      setBalances({ PACA, USDC, WETH });
      setLastUpdated(Date.now());
    } catch (err: any) {
      setError(err.message || "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [userAddress, isConnected]);

  const getTokenBalance = useCallback(
    async (tokenAddress: string): Promise<string> => {
      if (!userAddress) return "0";
      return fetchBalance(tokenAddress);
    },
    [userAddress]
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    balances,
    loading,
    error,
    lastUpdated,
    refresh,
    getTokenBalance, // used for model tokens
  };
};
