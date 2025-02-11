"use client";

import React, { useState, useEffect, useRef } from "react";
import { Input } from "../ui/input";
import PrimaryButton from "../PrimaryButton";
import SecondaryButton from "../SecondaryButton";

interface HowWorksPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

const HowWorksPopup: React.FC<HowWorksPopupProps> = ({ isOpen, onClose }) => {
  const [searchTerm, setSearchTerm] = useState("");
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

  const ProjectCard = ({
    project = "Deepseek",
    value = "$170.10m",
    change = "+30%",
  }) => (
    <div className="flex justify-between h-[104px] w-[495px] items-center gap-5 rounded-[8px] px-4 backdrop-blur-[12px] bg-[#151515] border-opacity-20 border border-[#FFF]">
      <div className="flex items-center gap-2">
        <img
          src="./Deepseek.png"
          alt={project}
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
            alt={project}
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
        alt={project}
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

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-20 z-50">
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
                Alpaca Ensures that all created tokens are safe to trade through
                a<br /> secure and battle-tested token launching system. Each
                coin on pump is <br />a
                <span className="text-[#FF4E00]">fair-launch</span> with{" "}
                <span className="text-[#FF4E00]">no presale</span> and{" "}
                <span className="text-[#FF4E00]">no team allocation</span>.
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 min-h-[40vh] p-2 justify-center">
            <div className="flex justify-center h-auto w-auto items-center gap-5 rounded-[8px] px-4 backdrop-blur-[12px] bg-[#151515] border-opacity-20 border border-[#FFF]">
              <div className="flex flex-col items-center justify-center gap-2">
                <img
                  src="./Deepseek.png"
                  alt={"project"}
                  className="w-[64px] h-[64px] rounded-full"
                />
                <div className="flex flex-col items-center text-center">
                  <p className="text-[21px] font-bold font-Ubuntu">
                    Step 1: Model Selection
                  </p>
                  <p className="text-[21px] font-regular font-Ubuntu">
                    A supporter chooses a Hugging Face model (ie:
                    <a
                      href="https://huggingface.co/deepseek-ai/DeepSeek-V3"
                      target="_blank"
                      className="color-blue underline"
                    >
                      DeepSeek-V3
                    </a>
                    )
                  </p>
                </div>
              </div>
            </div>
            <div className="flex justify-center h-auto w-auto items-center gap-5 rounded-[8px] px-4 backdrop-blur-[12px] bg-[#151515] border-opacity-20 border border-[#FFF]">
              <div className="flex flex-col items-center justify-center gap-2">
                <img
                  src="./Deepseek.png"
                  alt={"project"}
                  className="w-[64px] h-[64px] rounded-full"
                />
                <div className="flex flex-col items-center text-center">
                  <p className="text-[21px] font-bold font-Ubuntu">
                    Step 2: Token Generation Event (TGE):
                  </p>
                  <p className="text-[21px] font-regular font-Ubuntu">
                    A new fungible ERC-7641 token (backwards compatible with
                    ERC-20) representing the model is minted, and bonding curve
                    is created in a single transaction (same parameters as
                    Virtuals, 1B tokens, etc). For example, if the model is
                    "DeepSeek-V3," the token would be $DeepSeek-V3.
                  </p>
                </div>
              </div>
            </div>
            <div className="flex justify-center h-auto w-auto items-center gap-5 rounded-[8px] px-4 backdrop-blur-[12px] bg-[#151515] border-opacity-20 border border-[#FFF]">
              <div className="flex flex-col items-center justify-center gap-2">
                <img
                  src="./Deepseek.png"
                  alt={"project"}
                  className="w-[64px] h-[64px] rounded-full"
                />
                <div className="flex flex-col items-center text-center">
                  <p className="text-[21px] font-bold font-Ubuntu">
                    Step 3: Liquidity Pool (LP) Creation & Governance
                  </p>
                  <p className="text-[21px] font-regular font-Ubuntu">
                    Once the bonding curve limit is reached ($42k market cap) a
                    $Model_token paired with $PACA token liquidity pool is
                    created, upholding fair launch principles. Governance is
                    delegated to a bot for ease and speed. LP tokens are locked
                    to ensure long-term commitment, stability and deflationary
                    economics.
                  </p>
                </div>
              </div>
            </div>
            <div className="flex justify-center h-auto w-auto items-center gap-5 rounded-[8px] px-4 backdrop-blur-[12px] bg-[#151515] border-opacity-20 border border-[#FFF]">
              <div className="flex flex-col items-center justify-center gap-2">
                <img
                  src="./Deepseek.png"
                  alt={"project"}
                  className="w-[64px] h-[64px] rounded-full"
                />
                <div className="flex flex-col items-center text-center">
                  <p className="text-[21px] font-bold font-Ubuntu">
                    Step 4: Model Development Allocation
                  </p>
                  <p className="text-[21px] font-regular font-Ubuntu">
                    2π tokens (6.28318%) are locked for model development and
                    released upon initial model offering (IMO). These tokens are
                    used to support model maintainers, infrastructure &
                    inference costs to ensure the models can be utilized by as
                    many AI agents as possible.
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div className="p-3 flex justify-between items-center flex-row bg-[#0B0B0B] overflow-y-auto w-full">
            <div className="flex flex-row items-center justify-center w-full">
              <div className="text-[21px] font-Ubuntu font-regular text-center w-full">
                There is a <span className="text-[#FF4E00]"> 1% fee</span> on
                all trades that happen on pump.
              </div>
            </div>
          </div>
          <div className=" flex items-center gap-3 justify-center m-10">
            <SecondaryButton name="Understood" onClick={onClose} />
            <PrimaryButton name="Create a new model" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default HowWorksPopup;
