"use client";

import React, { useState, useEffect, useRef } from "react";
import { Input } from "../ui/input";
import PrimaryButton from "../PrimaryButton";
import SecondaryButton from "../SecondaryButton";
import { useRouter } from "next/navigation";

interface HowWorksPopupProps {
  isOpen: boolean;
  onClose: () => void;
  router: ReturnType<typeof useRouter>;
}
// Modify your export to include this functionality:
const HowWorksPopupWithFirstTimeCheck = () => {
  const [showPopup, setShowPopup] = useState(false);
  const router = useRouter();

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

  return <HowWorksPopup isOpen={showPopup} onClose={handleClose} router={router} />;
};
const HowWorksPopup: React.FC<HowWorksPopupProps> = ({ isOpen, onClose, router }) => {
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
                All $Paca model tokens are connected to live AI models on{" "}
                <a href="https://huggingface.co/" className="underline">
                  HuggingFace.com
                </a>{" "}
                <br /> They're{" "}
                <span className="text-[#FF4E00]">fair-launched</span> with{" "}
                <span className="text-[#FF4E00]">no presale</span> and{" "}
                <span className="text-[#FF4E00]">no team allocation</span>.
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 p-3 sm:p-4">
            <div className="grid-item bg-[#151515] border border-[#FFF] border-opacity-20 rounded-[8px] p-3 sm:p-6">
              <div className="flex flex-col items-center text-center gap-3 sm:gap-6">
                <p className="text-[16px] sm:text-[21px] font-bold font-Ubuntu">
                  🤗 Step 1: Model Selection
                </p>
                <p className="text-[14px] sm:text-[18px] md:text-[21px] font-Ubuntu">
                  Pick a leading AI model from Hugging Face
                  <br /> (for example, DeepSeek-R1).
                </p>
              </div>
            </div>

            <div className="grid-item bg-[#151515] border border-[#FFF] border-opacity-20 rounded-[8px] p-3 sm:p-6">
              <div className="flex flex-col items-center text-center gap-3 sm:gap-6">
                <p className="text-[16px] sm:text-[21px] font-bold font-Ubuntu">
                  🚀 Step 2: Training Phase
                </p>
                <p className="text-[14px] sm:text-[18px] md:text-[21px] font-Ubuntu">
                  Purchase the $Model token before Singularity
                  <br /> (e.g., at 15M PACA).
                </p>
              </div>
            </div>

            <div className="grid-item bg-[#151515] border border-[#FFF] border-opacity-20 rounded-[8px] p-3 sm:p-6">
              <div className="flex flex-col items-center text-center gap-3 sm:gap-6">
                <p className="text-[16px] sm:text-[21px] font-bold font-Ubuntu">
                  🦙 Step 3: Convergence
                </p>
                <p className="text-[14px] sm:text-[18px] md:text-[21px] font-Ubuntu">
                  You're free to buy or sell at any time before Singularity.
                </p>
              </div>
            </div>

            <div className="grid-item bg-[#151515] border border-[#FFF] border-opacity-20 rounded-[8px] p-3 sm:p-6">
              <div className="flex flex-col items-center text-center gap-3 sm:gap-6">
                <p className="text-[16px] sm:text-[21px] font-bold font-Ubuntu">
                  ♾️ Step 4: Singularity
                </p>
                <p className="text-[14px] sm:text-[18px] md:text-[21px] font-Ubuntu">
                  Once the model reaches [15M PACA], a Uniswap liquidity pool is
                  automatically created.
                </p>
              </div>
            </div>
          </div>

          <div className="p-2 sm:p-3 flex justify-between items-center flex-row bg-[#0B0B0B] w-full">
            <div className="flex flex-row items-center justify-center w-full">
              <div className="text-[14px] gap-4 flex flex-row items-center justify-center sm:text-[18px] md:text-[21px] font-Ubuntu font-regular text-center w-full">
                <a
                  href="/privacy"
                  target="_self"
                  className="cursor-pointer hover:underline"
                >
                  Privacy Policy
                </a>{" "}
                <a
                  href="/about-fees"
                  target="_self"
                  className="cursor-pointer hover:underline"
                >
                  About & Fees
                </a>{" "}
                <a
                  href="/terms"
                  target="_self"
                  className="cursor-pointer hover:underline"
                >
                  Terms & Conditions
                </a>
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
            <a href="/about" target="_self" className="w-full sm:w-auto">
              <SecondaryButton
                name="Read More"
                onClick={() => {
                  onClose();
                }}
                className="w-full sm:w-auto"
              />
            </a>
            <PrimaryButton
              name="I'm Ready For Singularity"
              onClick={onClose}
              className="w-full sm:w-auto"
            />
          </div>

          <div className="p-2 sm:p-3 flex justify-between items-center flex-row bg-[#0B0B0B] w-full">
            <div className="flex flex-col items-center justify-center w-full">
              <div className="text-[12px] sm:text-[14px] md:text-[18px] font-Ubuntu font-regular  w-full">
                <div className="text-[12px] sm:text-[14px] md:text-[18px] font-Ubuntu font-regular w-full">
                  <b className="text-[24px] sm:text-[28px] md:text-[30px] font-Ubuntu">
                    Model Development Fees
                  </b>
                  <br />
                  A 1% fee applies to all $Paca model token trades. An
                  additional 2π (6.3%) from $Model token trades is set aside:
                  <br />• 1π goes to $PACA stakers <br />• 1π is reserved for
                  the original Hugging Face model developer
                  <br />
                  This ensures each model remains a public good accessible to as
                  many AI agents as possible.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export { HowWorksPopupWithFirstTimeCheck as default, HowWorksPopup };
