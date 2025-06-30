import { useCallback, useState } from "react";
import { ENVS } from "@/configuration";
import { zeroAddress } from "viem";

export const usePriceHistoryUpdate = (tokenAddress: string | null) => {
  const [isUpdating, setIsUpdating] = useState(false);

  const updatePriceHistory = useCallback(async () => {
    if (!tokenAddress || tokenAddress === zeroAddress) return;
    setIsUpdating(true);
    try {
      const now = Math.floor(Date.now() / 1000);
      const oneDayAgo = now - 24 * 60 * 60;
      // Schedule the update
      await fetch(
        `${ENVS.API_URL}/api/price-history/schedule/${tokenAddress}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            from: oneDayAgo,
            to: now,
            resolutions: ["60"],
          }),
        }
      );
      // Poll for update completion (max 10 attempts, 2s apart)
      let attempts = 0;
      let updated = false;
      while (attempts < 10 && !updated) {
        await new Promise((res) => setTimeout(res, 2000));
        const resp = await fetch(
          `${ENVS.API_URL}/udf/history?tokenAddress=${tokenAddress}&resolution=60&from=${oneDayAgo}&to=${now}`
        );
        if (resp.ok) {
          const data = await resp.json();
          if (data && data.t && data.t.length > 0) {
            updated = true;
          }
        }
        attempts++;
      }
    } catch (error) {
      console.error("Error updating price history:", error);
    } finally {
      setIsUpdating(false);
    }
  }, [tokenAddress]);

  return { updatePriceHistory, isUpdating };
};
