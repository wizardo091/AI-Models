"use client";
import Bonding from "@/abi/Bonding.json";
import { publicClient } from "@/app/client-layout";
import { DataTablePortfolio } from "@/components/data-table-portfolio";
import { HowWorksPopup } from "@/components/Popup/HowWorksPopup";
import Footer from "@/components/ui/Footer";
import Navbar from "@/components/ui/Navbar";
import { ENVS } from "@/configuration";
import { IModel } from "@/lib/interface";
import Spline from "@splinetool/react-spline";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Abi } from "viem";
import { useAccount } from "wagmi";

type TokenDetail = {
  Price: number;
  MarketCap: number;
  hrChg24: number;
  TVL: number;
  Volume: number;
};

type Item = {
  website: string;
  contractAddress: string;
  Token: string;
};

export default function Home({
  params,
}: {
  params: { creator: string; model: string };
}) {
  // State

  const { address } = useAccount();

  const router = useRouter();

  const [isHowWorksOpen, setIsHowWorksOpen] = useState(false);

  // Main Layout
  return (
    <main className="flex min-h-screen flex-col items-center justify-center">
      {/* 3D Background */}
      <div
        className="absolute inset-0 z-0 hidden lg:block"
        style={{ pointerEvents: "none" }}
      >
        <Spline scene="https://prod.spline.design/lNb0tvYWsjwHIllK/scene.splinecode" />
      </div>

      {/* Main Content Container */}
      <div
        style={{ zoom: 0.8 }}
        className="text-[#fff] font-Ubuntu items-center justify-items-center min-h-screen p-4 md:p-6 lg:p-8 mx-auto w-full"
      >
        <Navbar />

        {/* Content Grid */}
        <div className="flex flex-col lg:flex-row justify-between gap-4 mt-30 lg:mt-16 w-full">
          {/* Left Column */}
          <div className="flex flex-col gap-4 rounded-[8px] w-full">
            {/* Header Section */}

            <div className="overflow-x-auto">
              <DataTablePortfolio address={address as string} />
            </div>
          </div>
        </div>

        {/* Popups and Footer */}
        <HowWorksPopup
          isOpen={isHowWorksOpen}
          onClose={() => setIsHowWorksOpen(false)}
          router={router}
        />
        <Footer />
      </div>
    </main>
  );
}
