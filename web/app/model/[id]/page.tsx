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

import { useReadContract, useWriteContract, useAccount } from "wagmi";
import { base } from "wagmi/chains";
import FERC20 from "@/abi/FERC20.json";
import PacaAI from "@/abi/PacaAI.json";
import Bonding from "@/abi/Bonding.json";
import { ENVS } from "@/configuration";
import { Abi, type Address, parseEther } from "viem";

import { CustomButton } from "@/components/CustomButton";

interface TokenInfo {
  creator: string;
  token: string;
  pair: string;
  agentToken: string;
  data: {
    token: string;
    name: string;
    _name: string;
    ticker: string;
    supply: string;
    price: string;
    marketCap: string;
    liquidity: string;
    volume: string;
    volume24H: string;
    prevPrice: string;
    lastUpdated: string;
  };
  description: string;
  cores: number[];
  image: string;
  twitter: string;
  telegram: string;
  youtube: string;
  website: string;
  trading: boolean;
  tradingOnUniswap: boolean;
  [key: number]: any; // Allow numeric indexing
}

interface AuthorData {
  avatarUrl: string;
  fullname: string;
  name: string;
  type: string;
  isHf: boolean;
  isMod: boolean;
  isEnterprise: boolean;
  followerCount: number;
}

interface InferenceProvider {
  name: string;
  status: string;
}

interface Model {
  author: string;
  authorData: AuthorData;
  downloads: number;
  gated: string;
  id: string;
  availableInferenceProviders: InferenceProvider[];
  lastModified: string;
  likes: number;
  pipeline_tag: string;
  private: boolean;
  repoType: string;
  widgetOutputUrls: string[];
}

interface TradingViewChartProps {
  tokenAddress: string;
  tokenSymbol?: string;
}

const zeroAddress = "0x0000000000000000000000000000000000000000" as const;

export default function Home({ params }: { params: { id: string } }) {
  const { address, chain } = useAccount();
  const { data: hash, writeContract } = useWriteContract();
  const [error, setError] = useState<string | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [isBuyMode, setIsBuyMode] = useState(true);
  const [fromAmount, setFromAmount] = useState("");
  const [toAmount, setToAmount] = useState("");

  const [activeSection, setActiveSection] = useState<
    "biography" | "holders" | "models"
  >("biography");

  const [modelData, setModelData] = useState<Model | null>(null);
  const [actualTokenAddress, setActualTokenAddress] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [isModelDataLoading, setIsModelDataLoading] = useState(false);
  const hasFetchedRef = useRef(false);

  const { data: tokenAddress, error: tokenAddressError } = useReadContract({
    address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
    abi: Bonding.abi as Abi,
    functionName: "tokenInfos",
    args: [BigInt(params.id)],
  });

  const { data: tokenInfo, error: tokenInfoError } = useReadContract({
    address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
    abi: Bonding.abi as Abi,
    functionName: "tokenInfo",
    args:
      tokenAddress && tokenAddress !== zeroAddress
        ? [tokenAddress as Address]
        : undefined,
  });

  const typedTokenInfo = tokenInfo as TokenInfo | undefined;

  // Add detailed logging
  console.log("Component render with:", {
    params: params.id,
    tokenAddress,
    tokenAddressError,
    tokenInfo,
    tokenInfoError,
    isLoading,
    isModelDataLoading,
    error,
    modelData,
    typedTokenInfo,
  });

  useEffect(() => {
    if (!chain) {
      setError("Please connect your wallet");
      setIsLoading(false);
      return;
    }

    if (chain.id !== base.id) {
      setError("Please connect to Base Mainnet");
      setIsLoading(false);
      return;
    }

    if (tokenAddressError) {
      console.error("Error fetching token address:", tokenAddressError);
      setError(
        "Failed to fetch token address. Please make sure you're connected to Base Mainnet."
      );
      setIsLoading(false);
      return;
    }

    if (!tokenAddress || tokenAddress === zeroAddress) {
      setError(
        `No token found at index ${params.id}. Please check the index and try again.`
      );
      setIsLoading(false);
      return;
    }

    if (tokenInfoError) {
      console.error("Error fetching token info:", tokenInfoError);
      setError("Failed to fetch token information. Please try again.");
      setIsLoading(false);
      return;
    }

    setError(null);
    setIsLoading(false);
  }, [
    chain,
    tokenAddress,
    tokenAddressError,
    tokenInfo,
    tokenInfoError,
    params.id,
  ]);

  useEffect(() => {
    const fetchData = async () => {
      if (!typedTokenInfo || hasFetchedRef.current) return;

      setIsModelDataLoading(true);
      console.log("Token info:", typedTokenInfo);

      // Extract website from token info
      const website = getTokenData("website");
      console.log("Website from token info:", website);

      if (website?.includes("huggingface.co")) {
        const modelId = website.split("huggingface.co/")[1];
        console.log("Extracted model ID:", modelId);

        if (modelId) {
          try {
            await fetchModelData(modelId);
          } catch (error) {
            console.error("Error fetching model data:", error);
            setError("Failed to fetch model data. Please try again.");
          }
        }
      }

      hasFetchedRef.current = true;
      setIsModelDataLoading(false);
    };

    fetchData();
  }, [typedTokenInfo]);

  const fetchModelData = async (modelId: string) => {
    try {
      console.log("Starting model data fetch for model ID:", modelId);

      const url = `/api/huggingface?modelId=${encodeURIComponent(modelId)}`;
      const response = await fetch(url);

      if (!response.ok) {
        console.error("Failed to fetch model data:", response.statusText);
        throw new Error("Failed to fetch model data");
      }

      const data = (await response.json()).model as Model;
      console.log("Fetched model data:", data);

      setModelData({
        ...data,
      });
    } catch (error) {
      console.error("Error fetching model data:", error);
      throw error;
    }
  };

  const getTokenData = (
    field: keyof TokenInfo | keyof TokenInfo["data"]
  ): string | undefined => {
    if (!typedTokenInfo) return undefined;

    // Handle array structure
    if (Array.isArray(typedTokenInfo)) {
      // Map fields to their correct array indices based on the actual data structure
      const fieldMap: {
        [key: string]: number | { index: number; subfield?: string };
      } = {
        token: { index: 4, subfield: "token" },
        name: { index: 4, subfield: "name" },
        ticker: { index: 4, subfield: "ticker" },
        price: { index: 4, subfield: "price" },
        marketCap: { index: 4, subfield: "marketCap" },
        liquidity: { index: 4, subfield: "liquidity" },
        volume: { index: 4, subfield: "volume" },
        prevPrice: { index: 4, subfield: "prevPrice" },
        description: 5, // "John's third model"
        image: 6, // CDN avatar URL
        twitter: 7, // "twitter"
        telegram: 8, // "telegram"
        youtube: 9, // "youtube"
        website: 10, // Huggingface URL
      };

      const mapping = fieldMap[field];
      if (mapping !== undefined) {
        if (typeof mapping === "number") {
          return typedTokenInfo[mapping]?.toString();
        } else {
          const { index, subfield } = mapping;
          const data = typedTokenInfo[index];
          return subfield && typeof data === "object"
            ? data[subfield]?.toString()
            : undefined;
        }
      }
    }

    return undefined;
  };

  const getTokenAddress = (): string | undefined => {
    if (!tokenAddress || tokenAddress === zeroAddress) return undefined;
    return tokenAddress as string;
  };

  useEffect(() => {
    if (tokenAddress) {
      setActualTokenAddress(tokenAddress as string);
    }
  }, [tokenAddress]);

  const handleSwapTokens = () => {
    const tempAmount = fromAmount;
    setFromAmount(toAmount);
    setToAmount(tempAmount);
  };

  const handleSwap = async () => {
    if (!writeContract) return;

    try {
      if (isBuyMode) {
        // Handle buy
        await writeContract({
          address: ENVS.PACAAI_CONTRACT_ADDRESS as `0x${string}`,
          abi: PacaAI.abi as Abi,
          functionName: "approve",
          args: [ENVS.ROUTER_CONTRACT_ADDRESS, parseEther(fromAmount)],
        });

        await writeContract({
          address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
          abi: Bonding.abi as Abi,
          functionName: "buy",
          args: [parseEther(fromAmount), tokenAddress as Address],
        });
      } else {
        // Handle sell
        if (!tokenAddress) return;

        await writeContract({
          address: tokenAddress as `0x${string}`,
          abi: FERC20.abi as Abi,
          functionName: "approve",
          args: [ENVS.ROUTER_CONTRACT_ADDRESS, parseEther(fromAmount)],
        });

        await writeContract({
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

  const walletAddress = getTokenAddress();
  const isValidAddress = walletAddress && walletAddress !== zeroAddress;
  const isWalletDisconnected = !walletAddress || walletAddress === zeroAddress;

  // Main Layout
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
          {isLoading ? (
            <div className="h-screen w-full flex items-center justify-center">
              <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-white"></div>
            </div>
          ) : error ? (
            <div className="h-screen w-full">
              <div className="flex flex-col items-center font-bold gap-4 text-white border-[#fff] border-opacity-20 border rounded-[8px] w-full p-4">
                {error}
              </div>
            </div>
          ) : !typedTokenInfo ? (
            <div className="h-screen w-full">
              <div className="flex flex-col items-center font-bold gap-4 text-white border-[#fff] border-opacity-20 border rounded-[8px] w-full p-4">
                Loading token information...
              </div>
            </div>
          ) : (
            <>
              {/* Left Column */}
              <div className="flex flex-col gap-4 border-[#fff] p-4 border-opacity-20 border rounded-[8px] w-full lg:w-9/12 bg-[#ffffff]/[0.06] backdrop-blur-[12px]">
                {/* Header Section */}
                <div className="flex  flex-col md:flex-row items-center justify-between gap-4">
                  {/* Logo */}
                  <div className="flex justify-center gap-[20px] md:justify-start w-full md:w-auto">
                    <img
                      src={getTokenData("image")}
                      className="w-[128px] h-[128px] md:w-32 md:h-32 rounded-full"
                    />
                    {/* Title and Links */}
                    <div className="flex flex-col items-center justify-center  md:items-start w-full md:w-auto">
                      <div className="flex flex-row items-end gap-2 font-bold text-Ubuntu text-2xl md:text-3xl">
                        {getTokenData("name")}
                        <span className="text-[#FFFFFF50] text-lg md:text-xl">
                          ${getTokenData("ticker")}
                        </span>
                      </div>
                      <div className="flex flex-row items-center gap-2 font-Ubuntu text-sm md:text-base">
                        {getTokenData("ticker")}
                        <div className="flex flex-row gap-2">
                          <img
                            src="../web.svg"
                            alt="Copy"
                            className="w-4 h-4 md:w-5 md:h-5"
                          />
                          <img
                            src="../x-icon-white.svg"
                            alt="Copy"
                            className="w-4 h-4 md:w-5 md:h-5"
                          />
                          <img
                            src="../huggingface.svg"
                            alt="Copy"
                            className="w-4 h-4 md:w-5 md:h-5"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-row gap-4 items-center md:items-end w-full md:w-auto">
                    {/* Market Cap and Created Date */}
                    <div className="flex flex-col items-center md:items-end w-full md:w-auto">
                      <div className="flex flex-row items-end gap-2 font-bold text-Ubuntu text-2xl md:text-3xl">
                        <span className="text-[#FFFFFF50] font-regular text-lg md:text-xl">
                          Market Cap
                        </span>
                      </div>
                      <div className="flex flex-row font-bold gap-2 font-Ubuntu text-sm md:text-base">
                        120.31m
                      </div>
                    </div>
                    <div className="flex flex-col items-center md:items-end w-full md:w-auto">
                      <div>
                        <span className="font-Ubuntu font-bold text-[30px]">
                          $0.00046{" "}
                        </span>
                      </div>
                      {/* price */}
                      <div className="flex flex-row items-end gap-2 font-bold text-Ubuntu text-2xl md:text-3xl">
                        <span className="text-[#FFFFFF50] font-regular text-lg md:text-xl">
                          Created
                        </span>
                      </div>
                      <div className="flex flex-row font-bold gap-2 font-Ubuntu text-sm md:text-base">
                        3 months ago
                      </div>
                    </div>
                  </div>
                </div>

                {/* Chart Section */}
                <div className="flex flex-row w-full mt-4">
                  {isValidAddress && (
                    <TradingViewChart
                      tokenAddress={walletAddress}
                      tokenSymbol={
                        getTokenData("ticker") ||
                        getTokenData("name") ||
                        "UNKNOWN"
                      }
                    />
                  )}
                </div>

                {/* Metrics Section */}
                <span className="text-[#FFFFFF50] text-lg md:text-xl mt-4">
                  Hugging Face Metrics
                </span>

                <div className="flex flex-col bg-[#151515] md:flex-row justify-between items-center p-2 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] w-full mt-2">
                  <div className="flex flex-col items-center md:items-start w-full md:w-auto my-2 md:my-0">
                    <div className="flex flex-row w-full items-end justify-center md:justify-start gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                      <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                        Downloads
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-center md:justify-start gap-2 font-Ubuntu text-sm md:text-base">
                      {modelData?.downloads ?? "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col items-center md:items-start w-full md:w-auto my-2 md:my-0">
                    <div className="flex flex-row w-full items-end justify-center md:justify-start gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                      <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                        Last Modified
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-center md:justify-start gap-2 font-Ubuntu text-sm md:text-base">
                      {modelData?.lastModified ?? "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col items-center md:items-start w-full md:w-auto my-2 md:my-0">
                    <div className="flex flex-row w-full items-end justify-center md:justify-start gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                      <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                        Likes
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-center md:justify-start gap-2 font-Ubuntu text-sm md:text-base">
                      {modelData?.likes ?? "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col items-center md:items-start w-full md:w-auto my-2 md:my-0">
                    <div className="flex flex-row w-full items-end justify-center md:justify-start gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                      <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                        Author
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-center md:justify-start gap-2 font-Ubuntu text-sm md:text-base">
                      {modelData?.author ?? "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col items-center md:items-start w-full md:w-auto my-2 md:my-0">
                    <div className="flex flex-row w-full items-end justify-center md:justify-start gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                      <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                        Id
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-center md:justify-start gap-2 font-Ubuntu text-sm md:text-base">
                      {modelData?.id ?? "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col items-center md:items-start w-full md:w-auto my-2 md:my-0">
                    <div className="flex flex-row w-full items-end justify-center md:justify-start gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                      <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                        Gated
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-center md:justify-start gap-2 font-Ubuntu text-sm md:text-base">
                      {modelData?.gated ?? "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col items-center md:items-start w-full md:w-auto my-2 md:my-0">
                    <div className="flex flex-row w-full items-end justify-center md:justify-start gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                      <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                        Pipeline Tag
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-center md:justify-start gap-2 font-Ubuntu text-sm md:text-base">
                      {modelData?.pipeline_tag ?? "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col items-center md:items-start w-full md:w-auto my-2 md:my-0">
                    <div className="flex flex-row w-full items-end justify-center md:justify-start gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                      <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                        Repo Type
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-center md:justify-start gap-2 font-Ubuntu text-sm md:text-base">
                      {modelData?.repoType ?? "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col items-center md:items-start w-full md:w-auto my-2 md:my-0">
                    <div className="flex flex-row w-full items-end justify-center md:justify-start gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                      <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                        Private
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-center md:justify-start gap-2 font-Ubuntu text-sm md:text-base">
                      {modelData?.private
                        ? modelData.private.toString()
                        : "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col items-center md:items-start w-full md:w-auto my-2 md:my-0">
                    <div className="flex flex-row w-full items-end justify-center md:justify-start gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                      <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                        Widget Output Urls
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-center md:justify-start gap-2 font-Ubuntu text-sm md:text-base">
                      {modelData?.widgetOutputUrls
                        ? JSON.stringify(modelData.widgetOutputUrls)
                        : "No data available"}
                    </div>
                  </div>
                  <div className="flex flex-col items-center md:items-start w-full md:w-auto my-2 md:my-0">
                    <div className="flex flex-row w-full items-end justify-center md:justify-start gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                      <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                        Available Inference Providers
                      </span>
                    </div>
                    <div className="flex flex-row w-full font-bold justify-center md:justify-start gap-2 font-Ubuntu text-sm md:text-base">
                      {modelData?.availableInferenceProviders
                        ? JSON.stringify(modelData.availableInferenceProviders)
                        : "No data available"}
                    </div>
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
                              ? "Holders (130,012)"
                              : section === "models"
                                ? "Models"
                                : "Biography"
                          }
                        />
                      ) : (
                        <SecondaryButton
                          key={section}
                          buttonDisabled={section === "models" ? true : false}
                          onClick={() =>
                            setActiveSection(
                              section as "biography" | "holders" | "models"
                            )
                          }
                          name={
                            section === "holders"
                              ? "Holders (130,012)"
                              : section === "models"
                                ? "Models"
                                : "Biography"
                          }
                        />
                      )
                    )}
                  </div>

                  {/* Tab Content */}
                  <div className="mt-6 border-opacity-20 bg-[#151515] border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] p-4">
                    {activeSection === "biography" && (
                      <div className="">
                        <span className="text-[#FFFFFF50] font-regular text-lg md:text-xl">
                          {getTokenData("name")} Biography
                        </span>
                        <p className="text-[#FFFFFF] font-regular text-sm md:text-base">
                          {getTokenData("description")}
                        </p>
                      </div>
                    )}
                    {activeSection === "holders" && (
                      <div className="text-white">
                        <div className="flex flex-col gap-2">
                          {[...Array(10)].map((_, index) => (
                            <div key={index} className="flex justify-between">
                              <span>{index + 1}. 0xfad4...788e2e</span>
                              <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                                2,017,400 (4.03%)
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
              <div className="flex flex-col gap-4 w-full  lg:w-3/12">
                <div className="flex flex-col w-full bg-[#ffffff]/[0.06] backdrop-blur-[12px] items-start p-4 gap-3 justify-between border-[#fff] border-opacity-20 rounded-[8px] border">
                  <span className="text-[#FFFFFF] font-bold text-2xl md:text-3xl">
                    Swap
                  </span>
                  <div className="flex flex-col w-full items-center justify-between border-t border-[#FFFFFF50] border-opacity-20 rounded-[8px] gap-4  p-4">
                    <div className="flex flex-col w-full items-center gap-4 justify-between relative">
                      {/* From Token */}
                      <div className="flex  flex-col w-full gap-4 border border-[#FFFFFF50] bg-[#151515] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-4 items-center justify-between">
                        <div className="flex flex-row w-full items-center gap-2">
                          <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                            From
                          </span>
                          <img src="../base-logo.svg" />{" "}
                          <span className="text-[#FFFFFF] font-bold text-sm md:text-base">
                            Base
                          </span>
                        </div>
                        <div className="flex flex-row w-full items-center justify-between gap-2">
                          <div className="flex flex-row items-center gap-2">
                            {isBuyMode ? (
                              <img
                                src="../alpaca.png"
                                className="w-6 h-6 md:w-8 md:h-8"
                              />
                            ) : (
                              <img
                                src={getTokenData("image")}
                                className="w-6 h-6 md:w-8 md:h-8"
                              />
                            )}
                            <span className="text-[#FFFFFF] font-bold text-sm md:text-base">
                              {isBuyMode ? "PACA " : getTokenData("ticker")}
                            </span>
                          </div>
                          <input
                            type="number"
                            placeholder="0.0"
                            className="bg-transparent text-[#FFFFFF] font-bold text-sm md:text-base text-right w-[120px] focus:outline-none"
                            value={fromAmount}
                            onChange={(e) => setFromAmount(e.target.value)}
                          />
                        </div>
                      </div>

                      {/* Swap Icon */}
                      <div
                        className="absolute top-[50%] transform -translate-y-1/2 z-10 cursor-pointer"
                        onClick={() => {
                          setIsBuyMode((prev) => !prev);
                          handleSwapTokens();
                        }}
                      >
                        <img src="../swap.svg" className="" />
                      </div>

                      {/* To Token */}
                      <div className="flex flex-col w-full gap-4 border border-[#FFFFFF50] bg-[#151515] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-4 items-center justify-between">
                        <div className="flex flex-row w-full items-center gap-2">
                          <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                            To
                          </span>
                          <img src="../base-logo.svg" />{" "}
                          <span className="text-[#FFFFFF] font-bold text-sm md:text-base">
                            Base
                          </span>
                        </div>

                        <div className="flex flex-row w-full items-center justify-between gap-2">
                          <div className="flex flex-row items-center gap-2">
                            {!isBuyMode ? (
                              <img
                                src="../alpaca.png"
                                className="w-6 h-6 md:w-8 md:h-8"
                              />
                            ) : (
                              <img
                                src={getTokenData("image")}
                                className="w-6 h-6 md:w-8 md:h-8"
                              />
                            )}
                            <span className="text-[#FFFFFF] font-bold text-sm md:text-base">
                              {!isBuyMode ? "PACA " : getTokenData("ticker")}
                            </span>
                          </div>
                          <input
                            type="number"
                            placeholder="0.0"
                            className="bg-transparent text-[#FFFFFF] font-bold text-sm md:text-base text-right w-[120px] focus:outline-none"
                            value={toAmount}
                            disabled
                          />
                        </div>
                      </div>
                    </div>

                    {/* Connect Wallet Button */}
                    <div className="grid w-full">
                      {isWalletDisconnected ? (
                        <CustomButton />
                      ) : (
                        <div className="grid w-full">
                          <PrimaryButton
                            name={`${isBuyMode ? "Buy" : "Sell"}`}
                            onClick={() => {
                              handleSwap();
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col w-full items-start p-4 gap-3 justify-between items-center border-[#fff] border-opacity-20 rounded-[8px] border">
                  <span className="text-[#FFFFFF] font-bold text-lg md:text-xl">
                    Token Data
                  </span>
                  <div className="flex flex-row justify-between bg-[#151515] items-center p-2 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] w-full">
                    <div className="flex flex-col items-center">
                      <div className="flex flex-row w-full items-end justify-center gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                        <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                          MC
                        </span>
                      </div>
                      <div className="flex flex-row w-full font-bold justify-center gap-2 font-Ubuntu text-sm md:text-base">
                        $
                        {getTokenData("marketCap") &&
                          (Number(getTokenData("marketCap")) / 1e18).toFixed(2)}
                      </div>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="flex flex-row w-full items-end justify-center gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                        <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                          24h Chg
                        </span>
                      </div>
                      <div className="flex flex-row w-full font-bold justify-center text-[#6FCFB2] gap-2 font-Ubuntu text-sm md:text-base">
                        {getTokenData("price") &&
                          (
                            ((Number(getTokenData("price")) -
                              Number(getTokenData("prevPrice"))) /
                              Number(getTokenData("prevPrice"))) *
                            100
                          ).toFixed(2)}
                        %
                      </div>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="flex flex-row w-full items-end justify-center gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                        <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                          TVL
                        </span>
                      </div>
                      <div className="flex flex-row w-full font-bold justify-center gap-2 font-Ubuntu text-sm md:text-base">
                        $
                        {getTokenData("liquidity") &&
                          (Number(getTokenData("liquidity")) / 1e18).toFixed(2)}
                      </div>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="flex flex-row w-full items-end justify-center gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                        <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                          Holders
                        </span>
                      </div>
                      <div className="flex flex-row w-full font-bold justify-center gap-2 font-Ubuntu text-sm md:text-base">
                        130,047
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col w-full p-4 gap-3 justify-between items-center border-[#fff] border-opacity-20 rounded-[8px] border">
                  <span className="text-[#FFFFFF] font-bold text-lg md:text-xl">
                    Developer
                  </span>
                  <div className="flex flex-col border bg-[#151515] border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] w-full p-4">
                    <Link
                      href={`/user`}
                      className="flex flex-row items-center justify-start gap-2"
                    >
                      <img
                        src={getTokenData("image")}
                        className="w-8 h-8 md:w-10 md:h-10 rounded-full"
                      />
                      <div className="flex flex-col items-start justify-center">
                        <div className="flex flex-row w-full items-end gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                          {getTokenData("name")}
                        </div>
                        <span className="text-[#FFFFFF50] text-xs md:text-sm">
                          {getTokenData("ticker")}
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
                      <div className="flex flex-row gap-2 font-Ubuntu text-sm md:text-base">
                        <div className="flex flex-row gap-2">
                          <img
                            src="../web.svg"
                            alt="Copy"
                            className="w-4 h-4 md:w-5 md:h-5"
                          />
                          <img
                            src="../x-icon-white.svg"
                            alt="Copy"
                            className="w-4 h-4 md:w-5 md:h-5"
                          />
                          <img
                            src="../huggingface.svg"
                            alt="Copy"
                            className="w-4 h-4 md:w-5 md:h-5"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Popups and Footer */}
        <HowWorksPopup isOpen={isOpen} onClose={() => setIsOpen(false)} />
        <Footer />
      </div>
    </main>
  );
}
