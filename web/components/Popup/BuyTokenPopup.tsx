"use client";

import Bonding from "@/abi/Bonding.json";
import PacaAI from "@/abi/PacaAI.json";
import { config, publicClient } from "@/app/client-layout";
import { Input } from "@/components/ui/input";
import { ENVS } from "@/configuration";
import { readContract, writeContract } from "@wagmi/core";
import React, { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { parseEther, formatEther } from "viem";
import { useAccount } from "wagmi";
import { GradientButton } from "../ui/button";
import Popup from "./Popup";
import { formatCurrency } from "@/lib/numbers";
import { useBalances } from "@/contexts/BalanceContext";

interface PopupProps {
  isOpen: boolean;
  onClose: () => void;
  modelData: {
    modelName: string;
    ticker: string;
    huggingFaceLink: string;
    profilePhoto: string;
  };
  onSuccess?: () => void;
}

const BuyTokenPopup: React.FC<PopupProps> = ({
  isOpen,
  onClose,
  modelData,
  onSuccess,
}) => {
  const account = useAccount();
  const [pacaAmount, setPacaAmount] = useState(25000);
  const [errorMessage, setErrorMessage] = useState("");
  const [estimatedTokens, setEstimatedTokens] = useState(0);
  const [tokenPercentage, setTokenPercentage] = useState(0);
  const [isPending, setIsPending] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  // Fixed fees (could be made dynamic from the contract)
  const swapFee = 100;
  const securityFee = 100;

  const {
    balances,
    loading: balancesLoading,
    error: balancesError,
    refresh,
  } = useBalances();
  const userBalance = parseFloat(balances.PACA);

  // Calculate swap fee and estimated tokens based on bonding curve for new token creation
  const calculateEstimatedTokens = async (pacaInput: number) => {
    if (pacaInput <= 0) {
      setEstimatedTokens(0);
      setTokenPercentage(0);
      return;
    }

    try {
      // Calculate tokens based on amount after fee deduction
      const txFee = BigInt(swapFee);
      const amountIn = parseEther(pacaInput.toString()) - txFee;
      const initialSupply = BigInt(1000000000);
      // From line 223: router.addInitialLiquidity(1.1 * 10**6 * 1 ether);
      const liquidity = BigInt(1_100_000) * BigInt(10 ** 18);

      // Initial reserves: reserve0 = initialSupply, reserve1 = liquidity
      const reserve0 = initialSupply * BigInt(10 ** 18); // Convert to wei
      const reserve1 = liquidity;

      // For buying tokens: newReserve1 = reserve1 + amountIn, newReserve0 = k / newReserve1
      // amountOut = reserve0 - newReserve0
      const newReserve1 = reserve1 + amountIn;
      const newReserve0 = (reserve0 * reserve1) / newReserve1;
      const amountOut = reserve0 - newReserve0;
      const tokensReceived = parseFloat(formatEther(amountOut));
      setEstimatedTokens(tokensReceived);

      // Calculate percentage for new tokens (based on initial supply)
      const percentage =
        (tokensReceived / parseFloat(formatEther(reserve0))) * 100;
      setTokenPercentage(percentage);
    } catch (error) {
      console.error("Error calculating estimated tokens:", error);
      setEstimatedTokens(0);
      setTokenPercentage(0);
    }
  };

  const handlePacaChange = (value: string) => {
    const parsedValue = parseFloat(value);
    if (!isNaN(parsedValue) && parsedValue >= 0) {
      setPacaAmount(parsedValue);
    }
  };

  // Calculate estimated tokens when PACA amount changes
  useEffect(() => {
    if (pacaAmount > 0) {
      calculateEstimatedTokens(pacaAmount);
    } else {
      setEstimatedTokens(0);
      setTokenPercentage(0);
    }
  }, [pacaAmount]);

  // Check if user has sufficient balance for the total transaction
  const hasSufficientBalance = (): boolean => {
    if (balancesLoading || balancesError) return false;
    const totalAmount = pacaAmount + 25000 + swapFee;
    return userBalance >= totalAmount;
  };

  const validateBeforeSubmit = (): string | null => {
    if (!account.address) return "Please connect your wallet";
    if (balancesLoading) return "Loading balance data, please wait...";
    if (balancesError) return `Error loading balance: ${balancesError}`;

    const totalAmount = pacaAmount + 25000 + swapFee;
    if (totalAmount > userBalance)
      return `Insufficient balance. Total required: ${formatCurrency(totalAmount)} PACA (Max: ${formatCurrency(userBalance)} PACA)`;

    return null;
  };

  const ensureApproval = async (amount: number): Promise<boolean> => {
    try {
      const totalAmount =
        parseEther(amount.toString()) + parseEther(securityFee.toString());

      // Check current allowance
      const currentAllowance = (await readContract(config, {
        address: ENVS.PACAAI_CONTRACT_ADDRESS as `0x${string}`,
        abi: PacaAI.abi,
        functionName: "allowance",
        args: [
          account.address as `0x${string}`,
          ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
        ],
      })) as bigint;

      // If current allowance is sufficient, no need to approve
      if (currentAllowance >= totalAmount) {
        return true;
      }

      setIsApproving(true);
      toast.loading("Approving PACA tokens...", { id: "approve" });

      const approveTx = await writeContract(config, {
        address: ENVS.PACAAI_CONTRACT_ADDRESS as `0x${string}`,
        abi: PacaAI.abi,
        functionName: "approve",
        args: [ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`, totalAmount],
      });

      await publicClient.waitForTransactionReceipt({
        hash: approveTx,
        timeout: 60_000,
      });

      toast.success("PACA tokens approved successfully!", { id: "approve" });
      return true;
    } catch (error) {
      console.error("Token approval failed:", error);
      toast.error("Token approval failed", { id: "approve" });
      return false;
    } finally {
      setIsApproving(false);
    }
  };

  const launchToken = async (amount: number): Promise<string> => {
    try {
      toast.loading("Creating AI Model Token...", { id: "launch" });

      const launchTx = await writeContract(config, {
        address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
        abi: Bonding.abi,
        functionName: "launch",
        args: [
          modelData.modelName,
          modelData.ticker,
          modelData.huggingFaceLink,
          parseEther(amount.toString()),
        ],
      });

      const receipt = await publicClient.waitForTransactionReceipt({
        hash: launchTx,
      });

      // Extract token address from logs
      let tokenAddress = "";
      for (const log of receipt.logs || []) {
        if (log.topics && log.topics.length > 1) {
          tokenAddress = log.address;
          break;
        }
      }

      return tokenAddress;
    } catch (error) {
      toast.error(`Token creation failed`, { id: "launch" });
      throw error;
    }
  };

  const callTokenCreationWebhook = async (tokenAddress: string) => {
    try {
      const response = await fetch(`${ENVS.API_URL}/tokens/webhook/created`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ticker: modelData.ticker,
          tokenAddress: tokenAddress || "0x0000000000000000000000000000000000",
        }),
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Token creation webhook successful:", result);
      } else {
        console.error("Token creation webhook failed:", await response.text());
        throw new Error("Token creation webhook failed");
      }
    } catch (error) {
      console.error("Error calling token creation webhook:", error);
      throw new Error("Error calling token creation webhook");
    }
  };

  const handleSubmit = async () => {
    const validationError = validateBeforeSubmit();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }
    setErrorMessage("");

    try {
      setIsPending(true);
      const totalAmount = pacaAmount + 25000 + swapFee;

      const approvalSuccess = await ensureApproval(totalAmount);
      if (!approvalSuccess) {
        setIsPending(false);
        return;
      }

      const tokenAddress = await launchToken(pacaAmount);
      await callTokenCreationWebhook(tokenAddress);

      // Refresh token balances after successful token creation
      await refresh();
      toast.success("AI Model Token created successfully!", { id: "launch" });
      setIsPending(false);
      onClose();
      if (onSuccess) onSuccess();
    } catch (error) {
      console.error(error);
      setIsPending(false);
      toast.error("Token creation failed", { id: "launch" });
    }
  };

  return (
    <Popup
      isOpen={isOpen}
      onClose={onClose}
      title={<p className="truncate">Create {modelData.ticker}</p>}
      className="max-w-[500px]"
    >
      <div className="flex flex-col py-6 px-4 gap-4">
        <p className="text-lg text-center px-6">
          It's optional, but buying a small amount of coins can help protect
          your coin from snipers.
        </p>

        {/* PACA Amount */}
        <div>
          <p className="text-xl font-bold pb-1">$PACA Buy Amount</p>
          <Input
            placeholder="25000"
            type="number"
            bordered
            onChange={(e) => handlePacaChange(e.target.value)}
            value={pacaAmount.toString()}
            className="appearance-none"
          />
          {balancesError && (
            <div className="text-red-500">
              Error loading balance: {balancesError}
            </div>
          )}
          {errorMessage && <div className="text-red-500">{errorMessage}</div>}
          <div className="text-sm text-gray-400 mt-1">
            Balance:{" "}
            {!balancesLoading ? (
              <>{formatCurrency(userBalance)} PACA</>
            ) : (
              "Loading..."
            )}
          </div>
        </div>

        {/* You will receive */}
        <div className="text-xl flex flex-row items-center justify-start w-full gap-2">
          <p>Estimated tokens: {formatCurrency(estimatedTokens)}</p>
          <img
            src={modelData.profilePhoto || "./Deepseek.png"}
            alt={modelData.modelName || "Deepseek"}
            className="w-7 h-7 rounded-full"
          />
        </div>

        {/* Buy Details */}
        <div className="border-opacity-20 border-[2px] border-white rounded-md text-xl text-[#FFFFFF75] font-semibold py-2 px-4 bg-[#1A1A1A]">
          {/* Model Creation Fee */}
          <div className="py-3 border-opacity-20 border-b border-white flex flex-row items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <span>Model Creation Fee</span>
              {/* Info Icon */}
              <div className="relative group">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="cursor-pointer"
                >
                  <circle cx="12" cy="12" r="10" fill="#484848" />
                  <text
                    x="12"
                    y="16"
                    textAnchor="middle"
                    fontSize="12"
                    fill="#fff"
                  >
                    i
                  </text>
                </svg>
                <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-72 bg-[#222] text-white text-xs rounded-lg shadow-lg p-3 z-50 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-opacity duration-200 border border-[#484848]">
                  This fee will be returned to you when the model reaches
                  Singularity.
                </div>
              </div>
            </div>
            <div>
              <div className="flex flex-row items-center justify-center gap-2">
                <span>25000</span>
                <img
                  src="./AlpacaSmallLogo.svg"
                  alt="Deepseek"
                  className="w-6 h-6 rounded-full"
                />
              </div>
            </div>
          </div>
          {/* Swap Fee */}
          <div className="py-3 border-opacity-20 border-b border-white flex flex-row items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <span>Swap Fee</span>
              {/* Info Icon */}
              <div className="relative group">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="cursor-pointer"
                >
                  <circle cx="12" cy="12" r="10" fill="#484848" />
                  <text
                    x="12"
                    y="16"
                    textAnchor="middle"
                    fontSize="12"
                    fill="#fff"
                  >
                    i
                  </text>
                </svg>
                <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-72 bg-[#222] text-white text-xs rounded-lg shadow-lg p-3 z-50 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-opacity duration-200 border border-[#484848]">
                  This fee is charged when swapping pre-singularity tokens.
                </div>
              </div>
            </div>
            <div>
              <div className="flex flex-row items-center justify-center gap-2">
                <span>100</span>
                <img
                  src="./AlpacaSmallLogo.svg"
                  alt="PACA"
                  className="w-6 h-6 rounded-full"
                />
              </div>
            </div>
          </div>
          {/* Your Initial Buy */}
          <div className="py-3 border-opacity-20 border-b border-white flex flex-row items-start justify-between w-full">
            <div>
              <span>Your Initial Buy</span>
            </div>
            <div>
              <div className="flex flex-col items-end justify-center gap-3">
                <div className="flex flex-row items-center justify-center gap-2">
                  <span>
                    {pacaAmount > 0 && "-"}
                    {pacaAmount}
                  </span>
                  <img
                    src="./AlpacaSmallLogo.svg"
                    alt="PACA"
                    className="w-6 h-6 rounded-full"
                  />
                </div>
                <div className="flex flex-row items-center justify-center gap-2">
                  <span>
                    {estimatedTokens > 0 && "+"}
                    {formatCurrency(estimatedTokens)}
                  </span>
                  <img
                    src={modelData.profilePhoto || "./Deepseek.png"}
                    alt={modelData.modelName || "Deepseek"}
                    className="w-6 h-6 rounded-full"
                  />
                </div>
                {estimatedTokens > 0 && (
                  <div className="text-sm">
                    ({tokenPercentage.toFixed(2)}% of initial supply)
                  </div>
                )}
              </div>
            </div>
          </div>
          {/* Total */}
          <div className="py-3 flex flex-row items-start justify-between w-full text-white">
            <span>Total</span>
            <div className="flex flex-row items-center justify-center gap-2">
              <span>{formatCurrency(pacaAmount + 25000 + swapFee)}</span>
              <img
                src="./AlpacaSmallLogo.svg"
                alt="$PACA"
                className="w-6 h-6 rounded-full"
              />
            </div>
          </div>
        </div>

        <GradientButton
          name={
            balancesLoading
              ? "Loading Balance..."
              : isApproving
                ? "Approving..."
                : isPending
                  ? "Creating Token..."
                  : !hasSufficientBalance()
                    ? "Insufficient Balance"
                    : "Create AI Model Token"
          }
          onClick={handleSubmit}
          disabled={
            balancesLoading ||
            !!balancesError ||
            isPending ||
            isApproving ||
            !hasSufficientBalance()
          }
          isActive={
            hasSufficientBalance() && !balancesLoading && !balancesError
          }
          width="w-full"
          className="bg-[#1A1A1A]"
        />
      </div>
    </Popup>
  );
};

export default BuyTokenPopup;
