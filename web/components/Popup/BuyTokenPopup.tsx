"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAccount } from "wagmi";
import { writeContract, readContract } from "@wagmi/core";
import { config, publicClient } from "@/app/client-layout";
import { Input } from "@/components/ui/input";
import PrimaryButton from "../PrimaryButton";
import PacaAI from "@/abi/PacaAI.json";
import Bonding from "@/abi/Bonding.json";
import { ENVS } from "@/configuration";
import { parseEther, formatEther } from "viem";
import { toast } from "react-hot-toast";

interface HowWorksPopupProps {
  isOpen: boolean;
  onClose: () => void;
  modelData: {
    modelName: string;
    ticker: string;
    huggingFaceLink: string;
  };
  onSuccess?: () => void;
}

const BuyTokenPopup: React.FC<HowWorksPopupProps> = ({
  isOpen,
  onClose,
  modelData,
  onSuccess,
}) => {
  const account = useAccount();

  const popupRef = useRef<HTMLDivElement>(null);
  const [formData, setFormData] = useState({
    paca: 1000,
  });

  // State for balance loading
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

  // Safe way to get the balance
  const userBalance = balanceState.data
    ? parseFloat(formatEther(balanceState.data))
    : 0;

  const handleInputChange = (name: string, value: string) => {
    // Remove leading zeros but keep a valid numeric value
    let newValue = value.replace(/^0+/, "") || "0";

    // Convert to a number
    const parsedValue = parseFloat(newValue);

    // Ensure the number is within valid range
    if (!isNaN(parsedValue) && parsedValue >= 0 && parsedValue <= userBalance) {
      setFormData((prev) => ({
        ...prev,
        [name]: newValue, // Keep as string to prevent unnecessary type conversions in the input
      }));
    }
  };
  const [errors, setErrors] = useState({
    message: "",
  });

  // Function to call the token creation webhook
  const callTokenCreationWebhook = async (
    tokenAddress: string,
    transactionHash: string
  ) => {
    try {
      const response = await fetch(`${ENVS.API_URL}/tokens/webhook/created`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          modelName: modelData.modelName,
          ticker: modelData.ticker,
          huggingFaceLink: modelData.huggingFaceLink,
          tokenAddress: tokenAddress,
          transactionHash: transactionHash,
          creatorAddress: account.address,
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
    const errors: string[] = [];

    // Check if wallet is connected
    if (!account.address) {
      setErrors((prev) => ({
        ...prev,
        message: "Please connect your wallet",
      }));
      return;
    }

    // Check user's balance
    if (balanceState.isLoading) {
      setErrors((prev) => ({
        ...prev,
        message: "Loading balance data, please wait...",
      }));
      return;
    }

    if (balanceState.error) {
      setErrors((prev) => ({
        ...prev,
        message:
          "Error loading balance: " +
          (balanceState.error?.message || "Unknown error"),
      }));
      return;
    }

    if (formData.paca > userBalance) {
      setErrors((prev) => ({
        ...prev,
        message: `Insufficient balance. Maximum available: ${userBalance} PACA`,
      }));
      return;
    }

    setErrors((prev) => ({
      ...prev,
      message: "",
    }));

    // Calculate total Paca token amount to approve: purchase amount + fee defined in the Bonding contract
    const fee = (await readContract(config, {
      address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
      abi: Bonding.abi,
      functionName: "fee",
    })) as bigint;
    const approveAmount = parseEther(formData.paca.toString()) + fee;

    // Approve PacaAI token to Bonding Contract
    try {
      toast.loading("Approving PACA tokens...", { id: "approve" });
      const approveTx = await writeContract(config, {
        address: ENVS.PACAAI_CONTRACT_ADDRESS as `0x${string}`,
        abi: PacaAI.abi,
        functionName: "approve",
        args: [ENVS.BONDING_CONTRACT_ADDRESS, approveAmount],
      });

      console.log("Approval transaction sent:", approveTx);
      console.log("Waiting for approval confirmation...");
      const receipt = await publicClient.waitForTransactionReceipt({
        hash: approveTx,
      });
      console.log("Approval confirmed:", receipt);
      toast.success("PACA tokens approved successfully!", { id: "approve" });
    } catch (error) {
      console.error("Error in approval transaction:", error);
      toast.error(
        `Approval failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        { id: "approve" }
      );
      throw error;
    }

    // Launch Token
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
          parseEther(formData.paca.toString()),
        ],
      });
      console.log("Launch transaction sent:", launchTx);
      console.log("Waiting for launch confirmation...");
      const receipt = await publicClient.waitForTransactionReceipt({
        hash: launchTx,
      });
      console.log("Launch confirmed:", receipt);

      // Extract token address from transaction logs if available
      let tokenAddress = "";
      if (receipt.logs && receipt.logs.length > 0) {
        // Try to extract token address from logs
        // This might need adjustment based on the actual contract event structure
        for (const log of receipt.logs) {
          if (log.topics && log.topics.length > 1) {
            // Assuming the token address is in one of the log topics
            tokenAddress = log.address;
            break;
          }
        }
      }

      toast.success("AI Model Token created successfully!", { id: "launch" });

      // Call the webhook to save token data to database
      console.log("Token address:", tokenAddress);
      if (tokenAddress) {
        await callTokenCreationWebhook(tokenAddress, launchTx);
      }

      onClose(); // Close the current popup
      if (onSuccess) {
        onSuccess(); // Close the parent popup
      }
    } catch (error) {
      console.error("Error in launch transaction:", error);
      toast.error(
        `Token creation failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        { id: "launch" }
      );
      throw error;
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        popupRef.current &&
        !popupRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  // Add these variables above the return statement
  const modelCreationFee = 100;
  const initialBuy = Number(formData.paca) || 0;
  const total = modelCreationFee + initialBuy;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-20 z-50">
      <div
        ref={popupRef}
        className="bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-lg w-full max-w-[567px] pt-1 backdrop-blur-lg relative"
      >
        <div className="flex items-center justify-between gap-2 border-opacity-20 p-2 border-b border-[#FFF] text-[21px] font-bold font-Ubuntu">
          Choose How Much {modelData.ticker} To Buy
          <button
            onClick={onClose}
            className="text-white hover:text-gray-300"
            aria-label="Close"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
        <div className="p-3 flex justify-between items-center flex-row bg-[#0B0B0B] overflow-y-auto w-full">
          <div className="flex flex-row items-center justify-center w-full">
            <div className="text-[21px] font-Ubuntu font-regular text-center w-full">
              It's optional, but buying a small amount of coins can help protect
              your coin from snipers.
            </div>
          </div>
        </div>

        <div className="flex flex-col p-3">
          <div className="gap-3  w-full p-2 mb-10 justify-center bg-[#0B0B0B]   rounded-[8px]">
            <div>
              <div>PACA</div>
              <Input
                className="bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-[8px] text-[#FFF] text-[14px] font-bold font-Ubuntu placeholder:text-[#FFF]"
                placeholder="Enter PACA"
                type="number"
                onChange={(e) => handleInputChange("paca", e.target.value)}
                value={formData.paca}
              />
              {balanceState.isLoading && (
                <div className="text-yellow-500">Loading balance...</div>
              )}
              {balanceState.error && (
                <div className="text-red-500">
                  Error loading balance:{" "}
                  {balanceState.error?.message || "Unknown error"}
                </div>
              )}
              {errors.message && (
                <div className="text-red-500">{errors.message}</div>
              )}
              <div className="text-sm text-gray-400 mt-1">
                Available:{" "}
                {balanceState.isFetched
                  ? `${userBalance.toFixed(4)} PACA`
                  : "Loading..."}
              </div>
            </div>
            <div className="mt-4 flex justify-between items-center flex-row bg-[#0B0B0B] overflow-y-auto w-full">
              <div className="text-[21px] font-Ubuntu font-regular gap-2  flex flex-row items-center justify-start w-full">
                You will receive 0
                <img
                  src="./Deepseek.png"
                  alt="Deepseek"
                  className="w-5 h-5 rounded-full"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-between border-opacity-20 border border-[#FFF] rounded-[8px] p-2 items-center flex-col  bg-[#0B0B0B] overflow-y-auto w-full">
              <div className="p-1 text-[21px] border-opacity-20 border-b border-[#FFF] font-Ubuntu font-bold gap-2 text-[#FFFFFF50]  flex flex-row items-center justify-between w-full">
                <div className="flex items-center gap-2">
                  <span>Model Creation Fee</span>
                  <div className="relative group">
                    <svg
                      width="20"
                      height="20"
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
                        fontSize="14"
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
                    <span>100</span>
                    <img
                      src="./AlpacaSmallLogo.svg"
                      alt="Deepseek"
                      className="w-5 h-5 rounded-full"
                    />
                  </div>
                </div>
              </div>
              <div className="p-1 text-[21px] font-Ubuntu font-bold gap-2 text-[21px] font-bold gap-2 text-[#FFFFFF50] border-opacity-20 border-b border-[#FFF] flex flex-row items-start justify-between w-full">
                <div>
                  <span>Your Initial Buy</span>
                </div>
                <div>
                  <div className="flex flex-col items-end justify-center gap-2">
                    <div className="flex flex-row items-center justify-center gap-2">
                      <span>{initialBuy}</span>
                      <img
                        src="./AlpacaSmallLogo.svg"
                        alt="Deepseek"
                        className="w-5 h-5 rounded-full"
                      />
                    </div>
                    <div className="flex flex-row items-center justify-center gap-2">
                      <span>0 (0%)</span>
                      <img
                        src="./Deepseek.png"
                        alt="Deepseek"
                        className="w-5 h-5 rounded-full"
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-1 text-[21px] font-Ubuntu font-bold gap-2 text-[#FFFFFF]   flex flex-row items-start justify-between w-full">
                <div>
                  <span>Total</span>
                </div>
                <div>
                  <div className="flex flex-col items-end justify-center gap-2">
                    <div className="flex flex-row items-center justify-center gap-2">
                      <span>{total}</span>
                      <img
                        src="./AlpacaSmallLogo.svg"
                        alt="Deepseek"
                        className="w-5 h-5 rounded-full"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <PrimaryButton
            name={
              balanceState.isLoading
                ? "Loading Balance..."
                : "Create AI Model Token"
            }
            onClick={handleSubmit}
            disabled={balanceState.isLoading || !!balanceState.error}
          />
        </div>
      </div>
    </div>
  );
};

export default BuyTokenPopup;
