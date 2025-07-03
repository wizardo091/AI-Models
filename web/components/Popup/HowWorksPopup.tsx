"use client";

import { useRouter } from "next/navigation";
import React from "react";
import { GradientButton } from "../ui/button";
import Popup from "./Popup";
import Link from "next/link";

interface HowWorksPopupProps {
  isOpen: boolean;
  onClose: () => void;
  router: ReturnType<typeof useRouter>;
}

const Card = ({
  title,
  description,
}: {
  title: string;
  description: string;
}) => {
  return (
    <div
      className={`flex flex-col items-center bg-[#151515] border border-white border-opacity-20 rounded-md
    text-center text-lg md:text-xl gap-2 p-4 w-full`}
    >
      <p className="font-bold">{title}</p>
      <p>{description}</p>
    </div>
  );
};

const HowWorksPopup: React.FC<HowWorksPopupProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;
  return (
    <Popup isOpen={isOpen} onClose={onClose} title={<p>How It Works</p>}>
      <div className="flex flex-col gap-6 p-6">
        <div className="flex justify-center items-center w-full">
          <div className="text-xl text-center">
            All $Paca model tokens are connected to live AI models on{" "}
            <a
              href="https://huggingface.co/"
              target="_blank"
              className="underline"
            >
              HuggingFace.com
            </a>
            <br className="hidden md:block" /> They're{" "}
            <span className="text-[#FF4E00]">fair-launched</span> with{" "}
            <span className="text-[#FF4E00]">no presale</span> and{" "}
            <span className="text-[#FF4E00]">no team allocation</span>.
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:px-4">
          <Card
            title="🤗 [ 1 ] Model Selection"
            description="Pick a top AI model from Hugging Face (eg: DeepSeek-R1)"
          />
          <Card
            title="🚀 [ 2 ] Training Phase"
            description="Purchase the $Model token before Singularity (15M PACA)"
          />
          <Card
            title="🦙 [ 3 ] Convergence"
            description="You're free to buy or sell at any time before Singularity"
          />
          <Card
            title="♾️ [ 4 ] Singularity"
            description="Once the model market cap reaches [15M PACA], a Uniswap liquidity pool is automatically created"
          />
        </div>

        <div>
          <div className="flex flex-row justify-center items-center gap-1 md:gap-4 text-lg">
            <Link href="/privacy" className="cursor-pointer hover:underline">
              [ Privacy Policy ]
            </Link>
            <Link href="/about-fees" className="cursor-pointer hover:underline">
              [ About & Fees ]
            </Link>
            <Link href="/terms" className="cursor-pointer hover:underline">
              [ Terms & Conditions ]
            </Link>
          </div>

          <p className="md:text-xl font-bold text-center pt-2 pb-4">
            By clicking these buttons you agree to the terms & conditions and
            certify that you are over 18.
          </p>

          <div className="flex flex-row items-center gap-3 justify-center">
            <GradientButton
              name="Read More"
              onClick={() => {
                onClose();
              }}
              width="min-w-fit"
            />
            <GradientButton
              isActive={true}
              name="I'm Ready For Singularity"
              onClick={onClose}
              width="w-full sm:w-fit"
            />
          </div>
        </div>

        <p className="md:text-lg text-center py-2 px-4">
          <b>Model Development Fees:</b> A 1% fee applies to all $Paca model
          token trades. An additional 2<span className="font-serif">π</span>{" "}
          (6.3%) from $Model token trades is set aside. 1
          <span className="font-serif">π</span> goes to $PACA stakers and 1
          <span className="font-serif">π</span> is reserved for the original
          Hugging Face model developer. This ensures each model remains a public
          good accessible to as many AI agents as possible.
        </p>
      </div>
    </Popup>
  );
};

export default HowWorksPopup;
