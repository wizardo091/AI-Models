"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import PrimaryButton from "@/components/PrimaryButton";
import SecondaryButton from "@/components/SecondaryButton";
import Navbar from "@/components/ui/Navbar";
import Footer from "@/components/ui/Footer";
import { DataTable } from "@/components/data-table";
import HowWorksPopup from "@/components/Popup/HowWorksPopup";
import Spline from "@splinetool/react-spline";
import Link from "next/link";

import { writeContract, readContract } from "@wagmi/core";
import { config, publicClient } from "@/app/client-layout";
import FERC20 from "@/abi/FERC20.json";
import PacaAI from "@/abi/PacaAI.json";
import Bonding from "@/abi/Bonding.json";
import FRouter from "@/abi/FRouter.json";
import FFactory from "@/abi/FFactory.json";

import { ENVS } from "@/configuration";
import { Abi, type Address, formatEther, parseEther, zeroAddress } from "viem";

import { IModel } from "@/lib/interface";
import axios from "axios";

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
  const [error, setError] = useState<string | null>(null);
  const [tokenAddress, setTokenAddress] = useState<string | null>(null);
  const [ticker, setTicker] = useState<string | null>(null);
  const [tokenName, setTokenName] = useState<string | null>(null);

  const [isBuyMode, setIsBuyMode] = useState(true);
  const [fromAmount, setFromAmount] = useState("");
  const [toAmount, setToAmount] = useState("");

  const [activeSection, setActiveSection] = useState<
    "biography" | "holders" | "models"
  >("biography");

  const [modelData, setModelData] = useState<IModel | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [holderCount, setHolderCount] = useState(0);
  const [tokenDetail, setTokenDetail] = useState<TokenDetail>();

  const [holders, setHolders] = useState<any[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [prevCursors, setPrevCursors] = useState<(string | null)[]>([]);
  const [page, setPage] = useState(1);
  const [holderLoading, setHolderLoading] = useState(false);

  const TradingViewChart = dynamic(
    () => import("@/components/TradingViewChart").then((mod) => mod.default),
    { ssr: false }
  );

  // Get token address from model name
  useEffect(() => {
    const getTokenAddress = async () => {
      try {
        // For other models, continue with the existing logic
        // console.log("Finding token for model:", params.creator, params.model);
        const modelUrl = `https://huggingface.co/${params.creator}/${params.model}`;
        // console.log("Looking for website:", modelUrl);

        let id = 0;
        while (true) {
          try {
            // Get token address for this index
            const tokenAddress = (await readContract(config, {
              address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
              abi: Bonding.abi as Abi,
              functionName: "tokenInfos",
              args: [BigInt(id)],
            })) as `0x${string}`;

            // Get token info for this address
            const tokenInfo = (await readContract(config, {
              address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
              abi: Bonding.abi as Abi,
              functionName: "tokenInfo",
              args: [tokenAddress],
            })) as any[];

            // Check if this token's website matches our model URL
            const website = tokenInfo[10]; // website field from Token struct
            // console.log(`Token ${tokenAddress} website:`, website);

            if (website.toLowerCase() === modelUrl.toLowerCase()) {
              // console.log("Found matching token:", tokenAddress);
              setTokenAddress(tokenAddress);
              setTicker(tokenInfo[4].ticker);
              setTokenName(tokenInfo[4]._name);
              break;
            }

            id++;
          } catch (err) {
            // If we get an error, we've likely reached the end of the token list
            console.log("Reached end of token list or encountered error:", err);
            break;
          }
        }
      } catch (err) {
        console.error("Error getting token address:", err);
      }
    };

    getTokenAddress();
  }, [params.creator, params.model]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Construct the model ID
        const modelId = `${params.creator}/${params.model}`;
        // console.log("Fetching model data for:", modelId);

        // Fetch model data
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

        // Only fetch token data if we have the token address
        if (tokenAddress) {
          try {
            fetchHolders();

            // console.log("Fetching token data for address:", tokenAddress);
            const tokenResponse = await fetch(
              `/api/basescan?tokenAddress=${encodeURIComponent(tokenAddress)}`
            );
            if (tokenResponse.ok) {
              const tokenData = await tokenResponse.json();
              // console.log("Received token data:", tokenData);
              if (tokenData.success && tokenData.data) {
                setTokenDetail({
                  Price: tokenData.data.price,
                  MarketCap: tokenData.data.marketCap,
                  hrChg24: tokenData.data.priceChange24h,
                  TVL: tokenData.data.tvl,
                  Volume: tokenData.data.volume24h,
                });
                setHolderCount(tokenData.data.holderCount);
              }
            }
          } catch (tokenError) {
            console.error("Error fetching token data:", tokenError);
          }
        } else {
          console.log("No token address available yet");
        }
      } catch (error) {
        console.error("Error fetching data:", error);
        setError(
          error instanceof Error ? error.message : "Failed to fetch data"
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [params.creator, params.model, tokenAddress]);

  const setEstimateAmount = async () => {
    if (isBuyMode) {
      const fee = (await readContract(config, {
        address: ENVS.FACTORY_CONTRACT_ADDRESS as `0x${string}`,
        abi: FFactory.abi as Abi,
        functionName: "buyTax",
        args: [],
      })) as bigint;

      const txFee = (fee * parseEther(fromAmount)) / BigInt(100);
      const amountIn = parseEther(fromAmount) - txFee;
      const amountOut = (await readContract(config, {
        address: ENVS.ROUTER_CONTRACT_ADDRESS as `0x${string}`,
        abi: FRouter.abi as Abi,
        functionName: "getAmountsOut",
        args: [tokenAddress, ENVS.PACAAI_CONTRACT_ADDRESS, amountIn],
      })) as bigint;

      setToAmount(formatEther(amountOut));
    } else {
      const amountOut = (await readContract(config, {
        address: ENVS.ROUTER_CONTRACT_ADDRESS as `0x${string}`,
        abi: FRouter.abi as Abi,
        functionName: "getAmountsOut",
        args: [tokenAddress, zeroAddress, parseEther(fromAmount)],
      })) as bigint;

      setToAmount(formatEther(amountOut));
    }
  };

  const handleSwap = async () => {
    if (!tokenAddress) return;
    try {
      if (isBuyMode) {
        // Handle buy
        const approveTx = await writeContract(config, {
          address: ENVS.PACAAI_CONTRACT_ADDRESS as `0x${string}`,
          abi: PacaAI.abi as Abi,
          functionName: "approve",
          args: [ENVS.ROUTER_CONTRACT_ADDRESS, parseEther(fromAmount)],
        });

        await publicClient.waitForTransactionReceipt({ hash: approveTx });

        await writeContract(config, {
          address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
          abi: Bonding.abi as Abi,
          functionName: "buy",
          args: [parseEther(fromAmount), tokenAddress as Address],
        });
      } else {
        // Handle sell
        const approveTx = await writeContract(config, {
          address: tokenAddress as `0x${string}`,
          abi: FERC20.abi as Abi,
          functionName: "approve",
          args: [ENVS.ROUTER_CONTRACT_ADDRESS, parseEther(fromAmount)],
        });

        await publicClient.waitForTransactionReceipt({ hash: approveTx });

        await writeContract(config, {
          address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
          abi: Bonding.abi as Abi,
          functionName: "sell",
          args: [parseEther(fromAmount), tokenAddress as Address],
        });
      }
    } catch (error) {
      console.error("Swap error:", error);
      setError("Failed to execute swap. Please try again.");
    }
  };

  // Fetch Token Holders
  const fetchHolders = async (newCursor: string | null = null) => {
    setHolderLoading(true);
    try {
      const response = await axios.get(
        `${ENVS.API_URL}/tokens/holders/0x3639e6f4c224ebd1bf6373c3d97917d33e0492bb`,
        {
          params: {
            limit: 20,
            cursor: newCursor || undefined,
          },
        }
      );

      setHolders(response.data.holders);
      setCursor(response.data.nextCursor || null);
      setPage(response.data.page);
      setPrevCursors((prev) => [...prev, newCursor]);
    } catch (error) {
      setError("Failed to fetch token holders. Please try again.");
    } finally {
      setHolderLoading(false);
    }
  };

  // Navigation Functions
  const goToNextPage = () => {
    if (cursor) {
      fetchHolders(cursor);
    }
  };

  const goToPreviousPage = () => {
    const newPrevCursors = [...prevCursors];
    newPrevCursors.pop();
    const lastCursor = newPrevCursors[newPrevCursors.length - 1] || null;

    fetchHolders(lastCursor);
    setPrevCursors(newPrevCursors);
  };

  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-white"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen w-full flex items-center justify-center text-white">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Error</h2>
          <p>{error}</p>
        </div>
      </div>
    );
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
        <div className="flex flex-col lg:flex-row gap-4 mt-40 w-full">
          {/* Left Column */}
          <div className="flex flex-col gap-4 border-[#fff] p-4 border-opacity-20 border rounded-[8px] w-full lg:w-9/12 bg-[#ffffff]/[0.06] backdrop-blur-[12px]">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              {/* Logo */}
              <div className="flex justify-center md:justify-start w-full md:w-auto">
                <img
                  src={
                    modelData?.authorData?.avatarUrl || "/default-avatar.png"
                  }
                  className="w-[128px] h-[128px] md:w-32 md:h-32 rounded-full"
                  alt={modelData?.id || "Model"}
                />
              </div>

              {/* Title and Links */}
              <div className="flex flex-col items-center md:items-start w-full md:w-auto">
                <div className="flex flex-col md:flex-row lg:flex-row  items-center text-center gap-2 font-bold text-Ubuntu text-2xl md:text-3xl">
                  {modelData?.id || "Unknown Model"}{" "}
                  {ticker && (
                    <span className="text-[#FFFFFF80]">
                      {ticker.startsWith("$") ? ticker : `$${ticker}`}
                    </span>
                  )}
                </div>
                <div className="flex flex-row items-center gap-2 font-Ubuntu text-sm md:text-base text-[#FFFFFF80]">
                  <div className="flex items-center gap-2 text-[14px] font-regular font-Ubuntu text-[#fff]   rounded-[8px] backdrop-blur-[42%] bg-cover p-[2px] border-[#fff] border-opacity-20 border-[1px] bg-[#151515] px-2 mt-1   w-fit ">
                    <span className="truncate max-w-[120px]">
                      {(tokenAddress as string)?.slice(0, 6)}
                      ...
                      {(tokenAddress as string)?.slice(-4)}
                    </span>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        navigator.clipboard.writeText(tokenAddress as string);
                      }}
                      className="p-1 rounded-md hover:bg-white/10"
                      title="Copy address"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect
                          x="9"
                          y="9"
                          width="13"
                          height="13"
                          rx="2"
                          ry="2"
                        ></rect>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                      </svg>
                    </button>
                  </div>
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
              {/* Desktop */}
              <div className=" flex-col hidden md:flex lg:flex  lg:flex-row items-center md:items-end w-full md:w-auto">
                <div className="flex flex-col items-center md:items-end w-full md:w-auto">
                  <div className="flex flex-row items-end gap-2 font-bold text-Ubuntu text-2xl md:text-3xl">
                    <span className="text-[#FFFFFF50] font-regular text-lg md:text-xl">
                      Market Cap
                    </span>
                  </div>
                  <div className="flex flex-row font-bold gap-2 font-Ubuntu text-sm md:text-base">
                    {tokenDetail?.Price
                      ? `$${Number(tokenDetail.Price).toLocaleString("en-US", {
                          minimumFractionDigits: 5,
                          maximumFractionDigits: 5,
                        })}`
                      : "$0.00000"}
                  </div>
                </div>

                <div className="flex flex-col items-center md:items-end w-full md:w-auto">
                  <div className="flex flex-row items-end gap-2 font-bold text-Ubuntu text-2xl md:text-3xl">
                    <span className="text-[#FFFFFF50] font-regular text-lg md:text-xl">
                      Created
                    </span>
                  </div>
                  <div className="flex flex-row font-bold gap-2 font-Ubuntu text-sm md:text-base">
                    {modelData?.lastModified
                      ? new Date(modelData.lastModified).toLocaleDateString(
                          "en-US",
                          {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          }
                        )
                      : "Unknown"}
                  </div>
                </div>
              </div>
              {/* Mobile */}
              <div className="flex flex-row md:hidden lg:hidden md:flex-row lg:flex-row items-center md:items-end w-full md:w-auto">
                <div className="flex flex-col items-center md:items-end w-full md:w-auto">
                  <div className="flex flex-row items-end gap-2 font-bold text-Ubuntu text-2xl md:text-3xl">
                    <span className="text-[#FFFFFF50] font-regular text-lg md:text-xl">
                      Market Cap
                    </span>
                  </div>
                  <div className="flex flex-row font-bold gap-2 font-Ubuntu text-sm md:text-base">
                    {tokenDetail?.Price
                      ? `$${Number(tokenDetail.Price).toLocaleString("en-US", {
                          minimumFractionDigits: 5,
                          maximumFractionDigits: 5,
                        })}`
                      : "$0.00000"}
                  </div>
                </div>

                <div className="flex flex-col items-center md:items-end w-full md:w-auto">
                  <div className="flex flex-row items-end gap-2 font-bold text-Ubuntu text-2xl md:text-3xl">
                    <span className="text-[#FFFFFF50] font-regular text-lg md:text-xl">
                      Created
                    </span>
                  </div>
                  <div className="flex flex-row font-bold gap-2 font-Ubuntu text-sm md:text-base">
                    {modelData?.lastModified
                      ? new Date(modelData.lastModified).toLocaleDateString(
                          "en-US",
                          {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          }
                        )
                      : "Unknown"}
                  </div>
                </div>
              </div>
            </div>

            {/* Chart Section */}
            <div className="flex flex-row w-full mt-4">
              {tokenAddress && ticker && tokenName && (
                <TradingViewChart
                  tokenAddress={tokenAddress}
                  tokenSymbol={ticker}
                  tokenName={tokenName}
                />
              )}
            </div>

            {/* Metrics Section */}
            <span className="text-[#FFFFFF50] text-lg md:text-xl mt-4">
              Hugging Face Metrics
            </span>

            <div className="flex flex-col bg-[#151515] md:flex-row justify-between items-center p-2 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] w-full mt-2">
              <div className="grid grid-cols-2 gap-4 w-full md:hidden">
                <div className="flex flex-col gap-2">
                  <MetricItem
                    label="Downloads"
                    value={modelData?.downloads?.toLocaleString() || "0"}
                  />
                  <MetricItem
                    label="Last Modified"
                    value={
                      modelData?.lastModified
                        ? new Date(modelData.lastModified).toLocaleDateString(
                            "en-US",
                            {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            }
                          )
                        : "Unknown"
                    }
                  />
                  <MetricItem
                    label="Likes"
                    value={modelData?.likes?.toLocaleString() || "0"}
                  />
                  <MetricItem
                    label="Author"
                    value={modelData?.author || "Unknown"}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <MetricItem label="Id" value={modelData?.id || "Unknown"} />
                  <MetricItem
                    label="Pipeline Tag"
                    value={modelData?.pipeline_tag || "N/A"}
                  />
                  <MetricItem
                    label="Private"
                    value={modelData?.private ? "Yes" : "No"}
                  />
                </div>
              </div>
              <div className="hidden md:flex md:flex-row md:justify-between md:w-full">
                <MetricItem
                  label="Downloads"
                  value={modelData?.downloads?.toLocaleString() || "0"}
                />
                <MetricItem
                  label="Last Modified"
                  value={
                    modelData?.lastModified
                      ? new Date(modelData.lastModified).toLocaleDateString(
                          "en-US",
                          {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          }
                        )
                      : "Unknown"
                  }
                />
                <MetricItem
                  label="Likes"
                  value={modelData?.likes?.toLocaleString() || "0"}
                />
                <MetricItem
                  label="Author"
                  value={modelData?.author || "Unknown"}
                />
                <MetricItem label="Id" value={modelData?.id || "Unknown"} />
                <MetricItem
                  label="Pipeline Tag"
                  value={modelData?.pipeline_tag || "N/A"}
                />
                <MetricItem
                  label="Private"
                  value={modelData?.private ? "Yes" : "No"}
                />
              </div>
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
                      {holderLoading ? (
                        <div className="h-screen w-full flex items-center justify-center">
                          <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-white"></div>
                        </div>
                      ) : (
                        holders.map((holder, index) => (
                          <div key={index} className="flex justify-between">
                            <span>{holder.owner_address}</span>
                            <span className="text-[#FFFFFF50]">
                              {holder.balance_formatted} (
                              {holder.percentage_relative_to_total_supply}%)
                            </span>
                          </div>
                        ))
                      )}

                      <div className="flex justify-between items-center mt-4">
                        <button
                          onClick={goToPreviousPage}
                          disabled={page === 1 || holderLoading}
                          className="px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50"
                        >
                          Previous
                        </button>
                        <span>Page {page}</span>
                        <button
                          onClick={goToNextPage}
                          disabled={!cursor || holderLoading}
                          className="px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50"
                        >
                          Next
                        </button>
                      </div>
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
    <div className="flex flex-col w-full gap-4 h-[120px] border border-[#FFFFFF50] bg-[#151515] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-4">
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
          }}
          onBlur={(e) => onEstimate()}
        />
      </div>
    </div>

    {/* Swap Icon */}
    <div
      className="absolute top-[40%] transform -translate-y-1/2 z-10 cursor-pointer"
      onClick={() => setIsBuyMode(!isBuyMode)}
    >
      <img src="/swap.svg" alt="Swap" />
    </div>

    {/* To Token */}
    <div className="flex flex-col w-full h-[120px] gap-4 border border-[#FFFFFF50] bg-[#151515] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-4">
      <div className="flex flex-row w-full items-center gap-2">
        <span className="text-[#FFFFFF50]">To</span>
        <img src="/base-logo.svg" alt="Base" />
        <span className="text-[#FFFFFF] font-bold">Base</span>
      </div>
      <div className="flex flex-row w-full items-center justify-between gap-2">
        <div className="flex flex-row items-center gap-2">
          <img
            src={
              !isBuyMode
                ? "/alpaca.png"
                : modelData?.authorData?.avatarUrl || "/default-avatar.png"
            }
            className="w-6 h-6 md:w-8 md:h-8 rounded-full"
            alt="Token"
          />
          <span className="text-[#FFFFFF] font-bold">
            {!isBuyMode ? "PACA" : modelData?.id || "Unknown"}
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
    <div className="flex flex-col gap-5 justify-between bg-[#151515] items-center p-2 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] w-full">
      <div className="flex flex-row justify-between  w-full">
        <TokenMetric
          label="Price"
          value={
            tokenDetail?.Price
              ? `$${Number(tokenDetail.Price).toLocaleString("en-US", {
                  minimumFractionDigits: 5,
                  maximumFractionDigits: 5,
                })}`
              : "$0.00000"
          }
        />
        <TokenMetric
          label="MC"
          value={
            tokenDetail?.MarketCap
              ? `$${tokenDetail.MarketCap.toLocaleString("en-US", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}`
              : "$0"
          }
        />
        <TokenMetric
          label="24h Chg"
          value={`${tokenDetail?.hrChg24?.toFixed(2) || "0.00"}%`}
          isPositive={tokenDetail?.hrChg24 >= 0}
        />
      </div>
      <div className="flex flex-row justify-between  w-full">
        <TokenMetric
          label="TVL"
          value={
            tokenDetail?.TVL
              ? `$${tokenDetail.TVL.toLocaleString("en-US", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}`
              : "$0"
          }
        />
        <TokenMetric
          label="Volume"
          value={
            tokenDetail?.Volume
              ? `$${tokenDetail.Volume.toLocaleString("en-US", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}`
              : "$0"
          }
        />
        <TokenMetric
          label="Holders"
          value={holderCount?.toLocaleString("en-US") || "0"}
        />
      </div>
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
