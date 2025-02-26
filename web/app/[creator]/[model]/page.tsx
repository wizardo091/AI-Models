"use client";

import { useState, useEffect, useRef } from "react";
import PrimaryButton from "@/components/PrimaryButton";
import SecondaryButton from "@/components/SecondaryButton";
import Navbar from "@/components/ui/Navbar";
import Footer from "@/components/ui/Footer";
import { DataTable } from "@/components/data-table";
import HowWorksPopup from "@/components/Popup/HowWorksPopup";
import Spline from "@splinetool/react-spline";
import Link from "next/link";
import TradingViewChart from "@/components/TradingViewChart";

import { useReadContract, useAccount } from "wagmi";
import { writeContract, readContract } from "@wagmi/core";
import { base } from "wagmi/chains";
import { config } from "@/app/client-layout";
import FERC20 from "@/abi/FERC20.json";
import PacaAI from "@/abi/PacaAI.json";
import Bonding from "@/abi/Bonding.json";
import FRouter from "@/abi/FRouter.json";
import FFactory from "@/abi/FFactory.json";

import { ENVS } from "@/configuration";
import {
  Abi,
  type Address,
  formatEther,
  parseEther,
  parseUnits,
  zeroAddress,
} from "viem";

import { CustomButton } from "@/components/CustomButton";
import { ITokenInfo, IModel } from "@/lib/interface";
import { extractTokenData, fetchModelData } from "@/lib/helper";

type TokenDetail = {
  Price: number;
  MarketCap: number;
  hrChg24: number;
  TVL: number;
  Volume: number;
};

export default function CreatorModelPage({
  params,
}: {
  params: { creator: string; model: string };
}) {
  const { chain } = useAccount();
  const [error, setError] = useState<string | null>(null);

  const [isBuyMode, setIsBuyMode] = useState(true);
  const [fromAmount, setFromAmount] = useState("");
  const [toAmount, setToAmount] = useState("");

  const [activeSection, setActiveSection] = useState<
    "biography" | "holders" | "models"
  >("biography");

  const [modelData, setModelData] = useState<IModel | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isModelDataLoading, setIsModelDataLoading] = useState(false);
  const [holderCount, setHolderCount] = useState(0);
  const [tokenDetail, setTokenDetail] = useState<TokenDetail>();
  const hasFetchedRef = useRef(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Clean the model parameter
        const cleanModel = params.model.replace("model ", "");
        const modelId = `${params.creator}/${cleanModel}`;
        console.log("Fetching model data for:", modelId);

        const response = await fetch(
          `/api/huggingface?modelId=${encodeURIComponent(modelId)}`
        );

        if (!response.ok) {
          throw new Error(`Failed to fetch model data: ${response.status}`);
        }

        const data = await response.json();
        if (!data.model) {
          throw new Error("Model not found");
        }

        setModelData(data.model);

        // Set mock token details for demonstration
        setTokenDetail({
          Price: 0.5,
          MarketCap: 1000000,
          hrChg24: 5.2,
          TVL: 500000,
          Volume: 100000,
        });

        // Fetch holder count
        const holderResponse = await fetch(
          `/api/holdercount?tokenAddress=${modelId}`
        );
        const holderData = await holderResponse.json();
        setHolderCount(holderData.holderCount || 0);
      } catch (error) {
        console.error("Error fetching model data:", error);
        setError(
          error instanceof Error ? error.message : "Failed to fetch model data"
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [params.creator, params.model]);

  const handleSwapTokens = () => {
    setFromAmount("");
    setToAmount("");
  };

  const setEstimateAmount = async () => {
    // Mock implementation for now
    setToAmount((Number(fromAmount) * 0.95).toString()); // Assuming 5% slippage
  };

  const handleSwap = async () => {
    try {
      // Mock implementation for now
      console.log("Swap executed:", { fromAmount, toAmount, isBuyMode });
    } catch (error) {
      console.error("Swap error:", error);
      setError("Failed to execute swap. Please try again.");
    }
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error: {error}</div>;
  }

  if (!modelData) {
    return <div>No model data found</div>;
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center">
      {/* 3D Background */}
      <div className="absolute inset-0 z-0" style={{ pointerEvents: "none" }}>
        <Spline scene="https://prod.spline.design/lNb0tvYWsjwHIllK/scene.splinecode" />
      </div>

      {/* Main Content Container */}
      <div
        style={{ zoom: 0.9 }}
        className="text-[#fff] font-Ubuntu items-center justify-items-center min-h-screen p-4 md:p-8 mx-auto w-full"
      >
        <Navbar />

        {/* Content Grid */}
        <div className="flex flex-col lg:flex-row gap-4 mt-20 w-full">
          {/* Left Column */}
          <div className="flex flex-col gap-4 border-[#fff] p-4 border-opacity-20 border rounded-[8px] w-full lg:w-9/12 bg-[#ffffff]/[0.06] backdrop-blur-[12px]">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              {/* Logo */}
              <div className="flex justify-center md:justify-start w-full md:w-auto">
                <img
                  src={modelData.authorData.avatarUrl}
                  className="w-16 h-16 md:w-32 md:h-32 rounded-full"
                  alt={modelData.id}
                />
              </div>

              {/* Title and Links */}
              <div className="flex flex-col items-center md:items-start w-full md:w-auto">
                <div className="flex flex-row items-end gap-2 font-bold text-Ubuntu text-2xl md:text-3xl">
                  {modelData.id}
                  <span className="text-[#FFFFFF50] text-lg md:text-xl">
                    ${modelData.author}
                  </span>
                </div>
                <div className="flex flex-row items-center gap-2 font-Ubuntu text-sm md:text-base">
                  {modelData.author}
                  <div className="flex flex-row gap-2">
                    <img
                      src="/web.svg"
                      alt="Web"
                      className="w-4 h-4 md:w-5 md:h-5"
                    />
                    <img
                      src="/x-icon-white.svg"
                      alt="Twitter"
                      className="w-4 h-4 md:w-5 md:h-5"
                    />
                    <img
                      src="/huggingface.svg"
                      alt="Hugging Face"
                      className="w-4 h-4 md:w-5 md:h-5"
                    />
                  </div>
                </div>
              </div>

              {/* Market Cap and Created Date */}
              <div className="flex flex-col items-center md:items-end w-full md:w-auto">
                <div className="flex flex-row items-end gap-2 font-bold text-Ubuntu text-2xl md:text-3xl">
                  <span className="text-[#FFFFFF50] font-regular text-lg md:text-xl">
                    Market Cap
                  </span>
                </div>
                <div className="flex flex-row font-bold gap-2 font-Ubuntu text-sm md:text-base">
                  {tokenDetail?.MarketCap.toLocaleString("en-US", {
                    style: "currency",
                    currency: "USD",
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0,
                  })}
                </div>
              </div>

              <div className="flex flex-col items-center md:items-end w-full md:w-auto">
                <div className="flex flex-row items-end gap-2 font-bold text-Ubuntu text-2xl md:text-3xl">
                  <span className="text-[#FFFFFF50] font-regular text-lg md:text-xl">
                    Created
                  </span>
                </div>
                <div className="flex flex-row font-bold gap-2 font-Ubuntu text-sm md:text-base">
                  {new Date(modelData.lastModified).toLocaleDateString()}
                </div>
              </div>
            </div>

            {/* Chart Section */}
            <div className="flex flex-row w-full mt-4">
              <TradingViewChart
                tokenAddress={params.model}
                tokenSymbol={modelData.id}
              />
            </div>

            {/* Metrics Section */}
            <span className="text-[#FFFFFF50] text-lg md:text-xl mt-4">
              Hugging Face Metrics
            </span>

            <div className="flex flex-col bg-[#151515] md:flex-row justify-between items-center p-2 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] w-full mt-2">
              <MetricItem label="Downloads" value={modelData.downloads} />
              <MetricItem
                label="Last Modified"
                value={new Date(modelData.lastModified).toLocaleDateString()}
              />
              <MetricItem label="Likes" value={modelData.likes} />
              <MetricItem label="Author" value={modelData.author} />
              <MetricItem label="Id" value={modelData.id} />
              <MetricItem
                label="Pipeline Tag"
                value={modelData.pipeline_tag || "N/A"}
              />
              <MetricItem
                label="Private"
                value={modelData.private ? "Yes" : "No"}
              />
            </div>

            {/* Tabs Section */}
            <div className="flex flex-col mt-5 w-full">
              <div className="flex flex-row gap-2 md:gap-4 overflow-x-auto">
                {["biography", "holders", "models"].map((section) =>
                  section === activeSection ? (
                    <PrimaryButton
                      key={section}
                      name={
                        section === "holders"
                          ? `Holders (${holderCount})`
                          : section
                      }
                    />
                  ) : (
                    <SecondaryButton
                      key={section}
                      onClick={() =>
                        setActiveSection(
                          section as "biography" | "holders" | "models"
                        )
                      }
                      name={
                        section === "holders"
                          ? `Holders (${holderCount})`
                          : section
                      }
                    />
                  )
                )}
              </div>

              {/* Tab Content */}
              <div className="mt-6 border-opacity-20 bg-[#151515] border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] p-4">
                {activeSection === "biography" && (
                  <div>
                    <span className="text-[#FFFFFF50] font-regular text-lg md:text-xl">
                      {modelData.id} Biography
                    </span>
                    <p className="text-[#FFFFFF] font-regular text-sm md:text-base mt-2">
                      {modelData.description}
                    </p>
                  </div>
                )}
                {activeSection === "holders" && (
                  <div className="text-white">
                    <div className="flex flex-col gap-2">
                      {[...Array(10)].map((_, index) => (
                        <div key={index} className="flex justify-between">
                          <span>
                            {index + 1}. 0x
                            {Math.random().toString(16).slice(2, 10)}...
                            {Math.random().toString(16).slice(2, 10)}
                          </span>
                          <span className="text-[#FFFFFF50]">
                            {Math.floor(
                              Math.random() * 1000000
                            ).toLocaleString()}{" "}
                            ({(Math.random() * 5).toFixed(2)}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {activeSection === "models" && <DataTable />}
              </div>
            </div>
          </div>

          {/* Right Column - Swap Section */}
          <div className="flex flex-col gap-4 w-full lg:w-3/12">
            {/* Swap Box */}
            <div className="flex flex-col w-full bg-[#ffffff]/[0.06] backdrop-blur-[12px] items-start p-4 gap-3 justify-between border-[#fff] border-opacity-20 rounded-[8px] border">
              <span className="text-[#FFFFFF] font-bold text-2xl md:text-3xl">
                Swap
              </span>
              <div className="flex flex-col w-full items-center justify-between border-t border-[#FFFFFF50] border-opacity-20 rounded-[8px] gap-4 p-4">
                {/* Swap Interface */}
                <SwapInterface
                  isBuyMode={isBuyMode}
                  setIsBuyMode={setIsBuyMode}
                  fromAmount={fromAmount}
                  setFromAmount={setFromAmount}
                  toAmount={toAmount}
                  modelData={modelData}
                  onSwap={handleSwap}
                  onEstimate={setEstimateAmount}
                />
              </div>
            </div>

            {/* Token Data Box */}
            <TokenDataBox tokenDetail={tokenDetail} holderCount={holderCount} />

            {/* Developer Box */}
            <DeveloperBox modelData={modelData} />
          </div>
        </div>

        {/* Popups and Footer */}
        <HowWorksPopup />
        <Footer />
      </div>
    </main>
  );
}

// Helper Components
const MetricItem = ({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) => (
  <div className="flex flex-col items-center md:items-start w-full md:w-auto my-2 md:my-0">
    <div className="flex flex-row w-full items-end justify-center md:justify-start gap-2 font-bold text-Ubuntu text-lg md:text-xl">
      <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
        {label}
      </span>
    </div>
    <div className="flex flex-row w-full font-bold justify-center md:justify-start gap-2 font-Ubuntu text-sm md:text-base">
      {value}
    </div>
  </div>
);

const SwapInterface = ({
  isBuyMode,
  setIsBuyMode,
  fromAmount,
  setFromAmount,
  toAmount,
  modelData,
  onSwap,
  onEstimate,
}: any) => (
  <div className="flex flex-col w-full items-center gap-4 justify-between relative">
    {/* From Token */}
    <div className="flex flex-col w-full gap-4 border border-[#FFFFFF50] bg-[#151515] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-4">
      <div className="flex flex-row w-full items-center gap-2">
        <span className="text-[#FFFFFF50]">From</span>
        <img src="/base-logo.svg" alt="Base" />
        <span className="text-[#FFFFFF] font-bold">Base</span>
      </div>
      <div className="flex flex-row w-full items-center justify-between gap-2">
        <div className="flex flex-row items-center gap-2">
          <img
            src={isBuyMode ? "/alpaca.png" : modelData.authorData.avatarUrl}
            className="w-6 h-6 md:w-8 md:h-8 rounded-full"
            alt="Token"
          />
          <span className="text-[#FFFFFF] font-bold">
            {isBuyMode ? "PACA" : modelData.id}
          </span>
        </div>
        <input
          type="number"
          placeholder="0.0"
          className="bg-transparent text-[#FFFFFF] font-bold text-right w-[120px] focus:outline-none"
          value={fromAmount}
          onChange={(e) => {
            setFromAmount(e.target.value);
            onEstimate();
          }}
        />
      </div>
    </div>

    {/* Swap Icon */}
    <div
      className="absolute top-[50%] transform -translate-y-1/2 z-10 cursor-pointer"
      onClick={() => setIsBuyMode(!isBuyMode)}
    >
      <img src="/swap.svg" alt="Swap" />
    </div>

    {/* To Token */}
    <div className="flex flex-col w-full gap-4 border border-[#FFFFFF50] bg-[#151515] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-4">
      <div className="flex flex-row w-full items-center gap-2">
        <span className="text-[#FFFFFF50]">To</span>
        <img src="/base-logo.svg" alt="Base" />
        <span className="text-[#FFFFFF] font-bold">Base</span>
      </div>
      <div className="flex flex-row w-full items-center justify-between gap-2">
        <div className="flex flex-row items-center gap-2">
          <img
            src={!isBuyMode ? "/alpaca.png" : modelData.authorData.avatarUrl}
            className="w-6 h-6 md:w-8 md:h-8 rounded-full"
            alt="Token"
          />
          <span className="text-[#FFFFFF] font-bold">
            {!isBuyMode ? "PACA" : modelData.id}
          </span>
        </div>
        <input
          type="number"
          placeholder="0.0"
          className="bg-transparent text-[#FFFFFF] font-bold text-right w-[120px] focus:outline-none"
          value={toAmount}
          disabled
        />
      </div>
    </div>

    {/* Swap Button */}
    <div className="grid w-full">
      <PrimaryButton name={isBuyMode ? "Buy" : "Sell"} onClick={onSwap} />
    </div>
  </div>
);

const TokenDataBox = ({ tokenDetail, holderCount }: any) => (
  <div className="flex flex-col w-full items-start p-4 gap-3 justify-between border-[#fff] border-opacity-20 rounded-[8px] border">
    <span className="text-[#FFFFFF] font-bold text-lg md:text-xl">
      Token Data
    </span>
    <div className="flex flex-row justify-between bg-[#151515] items-center p-2 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] w-full">
      <TokenMetric label="Price" value={`$${tokenDetail?.Price.toFixed(5)}`} />
      <TokenMetric label="MC" value={`$${tokenDetail?.MarketCap.toFixed(2)}`} />
      <TokenMetric
        label="24h Chg"
        value={`${tokenDetail?.hrChg24.toFixed(2)}%`}
        isPositive={tokenDetail?.hrChg24 >= 0}
      />
      <TokenMetric label="TVL" value={`$${tokenDetail?.TVL.toFixed(2)}`} />
      <TokenMetric
        label="Volume"
        value={`$${tokenDetail?.Volume.toFixed(2)}`}
      />
      <TokenMetric label="Holders" value={holderCount} />
    </div>
  </div>
);

const TokenMetric = ({ label, value, isPositive }: any) => (
  <div className="flex flex-col items-center">
    <div className="flex flex-row w-full items-end justify-center gap-2 font-bold text-Ubuntu text-lg md:text-xl">
      <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
        {label}
      </span>
    </div>
    <div
      className={`flex flex-row w-full font-bold justify-center gap-2 font-Ubuntu text-sm md:text-base ${
        label === "24h Chg"
          ? isPositive
            ? "text-[#6FCFB2]"
            : "text-[#FF6B6B]"
          : ""
      }`}
    >
      {value}
    </div>
  </div>
);

const DeveloperBox = ({ modelData }: any) => (
  <div className="flex flex-col w-full p-4 gap-3 justify-between items-center border-[#fff] border-opacity-20 rounded-[8px] border">
    <span className="text-[#FFFFFF] font-bold text-lg md:text-xl">
      Developer
    </span>
    <div className="flex flex-col border bg-[#151515] border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] w-full p-4">
      <Link
        href={`/user/${modelData.author}`}
        className="flex flex-row items-center justify-start gap-2"
      >
        <img
          src={modelData.authorData.avatarUrl}
          className="w-8 h-8 md:w-10 md:h-10 rounded-full"
          alt={modelData.author}
        />
        <div className="flex flex-col items-start justify-center">
          <div className="flex flex-row w-full items-end gap-2 font-bold text-Ubuntu text-lg md:text-xl">
            {modelData.author}
          </div>
          <span className="text-[#FFFFFF50] text-xs md:text-sm">
            {modelData.authorData.fullname}
          </span>
        </div>
      </Link>

      <div className="flex flex-row w-full items-center justify-start gap-2 mt-4">
        <span className="text-[#FFFFFF50] text-xs md:text-sm border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2">
          BSCScan
        </span>
        <span className="text-[#FFFFFF50] text-xs md:text-sm border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2">
          View Profile
        </span>
        <div className="flex flex-row gap-2">
          <img src="/web.svg" alt="Web" className="w-4 h-4 md:w-5 md:h-5" />
          <img
            src="/x-icon-white.svg"
            alt="Twitter"
            className="w-4 h-4 md:w-5 md:h-5"
          />
          <img
            src="/huggingface.svg"
            alt="Hugging Face"
            className="w-4 h-4 md:w-5 md:h-5"
          />
        </div>
      </div>
    </div>
  </div>
);
