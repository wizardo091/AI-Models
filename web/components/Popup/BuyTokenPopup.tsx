"use client";

import React, { useState, useEffect, useRef } from "react";
import { useWriteContract } from "wagmi";
import { Input } from "@/components/ui/input";
import PrimaryButton from "../PrimaryButton";
import SecondaryButton from "../SecondaryButton";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import PacaAI from "@/abi/PacaAI.json";
import Bonding from "@/abi/Bonding.json";
import { ENVS } from "@/configuration";
import { parseEther } from "viem";

const formSchema = z.object({
  paca: z.string(),
});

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
  const { data: hash, writeContract } = useWriteContract();
  const [searchTerm, setSearchTerm] = useState("");
  const popupRef = useRef<HTMLDivElement>(null);
  const [formData, setFormData] = useState({
    paca: "",
  });
  const handleInputChange = (name: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async () => {
    console.log(formData);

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
        ["twitter", "telegram", "youtube", "website"],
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
          Choose How Much $DEEP To Buy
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
                onChange={(e) => handleInputChange("paca", e.target.value)}
              />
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
