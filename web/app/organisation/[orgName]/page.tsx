"use client";
import { useEffect, useRef, useState } from "react";
import PrimaryButton from "@/components/PrimaryButton";
import SecondaryButton from "@/components/SecondaryButton";
import Navbar from "@/components/ui/Navbar";
import Footer from "@/components/ui/Footer";
import { DataTableModelDetail } from "@/components/data-table-model-detail";
import HowWorksPopup from "@/components/Popup/HowWorksPopup";
import Spline from "@splinetool/react-spline";
import { createConfig, http, useReadContract } from "wagmi";
import Bonding from "@/abi/Bonding.json";
import { ENVS } from "@/configuration";
import { ModelData } from "@/app/types/ModelDataType";
import { Clipboard, ClipboardCheck } from "lucide-react";
import { createPublicClient, http as viemHttp } from "viem";
import { base } from "wagmi/chains";
import { Abi } from "viem";
import axios from "axios";
import { IModel } from "@/lib/interface";

export const config = createConfig({
  chains: [base] as const,
  transports: {
    [base.id]: http(ENVS.BASE_RPC_URL),
  },
});

type TokenDetail = {
  Price: number;
  MarketCap: number;
  hrChg24: number;
  TVL: number;
  Volume: number;
};

export default function Home({ params }: { params: { orgName: string } }) {
  // State
  const [tokenAddress, setTokenAddress] = useState<string | null>(null);
  const [ticker, setTicker] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [isBuyMode, setIsBuyMode] = useState(true);
  const [fromAmount, setFromAmount] = useState("");
  const [toAmount, setToAmount] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [holderCount, setHolderCount] = useState(0);
  const [tokenDetail, setTokenDetail] = useState<TokenDetail>();

  const [holders, setHolders] = useState<any[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [prevCursors, setPrevCursors] = useState<(string | null)[]>([]);
  const [page, setPage] = useState(1);
  const [holderLoading, setHolderLoading] = useState(false);
  const [activeSection, setActiveSection] = useState<
    "biography" | "holders" | "models"
  >("biography");
  const [modelData, setModelData] = useState<IModel>();
  const [tokenInfo, setTokenInfo] = useState<{ data: any } | null>(null);

  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-white"></div>
      </div>
    );
  }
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
        <div className="flex flex-col lg:flex-row justify-between gap-4 mt-40 lg:mt-32 w-full">
          {/* Left Column */}
          <div className="flex flex-col gap-4 border-[#fff] p-4 border-opacity-20 border rounded-[8px] w-full">
            <div className="overflow-x-auto">
              <DataTableModelDetail filterAuthor={params.orgName} />
            </div>
          </div>
        </div>

        {/* Popups and Footer */}
        <HowWorksPopup />
        <Footer />
      </div>
    </main>
  );
}
