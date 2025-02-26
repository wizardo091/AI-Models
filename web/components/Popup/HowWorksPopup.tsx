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
  <div className="flex justify-between w-full max-w-[495px] h-auto min-h-[104px] items-center gap-3 rounded-[8px] px-3 sm:px-4 py-3 backdrop-blur-[12px] bg-[#151515] border-opacity-20 border border-[#FFF]">
    <div className="flex items-center gap-2">
      <img
        src="./Deepseek.png"
        alt={`${project} logo`}
        className="w-[40px] h-[40px] sm:w-[64px] sm:h-[64px] rounded-full"
      />
      <div className="flex flex-col">
        <p className="text-[16px] sm:text-[21px] font-bold font-Ubuntu">
          {project}
        </p>
        <div className="text-[16px] sm:text-[21px] text-[#fff] font-bold font-Ubuntu">
          {value}
        </div>
      </div>
    </div>
    <div className="flex flex-col">
      <p className="text-[12px] sm:text-[14px] font-bold font-Ubuntu">
        {project}
      </p>
      <div className="text-[12px] sm:text-[14px] text-[#6FCFB2] font-bold font-Ubuntu">
        {change}
      </div>
    </div>
    <div className="flex items-center">
      {[...Array(4)].map((_, i) => (
        <img
          key={i}
          src="./Deepseek.png"
          alt={`${project} logo ${i + 1}`}
          className="w-4 sm:w-5 h-4 sm:h-5 rounded-full"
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
      className="w-[30px] h-[30px] sm:w-[36px] sm:h-[36px] rounded-full"
    />
    <div className="flex flex-col">
      <p className="text-[12px] sm:text-[14px] font-bold font-Ubuntu">
        {project}
      </p>
      <div className="text-[12px] sm:text-[14px] text-[#6FCFB2] font-bold font-Ubuntu">
        {change}
      </div>
    </div>
  </div>
);
// Modify your export to include this functionality:
const HowWorksPopupWithFirstTimeCheck = () => {
  const [showPopup, setShowPopup] = useState(false);

  useEffect(() => {
    // Check if popup has been shown before
    const hasPopupBeenShown = localStorage.getItem("howWorksPopupShown");

    if (!hasPopupBeenShown) {
      // If popup hasn't been shown, show it now
      setShowPopup(true);
      // Set flag in localStorage to remember that it's been shown
      localStorage.setItem("howWorksPopupShown", "true");
    }
  }, []);

  const handleClose = () => {
    setShowPopup(false);
  };

  return <HowWorksPopup isOpen={showPopup} onClose={handleClose} />;
};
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
      // Prevent body scrolling when popup is open
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      // Restore body scrolling when popup is closed
      document.body.style.overflow = "auto";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-2 sm:pt-10 z-50 p-2 sm:p-4 overflow-y-auto">
      <div
        ref={popupRef}
        className="bg-[#0B0B0B] border-opacity-20 border border-[#FFF] rounded-lg w-full max-w-[1050px] pt-1 backdrop-blur-lg relative max-h-[90vh] overflow-y-auto"
      >
        <div className="sticky top-0 z-10 bg-[#0B0B0B] flex items-center justify-between gap-2 border-opacity-20 p-2 border-b border-[#FFF] text-[16px] sm:text-[21px] font-bold font-Ubuntu">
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
          <div className="p-2 sm:p-3 flex justify-between items-center flex-row bg-[#0B0B0B] w-full">
            <div className="flex flex-row items-center justify-center w-full">
              <div className="text-[14px] sm:text-[18px] md:text-[21px] font-Ubuntu font-regular text-center w-full">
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 p-3 sm:p-4">
            <div className="grid-item bg-[#151515] border border-[#FFF] border-opacity-20 rounded-[8px] p-3 sm:p-6">
              <div className="flex flex-col items-center text-center gap-3 sm:gap-6">
                <p className="text-[16px] sm:text-[21px] font-bold font-Ubuntu">
                  🤗 [Step 1: Model Selection]
                </p>
                <p className="text-[14px] sm:text-[18px] md:text-[21px] font-Ubuntu">
                  Pick a top model from Hugging Face
                  <br /> (ie: DeepSeek-R1)
                </p>
              </div>
            </div>

            <div className="grid-item bg-[#151515] border border-[#FFF] border-opacity-20 rounded-[8px] p-3 sm:p-6">
              <div className="flex flex-col items-center text-center gap-3 sm:gap-6">
                <p className="text-[16px] sm:text-[21px] font-bold font-Ubuntu">
                  🚀 [Step 2: Training Phase]
                </p>
                <p className="text-[14px] sm:text-[18px] md:text-[21px] font-Ubuntu">
                  Buy the $Model token before singularity ($42k market cap)
                </p>
              </div>
            </div>

            <div className="grid-item bg-[#151515] border border-[#FFF] border-opacity-20 rounded-[8px] p-3 sm:p-6">
              <div className="flex flex-col items-center text-center gap-3 sm:gap-6">
                <p className="text-[16px] sm:text-[21px] font-bold font-Ubuntu">
                  🦙 [Step 3: Convergence]
                </p>
                <p className="text-[14px] sm:text-[18px] md:text-[21px] font-Ubuntu">
                  Sell at any time to lock in profits or losses
                </p>
              </div>
            </div>

            <div className="grid-item bg-[#151515] border border-[#FFF] border-opacity-20 rounded-[8px] p-3 sm:p-6">
              <div className="flex flex-col items-center text-center gap-3 sm:gap-6">
                <p className="text-[16px] sm:text-[21px] font-bold font-Ubuntu">
                  ♾️ [Step 4: Singularity]
                </p>
                <p className="text-[14px] sm:text-[18px] md:text-[21px] font-Ubuntu">
                  At $42k $Paca $Model liquidity pool is created on Uniswap. LP
                  tokens are locked/burned for stability & deflationary
                  economics
                </p>
              </div>
            </div>
          </div>

          <div className="p-2 sm:p-3 flex justify-between items-center flex-row bg-[#0B0B0B] w-full">
            <div className="flex flex-row items-center justify-center w-full">
              <div className="text-[14px] sm:text-[18px] md:text-[21px] font-Ubuntu font-regular text-center w-full">
                [ Privacy Policy ] [ About & Fees ] [ Terms & Conditions ]
              </div>
            </div>
          </div>

          <div className="p-2 sm:p-3 flex justify-between items-center flex-row bg-[#0B0B0B] w-full">
            <div className="flex flex-col items-center justify-center w-full">
              <div className="text-[14px] sm:text-[18px] md:text-[21px] font-Ubuntu font-regular text-center w-full">
                By clicking these buttons you agree to the terms & conditions
                and certify that you are over 18
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 justify-center px-3 py-4">
            <SecondaryButton
              name="Understood"
              onClick={onClose}
              className="w-full sm:w-auto"
            />
            <PrimaryButton
              name="I'm Ready For Singularity"
              onClick={onClose}
              className="w-full sm:w-auto"
            />
          </div>

          <div className="p-2 sm:p-3 flex justify-between items-center flex-row bg-[#0B0B0B] w-full">
            <div className="flex flex-col items-center justify-center w-full">
              <div className="text-[12px] sm:text-[14px] md:text-[18px] font-Ubuntu font-regular text-center w-full">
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

export { HowWorksPopupWithFirstTimeCheck as default, HowWorksPopup };
