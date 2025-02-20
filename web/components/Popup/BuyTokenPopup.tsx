"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAccount, useWriteContract, useBalance } from "wagmi";
import { Input } from "@/components/ui/input";
import PrimaryButton from "../PrimaryButton";
import PacaAI from "@/abi/PacaAI.json";
import Bonding from "@/abi/Bonding.json";
import { ENVS } from "@/configuration";
import { parseEther } from "viem";

interface HowWorksPopupProps {
  isOpen: boolean;
  onClose: () => void;
  modelData: {
    profilePhoto: string;
    modelName: string;
    ticker: string;
    modelType: string;
    huggingFaceLink: string;
    description: string;
  };
}

const BuyTokenPopup: React.FC<HowWorksPopupProps> = ({
  isOpen,
  onClose,
  modelData,
}) => {
  const account = useAccount();
  const { data: hash, writeContract } = useWriteContract();

  const popupRef = useRef<HTMLDivElement>(null);
  const [formData, setFormData] = useState({
    paca: 0,
  });

  const balance = useBalance({
    address: account.address,
    token: ENVS.PACAAI_CONTRACT_ADDRESS as `0x${string}`,
  });

  const handleInputChange = (name: string, value: string) => {
    // Remove leading zeros but keep a valid numeric value
    let newValue = value.replace(/^0+/, "") || "0";

    // Convert to a number
    const parsedValue = parseFloat(newValue);
    const maxBalance = balance.data?.formatted
      ? parseFloat(balance.data.formatted)
      : 0;

    // Ensure the number is within valid range
    if (!isNaN(parsedValue) && parsedValue >= 0 && parsedValue <= maxBalance) {
      setFormData((prev) => ({
        ...prev,
        [name]: newValue, // Keep as string to prevent unnecessary type conversions in the input
      }));
    }
  };
  const [errors, setErrors] = useState({
    message: "",
  });

  const handleSubmit = async () => {
    console.log(formData);
    const errors: string[] = [];

    // Check PACA token input
    // if (formData.paca <= 0) {
    //   setErrors((prev) => ({
    //     ...prev,
    //     message: "PACA amount must be greater than 0",
    //   }));
    //   return;
    // }

    // Check user's balance
    const maxBalance = balance.data?.formatted
      ? parseFloat(balance.data.formatted)
      : 0;

    if (formData.paca > maxBalance) {
      setErrors((prev) => ({
        ...prev,
        message: "Insufficient balance. Maximum available: ${maxBalance} PACA",
      }));
      return;
    }

    // Check if wallet is connected
    if (!account.address) {
      setErrors((prev) => ({
        ...prev,
        message: "Please connect your wallet",
      }));
      return;
    }
    setErrors((prev) => ({
      ...prev,
      message: "",
    }));
    // Approve PacaAI token to Bonding Contract
    writeContract({
      address: ENVS.PACAAI_CONTRACT_ADDRESS as `0x${string}`,
      abi: PacaAI.abi,
      functionName: "approve",
      args: [
        ENVS.BONDING_CONTRACT_ADDRESS,
        parseEther(formData.paca.toString()),
      ],
    });

    // Launch Agent
    writeContract({
      address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
      abi: Bonding.abi,
      functionName: "launch",
      args: [
        modelData.modelName,
        modelData.ticker,
        [0, 1, 2],
        modelData.description,
        modelData.profilePhoto,
        ["twitter", "telegram", "youtube", modelData.huggingFaceLink],
        parseEther(formData.paca.toString()),
      ],
    });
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
              {errors.message && (
                <div className="text-red-500">{errors.message}</div>
              )}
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
                <div>
                  <span>Model Creation Fee</span>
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
              <div className="p-1 text-[21px] font-Ubuntu font-bold gap-2 text-[#FFFFFF50] border-opacity-20 border-b border-[#FFF] flex flex-row items-start justify-between w-full">
                <div>
                  <span>Your Initial Buy</span>
                </div>
                <div>
                  <div className="flex flex-col items-end justify-center gap-2">
                    <div className="flex flex-row items-center justify-center gap-2">
                      <span>100</span>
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
                      <span>100</span>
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

          <PrimaryButton name="Create AI Model Token" onClick={handleSubmit} />
        </div>
      </div>
    </div>
  );
};

export default BuyTokenPopup;
