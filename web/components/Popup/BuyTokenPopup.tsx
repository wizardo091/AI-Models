"use client";

import Bonding from "@/abi/Bonding.json";
import PacaAI from "@/abi/PacaAI.json";
import { config, publicClient } from "@/app/client-layout";
import { Input } from "@/components/ui/input";
import { ENVS } from "@/configuration";
import { readContract, writeContract } from "@wagmi/core";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import { formatEther, parseEther } from "viem";
import { useAccount } from "wagmi";
import { GradientButton } from "../ui/button";
import Popup from "./Popup";
import { formatCurrency } from "@/lib/numbers";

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
  const [balanceState, setBalanceState] = useState({
    data: undefined as bigint | undefined,
    isLoading: false,
    isError: false,
    error: null as Error | null,
    isFetched: false,
  });

  // Function to fetch the balance
  const fetchBalance = async () => {
    if (!account.address) return;

    setBalanceState((prev) => ({
      ...prev,
      isLoading: true,
      isError: false,
      error: null,
    }));

    try {
      // Fetch token balance directly from API
      const response = await fetch(
        `/api/token-balance?tokenAddress=${ENVS.PACAAI_CONTRACT_ADDRESS}&userAddress=${account.address}`
      );

      if (!response.ok) {
        throw new Error(`Error fetching balance: ${await response.text()}`);
      }

      const data = await response.json();
      setBalanceState({
        data: BigInt(data.value),
        isLoading: false,
        isError: false,
        error: null,
        isFetched: true,
      });
    } catch (error) {
      console.error("Error fetching token balance:", error);
      setBalanceState({
        data: undefined,
        isLoading: false,
        isError: true,
        error: error instanceof Error ? error : new Error(String(error)),
        isFetched: true,
      });
    }
  };

  // Load balance on component mount and when account changes
  useEffect(() => {
    if (account.address) {
      fetchBalance();
    }
  }, [account.address]);

  // Refresh balance when popup is opened
  useEffect(() => {
    if (isOpen && account.address) {
      fetchBalance();
    }
  }, [isOpen, account.address]);

  const userBalance = useMemo(() => {
    return balanceState.data ? parseFloat(formatEther(balanceState.data)) : 0;
  }, [balanceState.data]);

  const handlePacaChange = (value: string) => {
    const parsedValue = parseFloat(value);
    if (!isNaN(parsedValue) && parsedValue >= 0) {
      setPacaAmount(parsedValue);
    }
  };

  const validateBeforeSubmit = (): string | null => {
    if (!account.address) return "Please connect your wallet";
    if (balanceState.isLoading) return "Loading balance data, please wait...";
    if (balanceState.error)
      return `Error loading balance: ${
        balanceState.error?.message || "Unknown error"
      }`;
    if (pacaAmount > userBalance)
      return `Insufficient balance. Max: ${userBalance} PACA`;

    return null;
  };

  const approveTokens = async (amount: number) => {
    const securityFee = (await readContract(config, {
      address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
      abi: Bonding.abi,
      functionName: "securityFee",
    })) as bigint;
    const approveAmount = parseEther(amount.toString()) + securityFee;

    try {
      toast.loading("Approving PACA tokens...", { id: "approve" });
      const approveTx = await writeContract(config, {
        address: ENVS.PACAAI_CONTRACT_ADDRESS as `0x${string}`,
        abi: PacaAI.abi,
        functionName: "approve",
        args: [ENVS.BONDING_CONTRACT_ADDRESS, approveAmount],
      });

      await publicClient.waitForTransactionReceipt({ hash: approveTx });
      toast.success("PACA tokens approved successfully!", { id: "approve" });
    } catch (error) {
      toast.error(
        `Approval failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        { id: "approve" }
      );
      throw error;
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
      toast.error(
        `Token creation failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        { id: "launch" }
      );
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
      }
    } catch (error) {
      console.error("Error calling token creation webhook:", error);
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
      await approveTokens(pacaAmount);
      const tokenAddress = await launchToken(pacaAmount);

      await callTokenCreationWebhook(tokenAddress);

      toast.success("AI Model Token created successfully!", { id: "launch" });

      onClose();
      if (onSuccess) onSuccess();
    } catch (error) {
      // Error messages are already toasts in the helpers
      console.error(error);
    }
  };

  if (!isOpen) return null;

  return (
    <Popup
      isOpen={isOpen}
      onClose={onClose}
      title={
        <p className="truncate">
          <span className="hidden md:inline">
            Choose How Much {modelData.ticker} To Buy
          </span>
          <span className="md:hidden">Buy {modelData.ticker}</span>
        </p>
      }
      className="max-w-[500px]"
    >
      <div className="flex flex-col py-6 px-4 gap-4">
        <p className="text-lg text-center px-6">
          It's optional, but buying a small amount of coins can help protect
          your coin from snipers.
        </p>

        {/* PACA Amount */}
        <div>
          <p className="text-xl font-bold pb-1">$PACA</p>
          <Input
            placeholder="25000"
            type="number"
            bordered
            onChange={(e) => handlePacaChange(e.target.value)}
            value={pacaAmount.toString()}
            className="appearance-none"
          />
          {balanceState.error && (
            <div className="text-red-500">
              Error loading balance:{" "}
              {balanceState.error?.message || "Unknown error"}
            </div>
          )}
          {errorMessage && <div className="text-red-500">{errorMessage}</div>}
          <div className="text-sm text-gray-400 mt-1">
            Balance:{" "}
            {balanceState.isFetched ? (
              <>{formatCurrency(userBalance)} PACA</>
            ) : (
              "Loading..."
            )}
          </div>
        </div>

        {/* You will receive */}
        <div className="text-xl flex flex-row items-center justify-start w-full gap-2">
          <p>You will receive 0</p>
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
          {/* Your Initial Buy */}
          <div className="py-3 border-opacity-20 border-b border-white flex flex-row items-start justify-between w-full">
            <div>
              <span>Your Initial Buy</span>
            </div>
            <div>
              <div className="flex flex-col items-end justify-center gap-3">
                <div className="flex flex-row items-center justify-center gap-2">
                  <span>{pacaAmount}</span>
                  <img
                    src="./AlpacaSmallLogo.svg"
                    alt="Deepseek"
                    className="w-6 h-6 rounded-full"
                  />
                </div>
                <div className="flex flex-row items-center justify-center gap-2">
                  <span>0 (0%)</span>
                  <img
                    src={modelData.profilePhoto || "./Deepseek.png"}
                    alt={modelData.modelName || "Deepseek"}
                    className="w-6 h-6 rounded-full"
                  />
                </div>
              </div>
            </div>
          </div>
          {/* Total */}
          <div className="py-3 flex flex-row items-start justify-between w-full">
            <span>Total</span>
            <div className="flex flex-row items-center justify-center gap-2">
              <span>{pacaAmount + 25000}</span>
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
            balanceState.isLoading
              ? "Loading Balance..."
              : "Create AI Model Token"
          }
          onClick={handleSubmit}
          disabled={balanceState.isLoading || !!balanceState.error}
          isActive={true}
          width="w-full"
          className="bg-[#1A1A1A]"
        />
      </div>
    </Popup>
  );
};

export default BuyTokenPopup;
