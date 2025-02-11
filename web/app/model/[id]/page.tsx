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
import { base } from "wagmi/chains";
import Bonding from "@/abi/Bonding.json";
import { ENVS } from "@/configuration";
import PacaAIABI from "@/abi/PacaAI.json";
import { Abi, type Address } from "viem";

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
    website?: string;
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
}

interface ModelData {
  downloads?: number;
  lastModified?: string;
  likes?: number;
  name?: string;
  ticker?: string;
}

interface HuggingFaceApiResponse {
  downloads?: number;
  lastModified?: string;
  likes?: number;
  name?: string;
  ticker?: string;
}

const zeroAddress = '0x0000000000000000000000000000000000000000' as const;

export default function Home({ params }: { params: { id: string } }) {
  const { address, chain } = useAccount();
  const [error, setError] = useState<string | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [isBuyMode, setIsBuyMode] = useState(true);
  const [fromAmount, setFromAmount] = useState("");
  const [toAmount, setToAmount] = useState("");

  const [activeSection, setActiveSection] = useState<
    "biography" | "holders" | "models"
  >("biography");

  const [modelData, setModelData] = useState<ModelData | null>(null);
  const [actualTokenAddress, setActualTokenAddress] = useState<string>("");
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
    args: tokenAddress && tokenAddress !== zeroAddress ? [tokenAddress as Address] : undefined,
  });

  const typedTokenInfo = tokenInfo as TokenInfo | undefined;

  console.log('Raw token address from array:', tokenAddress);
  console.log('Token info from mapping:', tokenInfo);

  useEffect(() => {
    if (!chain) {
      setError("Please connect your wallet");
      return;
    }

    if (chain.id !== base.id) {
      setError("Please connect to Base Mainnet");
      return;
    }

    if (tokenAddressError) {
      console.error("Error fetching token address:", tokenAddressError);
      setError("Failed to fetch token address. Please make sure you're connected to Base Mainnet.");
      return;
    }

    if (!tokenAddress || tokenAddress === zeroAddress) {
      setError(`No token found at index ${params.id}. Please check the index and try again.`);
      return;
    }

    if (tokenInfoError) {
      console.error("Error fetching token info:", tokenInfoError);
      setError("Failed to fetch token information. Please try again.");
      return;
    }

    if (!tokenInfo) {
      setError("No token information found. The token may not exist.");
      return;
    }

    setError(null);
  }, [chain, tokenAddress, tokenAddressError, tokenInfo, tokenInfoError, params.id]);

  useEffect(() => {
    if (typedTokenInfo) {
      console.log('Token info:', typedTokenInfo);
      
      // Extract website from token info
      const website = getTokenData('website');
      console.log('Website from token info:', website);
      
      if (website?.includes('huggingface.co')) {
        const modelId = website.split('huggingface.co/')[1]?.split('/')[0];
        console.log('Extracted model ID:', modelId);
        
        if (modelId && !modelData) {
          fetchModelData(modelId);
        }
      }
    }
  }, [tokenInfo, modelData]);

  const fetchModelData = async (modelId: string) => {
    try {
      console.log("Starting model data fetch for model ID:", modelId);
      
      const url = `/api/huggingface?modelId=${encodeURIComponent(modelId)}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        console.error("Failed to fetch model data:", response.statusText);
        return;
      }
      
      const data = await response.json() as HuggingFaceApiResponse;
      console.log("Fetched model data:", data);
      
      setModelData({
        downloads: data.downloads,
        lastModified: data.lastModified,
        likes: data.likes,
        name: data.name,
        ticker: data.ticker
      });
    } catch (error) {
      console.error("Error fetching model data:", error);
    }
  };

  const getTokenData = (field: keyof TokenInfo | keyof TokenInfo['data']): string | undefined => {
    if (!typedTokenInfo) return undefined;

    // First check if it's a top-level field
    if (field in typedTokenInfo) {
      const value = typedTokenInfo[field as keyof TokenInfo];
      return typeof value === 'string' ? value : undefined;
    }

    // Then check if it's in the data object
    if (typedTokenInfo.data && field in typedTokenInfo.data) {
      const value = typedTokenInfo.data[field as keyof TokenInfo['data']];
      return typeof value === 'string' ? value : undefined;
    }

    return undefined;
  };

  const getTokenAddress = (): string | undefined => {
    if (!tokenAddress || tokenAddress === zeroAddress) return undefined;
    return tokenAddress as string;
  };

  console.log("Token info data:", tokenInfo);

  useEffect(() => {
    if (tokenAddress) {
      setActualTokenAddress(tokenAddress as string);
    }
  }, [tokenAddress]);

  const handleSwapTokens = () => {
    // Logic to swap token positions and amounts
    const tempAmount = fromAmount;
    setFromAmount(toAmount);
    setToAmount(tempAmount);
  };

  const handleSwap = () => {
    // Logic to handle the swap transaction
    if (isBuyMode) {
      // Handle buy
      console.log("from amount ", fromAmount);

      console.log("to amount ", toAmount);
    } else {
      // Handle sell
      console.log("from amount ", fromAmount);

      console.log("to amount ", toAmount);
    }
  };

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
          {error ? (
            <div className="text-center text-red-500 mt-8">
              {error}
            </div>
          ) : !tokenAddress || tokenAddress === zeroAddress ? (
            <div className="text-center text-gray-500 mt-8">
              No token found at index {params.id}. Please check the index and try again.
            </div>
          ) : !tokenInfo ? (
            <div className="text-center text-gray-500 mt-8">
              Loading token information...
            </div>
          ) : (
            <>
              {/* Left Column */}
              <div className="flex flex-col gap-4 border-[#fff] p-4 border-opacity-20 border rounded-[8px] w-full lg:w-9/12">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  {/* Logo */}
                  <div className="flex justify-center md:justify-start w-full md:w-auto">
                    {getTokenData('image') && (
                      <img
                        src={getTokenData('image')}
                        alt={`${getTokenData('name') || 'Token'} image`}
                        className="w-16 h-16 md:w-32 md:h-32 rounded-full"
                      />
                    )}
                  </div>

                  {/* Title and Links */}
                  <div className="flex flex-col items-center md:items-start w-full md:w-auto">
                    <div className="flex flex-row items-end gap-2 font-bold text-Ubuntu text-2xl md:text-3xl">
                      <span>{getTokenData('name') || 'Unknown Token'}</span>
                      <span className="text-[#FFFFFF50] text-lg md:text-xl">
                        ${getTokenData('ticker') || '???'}
                      </span>
                    </div>
                    <div className="text-[#FFFFFF] font-regular text-sm md:text-base">
                      {getTokenData('ticker') || 'No ticker available'}
                    </div>
                    <div className="flex flex-row items-center gap-2 font-Ubuntu text-sm md:text-base">
                      {getTokenAddress() || 'Address not available'}
                      <div className="flex flex-row gap-2">
                        {getTokenData('website') && (
                          <img
                            src="../web.svg"
                            alt="Website"
                            className="w-4 h-4 md:w-5 md:h-5 cursor-pointer"
                            onClick={() => {
                              const website = getTokenData('website');
                              if (website) window.open(website, '_blank');
                            }}
                          />
                        )}
                        {getTokenData('twitter') && (
                          <img
                            src="../x-icon-white.svg"
                            alt="Twitter"
                            className="w-4 h-4 md:w-5 md:h-5 cursor-pointer"
                            onClick={() => {
                              const twitter = getTokenData('twitter');
                              if (twitter) window.open(twitter, '_blank');
                            }}
                          />
                        )}
                        {getTokenData('website')?.includes('huggingface.co') && (
                          <img
                            src="../huggingface.svg"
                            alt="Hugging Face"
                            className="w-4 h-4 md:w-5 md:h-5 cursor-pointer"
                            onClick={() => {
                              const website = getTokenData('website');
                              if (website) window.open(website, '_blank');
                            }}
                          />
                        )}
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
                      ${getTokenData('marketCap') || '0'}
                    </div>
                  </div>

                  <div className="flex flex-col items-center md:items-end w-full md:w-auto">
                    <div className="flex flex-row items-end gap-2 font-bold text-Ubuntu text-2xl md:text-3xl">
                      <span className="text-[#FFFFFF50] font-regular text-lg md:text-xl">
                        Created
                      </span>
                    </div>
                    <div className="flex flex-row font-bold gap-2 font-Ubuntu text-sm md:text-base">
                      {getTokenData('lastUpdated') ? new Date(parseInt(getTokenData('lastUpdated') || '0') * 1000).toLocaleDateString() : 'Unknown'}
                    </div>
                  </div>
                </div>

                {/* Chart Section */}
                <div className="flex flex-row w-full mt-4">
                  {tokenAddress && tokenAddress !== zeroAddress && (
                    <TradingViewChart 
                      tokenAddress={getTokenAddress() || ''}
                      tokenSymbol={getTokenData('ticker') || getTokenData('name') || 'UNKNOWN'}
                    />
                  )}
                </div>

                {/* Metrics Section */}
                <span className="text-[#FFFFFF50] text-lg md:text-xl mt-4">
                  Hugging Face Metrics
                </span>

                <div className="flex flex-col md:flex-row justify-between items-center p-2 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] w-full mt-2">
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
                                ? "Models (63)"
                                : "Biography"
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
                              ? "Holders (130,012)"
                              : section === "models"
                                ? "Models (63)"
                                : "Biography"
                          }
                        />
                      )
                    )}
                  </div>

                  {/* Tab Content */}
                  <div className="mt-6 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] p-4">
                    {activeSection === "biography" && (
                      <div className="">
                        <span className="text-[#FFFFFF50] font-regular text-lg md:text-xl">
                          {getTokenData('name')} Biography
                        </span>
                        <p className="text-[#FFFFFF] font-regular text-sm md:text-base">
                          {getTokenData('ticker')}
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
              <div className="flex flex-col gap-4 w-full lg:w-3/12">
                <div className="flex flex-col w-full items-start p-4 gap-3 justify-between border-[#fff] border-opacity-20 rounded-[8px] border">
                  <span className="text-[#FFFFFF] font-bold text-2xl md:text-3xl">
                    Swap
                  </span>
                  <div className="flex flex-col w-full items-center justify-between border-t border-[#FFFFFF50] border-opacity-20 rounded-[8px] gap-4 backdrop-blur-[12px] p-4">
                    <div className="flex flex-col w-full items-center gap-4 justify-between relative">
                      {/* From Token */}
                      <div className="flex flex-col w-full gap-4 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-4 items-center justify-between">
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
                                src={getTokenData('image')}
                                className="w-6 h-6 md:w-8 md:h-8"
                              />
                            )}
                            <span className="text-[#FFFFFF] font-bold text-sm md:text-base">
                              {isBuyMode
                                ? "PACA "
                                : getTokenData('ticker')}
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
                      <div className="flex flex-col w-full gap-4 border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-4 items-center justify-between">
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
                                src={getTokenData('image')}
                                className="w-6 h-6 md:w-8 md:h-8"
                              />
                            )}
                            <span className="text-[#FFFFFF] font-bold text-sm md:text-base">
                              {!isBuyMode
                                ? "PACA "
                                : getTokenData('ticker')}
                            </span>
                          </div>
                          <input
                            type="number"
                            placeholder="0.0"
                            className="bg-transparent text-[#FFFFFF] font-bold text-sm md:text-base text-right w-[120px] focus:outline-none"
                            value={toAmount}
                            onChange={(e) => setToAmount(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Connect Wallet Button */}
                    <div className="flex flex-row w-full items-center justify-center">
                      {address === "0x0000000000000000000000000000000000000000" ? (
                        <CustomButton />
                      ) : (
                        <PrimaryButton
                          name={`${isBuyMode ? "Buy" : "Sell"}`}
                          onClick={() => {
                            handleSwap();
                          }}
                        />
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col w-full items-start p-4 gap-3 justify-between items-center border-[#fff] border-opacity-20 rounded-[8px] border">
                  <span className="text-[#FFFFFF] font-bold text-lg md:text-xl">
                    Token Data
                  </span>
                  <div className="flex flex-row justify-between items-center p-2 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[12px] w-full">
                    <div className="flex flex-col items-center">
                      <div className="flex flex-row w-full items-end justify-center gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                        <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                          MC
                        </span>
                      </div>
                      <div className="flex flex-row w-full font-bold justify-center gap-2 font-Ubuntu text-sm md:text-base">
                        $185.21m
                      </div>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="flex flex-row w-full items-end justify-center gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                        <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                          24h Chg
                        </span>
                      </div>
                      <div className="flex flex-row w-full font-bold justify-center text-[#6FCFB2] gap-2 font-Ubuntu text-sm md:text-base">
                        +21.73%
                      </div>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="flex flex-row w-full items-end justify-center gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                        <span className="text-[#FFFFFF50] font-regular text-sm md:text-base">
                          TVL
                        </span>
                      </div>
                      <div className="flex flex-row w-full font-bold justify-center gap-2 font-Ubuntu text-sm md:text-base">
                        $15.63m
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
                  <div className="flex flex-col border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] w-full p-4">
                    <Link
                      href={`/user`}
                      className="flex flex-row items-center justify-start gap-2"
                    >
                      <img
                        src={getTokenData('image')}
                        className="w-8 h-8 md:w-10 md:h-10 rounded-full"
                      />
                      <div className="flex flex-col items-start justify-center">
                        <div className="flex flex-row w-full items-end gap-2 font-bold text-Ubuntu text-lg md:text-xl">
                          {getTokenData('name')}
                        </div>
                        <span className="text-[#FFFFFF50] text-xs md:text-sm">
                          {getTokenAddress()}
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
