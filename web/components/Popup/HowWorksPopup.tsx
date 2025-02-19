"use client";

import React, { useState, useEffect, useRef } from "react";
import { Input } from "../ui/input";
import PrimaryButton from "../PrimaryButton";
import SecondaryButton from "../SecondaryButton";

interface HowWorksPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

const ProjectCard = ({
  project = "Deepseek",
  value = "$170.10m",
  change = "+30%",
}) => (
  <div className="flex justify-between h-[104px] w-[495px] items-center gap-5 rounded-[8px] px-4 backdrop-blur-[12px] bg-[#151515] border-opacity-20 border border-[#FFF]">
    <div className="flex items-center gap-2">
      <img
        src="./Deepseek.png"
        alt={`${project} logo`}
        className="w-[64px] h-[64px] rounded-full"
      />
      <div className="flex flex-col">
        <p className="text-[21px] font-bold font-Ubuntu">{project}</p>
        <div className="text-[21px] text-[#fff] font-bold font-Ubuntu">
          {value}
        </div>
      </div>
    </div>
    <div className="flex flex-col">
      <p className="text-[14px] font-bold font-Ubuntu">{project}</p>
      <div className="text-[14px] text-[#6FCFB2] font-bold font-Ubuntu">
        {change}
      </div>
    </div>
    <div className="flex items-center">
      {[...Array(4)].map((_, i) => (
        <img
          key={i}
          src="./Deepseek.png"
          alt={`${project} logo ${i + 1}`}
          className="w-5 h-5 rounded-full"
        />
      ))}
    </div>
  </div>
);

const BoostedProject = ({ project = "Deepseek", change = "+30%" }) => (
  <div className="flex items-center gap-2">
    <img
      src="./Deepseek.png"
      alt={`${project} logo`}
      className="w-[36px] h-[36px] rounded-full"
    />
    <div className="flex flex-col">
      <p className="text-[14px] font-bold font-Ubuntu">{project}</p>
      <div className="text-[14px] text-[#6FCFB2] font-bold font-Ubuntu">
        {change}
      </div>
    </div>
  </div>
);

const HowWorksPopup: React.FC<HowWorksPopupProps> = ({ isOpen, onClose }) => {
  const popupRef = useRef<HTMLDivElement>(null);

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
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-10 z-50">
      <div
        ref={popupRef}
        className="bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-lg w-full max-w-[1050px] pt-1 backdrop-blur-lg relative"
      >
        <div className="flex items-center justify-between gap-2 border-opacity-20 p-2 border-b border-[#FFF] text-[21px] font-bold font-Ubuntu">
          How it works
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

        <div className="flex flex-col">
          <div className="p-3 flex justify-between items-center flex-row bg-[#0B0B0B] overflow-y-auto w-full">
            <div className="flex flex-row items-center justify-center w-full">
              <div className="text-[21px] font-Ubuntu font-regular text-center w-full">
                All $Paca model tokens are based on live AI models from{" "}
                <a href="https://huggingface.co/" className="underline">
                  HuggingFace.co
                </a>{" "}
                <br /> $Model tokens are{" "}
                <span className="text-[#FF4E00]">fair-launch</span> with{" "}
                <span className="text-[#FF4E00]">no presale</span> and{" "}
                <span className="text-[#FF4E00]">no team allocation</span>.
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 min-h-[40vh] p-4">
            <div className="grid-item bg-[#151515] border border-[#FFF] border-opacity-20 rounded-[8px] p-6">
              <div className="flex flex-col items-center text-center gap-6">
                <p className="text-[21px] font-bold font-Ubuntu">
                  🤗 [Step 1: Model Selection]
                </p>
                <p className="text-[21px] font-Ubuntu">
                  Pick a top model from Hugging Face
                  <br /> (ie: DeepSeek-R1)
                </p>
              </div>
            </div>

            <div className="grid-item bg-[#151515] border border-[#FFF] border-opacity-20 rounded-[8px] p-6">
              <div className="flex flex-col items-center text-center gap-6">
                <p className="text-[21px] font-bold font-Ubuntu">
                  🚀 [Step 2: Training Phase]
                </p>
                <p className="text-[21px] font-Ubuntu">
                  Buy the $Model token before singularity ($42k market cap)
                </p>
              </div>
            </div>

            <div className="grid-item bg-[#151515] border border-[#FFF] border-opacity-20 rounded-[8px] p-6">
              <div className="flex flex-col items-center text-center gap-6">
                <p className="text-[21px] font-bold font-Ubuntu">
                  🦙 [Step 3: Convergence]
                </p>
                <p className="text-[21px] font-Ubuntu">
                  Sell at any time to lock in profits or losses
                </p>
              </div>
            </div>

            <div className="grid-item bg-[#151515] border border-[#FFF] border-opacity-20 rounded-[8px] p-6">
              <div className="flex flex-col items-center text-center gap-6">
                <p className="text-[21px] font-bold font-Ubuntu">
                  ♾️ [Step 4: Singularity]
                </p>
                <p className="text-[21px] font-Ubuntu">
                  At $42k $Paca $Model liquidity pool is created on Uniswap. LP
                  tokens are locked/burned for stability & deflationary
                  economics
                </p>
              </div>
            </div>
          </div>
          <div className="p-3 flex justify-between items-center flex-row bg-[#0B0B0B] overflow-y-auto w-full">
            <div className="flex flex-row items-center justify-center w-full">
              <div className="text-[21px] font-Ubuntu font-regular text-center w-full">
                [ Privacy Policy ] [ About & Fees ] [ Terms & Conditions ]
              </div>
            </div>
          </div>
          <div className="p-3 flex justify-between items-center flex-row bg-[#0B0B0B] overflow-y-auto w-full">
            <div className="flex flex-col items-center justify-center w-full">
              <div className="text-[21px] font-Ubuntu font-regular text-center w-full">
                By clicking these buttons you agree to the terms & conditions
                and certify that you are over 18
              </div>
            </div>
          </div>

          <div className=" flex items-center gap-3 justify-center ">
            <SecondaryButton name="Understood" onClick={onClose} />
            <PrimaryButton name="I’m Ready For Singularity" onClick={onClose} />
          </div>
          <div className="p-3 flex justify-between items-center flex-row bg-[#0B0B0B] overflow-y-auto w-full">
            <div className="flex flex-col items-center justify-center w-full">
              <div className="text-[18px] font-Ubuntu font-regular text-center w-full">
                <b>Model Development Fees:</b> There is a <b>1% fee</b> on all
                trades that happen on $Paca Models & 2π tokens <b>(6.3%)</b> for
                model development released at Initial Model Offering (IMO){" "}
                <u>read more here</u>. These tokens are used to support model
                maintainers, infrastructure & inference costs to ensure the
                models can be utilized as a public good by as many AI agents as
                possible.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HowWorksPopup;
