import React, { useCallback, useEffect, useState } from "react";
import { useAccount } from "wagmi";
import { parseEther } from "viem";
import { readContract, writeContract } from "@wagmi/core";
import { config, publicClient } from "@/app/client-layout";
import Bonding from "@/abi/Bonding.json";
import FERC20 from "@/abi/FERC20.json";
import { ENVS } from "@/configuration";
import { GradientButton } from "@/components/ui/button";
import toast from "react-hot-toast";
import { IModel } from "@/lib/interface";
import { useTokenBalances } from "@/hooks/useTokenBalances";

type TokenDetail = {
  Price: number;
  priceInPaca: number;
  MarketCap: number;
  hrChg24: number;
  TVL: number;
  Volume: number;
  Holders: number;
  TotalSupply?: string;
  CirculatingSupply?: string;
};

interface ConvertTokensProps {
  modelData: IModel;
  tokenAddress: string | null;
  agentTokenAddress: string | null;
  isGraduated: boolean;
  tokenDetail: TokenDetail | undefined;
  ticker: string | null;
  singularityProgressBarValue: number;
}

const ConvertTokens: React.FC<ConvertTokensProps> = ({
  modelData,
  tokenAddress,
  agentTokenAddress,
  isGraduated,
  tokenDetail,
  ticker,
  singularityProgressBarValue,
}) => {
  const { address: userAddress, isConnected } = useAccount();
  const [isConverting, setIsConverting] = useState(false);

  // Use the custom hook for token balances
  const { getTokenBalance } = useTokenBalances();
  const [preGradBalance, setPreGradBalance] = useState("0");
  const [postGradBalance, setPostGradBalance] = useState("0");

  useEffect(() => {
    if (!tokenAddress) return;
    getTokenBalance(tokenAddress).then(setPreGradBalance);
    if (agentTokenAddress) {
      getTokenBalance(agentTokenAddress).then(setPostGradBalance);
    }
  }, [tokenAddress]);

  // Convert non-graduated tokens to graduated tokens
  const handleConvertTokens = useCallback(async () => {
    if (!isConnected || !userAddress || !tokenAddress || !agentTokenAddress) {
      toast.error("Please connect your wallet");
      return;
    }

    if (parseFloat(preGradBalance) <= 0) {
      toast.error("No tokens to convert");
      return;
    }

    setIsConverting(true);
    try {
      // Check if user has approved the bonding contract to burn their tokens
      const currentAllowance = (await readContract(config, {
        address: tokenAddress as `0x${string}`,
        abi: FERC20.abi,
        functionName: "allowance",
        args: [
          userAddress as `0x${string}`,
          ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
        ],
      })) as bigint;

      const userBalanceBigInt = parseEther(preGradBalance);

      if (currentAllowance < userBalanceBigInt) {
        // Approve the bonding contract to burn tokens
        toast.loading("Approving token conversion...", {
          id: "convert-approve",
        });
        const approveTx = await writeContract(config, {
          address: tokenAddress as `0x${string}`,
          abi: FERC20.abi,
          functionName: "approve",
          args: [
            ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
            userBalanceBigInt,
          ],
        });
        await publicClient.waitForTransactionReceipt({ hash: approveTx });
        toast.success("Token approval successful!", { id: "convert-approve" });
      }

      // Now call the unwrapToken function
      toast.loading("Converting tokens to graduated version...", {
        id: "convert",
      });

      const convertTx = await writeContract(config, {
        address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
        abi: Bonding.abi,
        functionName: "unwrapToken",
        args: [tokenAddress, [userAddress]],
      });

      await publicClient.waitForTransactionReceipt({
        hash: convertTx,
        timeout: 60_000,
      });
      toast.success(
        `Successfully converted ${preGradBalance} ${ticker || modelData.id} to graduated tokens!`,
        { id: "convert" }
      );

      // Refresh balances after conversion
      await refreshBalances();
    } catch (error) {
      console.error("Error converting tokens:", error);
      toast.error("Token conversion failed", { id: "convert" });
    } finally {
      setIsConverting(false);
    }
  }, [
    isConnected,
    userAddress,
    tokenAddress,
    agentTokenAddress,
    ticker,
    modelData.id,
    getTokenBalance,
  ]);

  const refreshBalances = useCallback(async () => {
    try {
      if (tokenAddress) {
        getTokenBalance(tokenAddress).then(setPreGradBalance);
      }
      if (agentTokenAddress) {
        getTokenBalance(agentTokenAddress).then(setPostGradBalance);
      }
    } catch (error) {
      console.error("Error refreshing balances:", error);
    }
  }, [getTokenBalance, tokenAddress, agentTokenAddress, isGraduated]);

  return (
    <div className="flex flex-col w-full bg-white/5 border-2 border-[#484848] rounded-lg p-5 lg:p-8 gap-5 backdrop-blur-xl">
      {/* Header */}
      <div className="flex flex-row items-center justify-center gap-2">
        <span className="font-bold text-2xl">Current Holdings</span>
        <div className="relative group">
          {/* Info Icon */}
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="cursor-pointer"
          >
            <circle cx="12" cy="12" r="10" fill="#484848" />
            <text x="12" y="16" textAnchor="middle" fontSize="12" fill="#fff">
              i
            </text>
          </svg>
          <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-64 bg-[#222] text-white text-sm rounded-lg shadow-lg p-3 z-50 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-opacity duration-200 border border-[#484848]">
            Tokens trade on a bonding curve before singularity. After
            singularity, tokens trade on Uniswap with better liquidity. You can
            convert your tokens to the graduated version after singularity.
          </div>
        </div>
      </div>

      <div className="flex flex-col w-full items-center border-t-[1px] border-white border-opacity-20 gap-4 pt-4">
        {/* User Balance */}
        <div className="w-full bg-[#151515] border border-[#333333] rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img
                src={modelData.authorData.avatarUrl}
                className="w-6 h-6 md:w-8 md:h-8 rounded-full"
                alt={modelData.id}
              />
              <span className="text-white font-bold text-lg">
                {ticker || modelData.id}
              </span>
            </div>
            <span className="text-[#FFFFFF] font-bold text-lg">
              {parseFloat(postGradBalance).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 6,
              })}
            </span>
          </div>

          {/* Show pre-graduated balance if available */}
          {parseFloat(preGradBalance) > 0 && (
            <>
              <div className="flex items-center justify-between mt-4 pt-2 border-t border-[#333333]">
                <div className="flex items-center gap-2">
                  <span className="text-[#888888] text-sm">
                    Pre-Singularity Tokens:
                  </span>
                </div>
                <span className="text-[#888888] font-bold text-sm">
                  {parseFloat(preGradBalance).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 6,
                  })}
                </span>
              </div>
            </>
          )}
        </div>
        {parseFloat(preGradBalance) > 0 && (
          <GradientButton
            name={isConverting ? "Converting..." : "Convert Tokens"}
            isActive={true}
            onClick={handleConvertTokens}
            disabled={isConverting}
            width="w-full"
          />
        )}
      </div>
    </div>
  );
};

export default ConvertTokens;
