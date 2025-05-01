"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import PrimaryButton from "@/components/PrimaryButton";
import SecondaryButton from "@/components/SecondaryButton";
import Navbar from "@/components/ui/Navbar";
import Footer from "@/components/ui/Footer";
import { DataTable } from "@/components/data-table";
import HowWorksPopup from "@/components/Popup/HowWorksPopup";
import Spline from "@splinetool/react-spline";

import { writeContract, readContract } from "@wagmi/core";
import { config, publicClient } from "@/app/client-layout";
import FERC20 from "@/abi/FERC20.json";
import Bonding from "@/abi/Bonding.json";
import FRouter from "@/abi/FRouter.json";

import { ENVS } from "@/configuration";
import { Abi, type Address, formatEther, parseEther, zeroAddress } from "viem";

import { IModel } from "@/lib/interface";
import axios from "axios";
import { useAccount, useBalance } from "wagmi";
import { formatUnits } from "viem";

type TokenDetail = {
  Price: number;
  priceInPaca: number;
  MarketCap: number;
  hrChg24: number;
  TVL: number;
  Volume: number;
  Holders: number;
};

// Type definitions
type Token = "PACA" | "USDC" | "WETH";

type TokenInfo = {
  icon: string;
  price: number;
  decimals: number;
  address: Address;
  balance: string;
};

type TokenDetails = Record<Token, TokenInfo>;

interface SwapInterfaceProps {
  modelData: IModel;
  tokenAddress: string | null;
}

// Helper functions
const formatMarketCap = (value: number): string => {
  if (!value || isNaN(value)) return "$0";

  if (value >= 1_000_000_000) {
    return `$${(value / 1_000_000_000).toFixed(2)}B`;
  } else if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`;
  } else if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(2)}K`;
  }
  return `$${value.toFixed(2)}`;
};

const formatCurrency = (value: number): string => {
  if (!value || isNaN(value)) return "$0";

  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`;
  } else if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(2)}K`;
  }
  return `$${value.toFixed(2)}`;
};

const formatTokenPrice = (price: number | undefined | null): string => {
  if (!price || isNaN(price)) return "$0";

  // Convert to string with maximum precision
  const fullPrecision = price.toFixed(12);

  // Remove trailing zeros after decimal point
  const trimmed = fullPrecision.replace(/\.?0+$/, "");

  return `$${trimmed}`;
};

export default function CreatorModelPage({
  params,
}: {
  params: { creator: string; model: string };
}) {
  const offset = 20;
  const [error, setError] = useState<string | null>(null);
  const [tokenAddress, setTokenAddress] = useState<string>(zeroAddress);
  const [ticker, setTicker] = useState<string | null>(null);
  const [tokenName, setTokenName] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<
    "biography" | "holders" | "models"
  >("biography");
  const [modelData, setModelData] = useState<IModel | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [holderCount, setHolderCount] = useState(0);
  const [tokenDetail, setTokenDetail] = useState<TokenDetail>();
  const [holders, setHolders] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [holderLoading, setHolderLoading] = useState(false);
  const [singularityProgressBarValue, setSingularityProgressBarValue] =
    useState<number>(0);

  const TradingViewChart = dynamic(
    () =>
      import("@/components/TradingViewChart")
        .then((mod) => mod.default)
        .catch((err) => {
          console.error("Error loading TradingViewChart:", err);
          return () => <div>Error loading chart</div>;
        }),
    {
      ssr: false,
      loading: () => (
        <div className="w-full h-[400px] flex items-center justify-center bg-[#151515] rounded-lg">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-white"></div>
        </div>
      ),
    }
  );

  // Get token address from model name
  const getTokenAddress = async () => {
    try {
      const response = await axios.get(
        `${ENVS.API_URL}/tokens/tokenAddress/${params.creator}/${params.model}`
      );
      const tokenAddress = response.data.contractAddress;
      console.log("✅ Found matching token:", tokenAddress);

      if (!tokenAddress || tokenAddress === zeroAddress) {
        console.log("Invalid token address received");
        return;
      }

      // Set the token address
      setTokenAddress(tokenAddress);

      // Fetch token data from API
      const tokenResponse = await axios.get(`${ENVS.API_URL}/tokens`);
      const matchingToken = tokenResponse.data.find(
        (token: any) =>
          token.contractAddress?.toLowerCase() === tokenAddress.toLowerCase()
      );

      if (matchingToken) {
        console.log("Found matching token data:", matchingToken);
        // Use symbol or id for ticker, with fallback to model name
        const tickerValue =
          matchingToken.symbol || matchingToken.id || params.model;
        setTicker(tickerValue);
        // Use name or id for token name, with fallback to model name
        const nameValue =
          matchingToken.name || matchingToken.id || params.model;
        setTokenName(nameValue);
        console.log("Set token metadata:", {
          ticker: tickerValue,
          name: nameValue,
        });
      } else {
        // Fallback to model name if no matching token found
        console.log("No matching token found, using fallback values");
        setTicker(params.model);
        setTokenName(params.model);
      }
    } catch (err) {
      console.error("🚨 Failed to resolve token address:", err);
      // Fallback to model name in case of error
      setTicker(params.model);
      setTokenName(params.model);
    }
  };

  const parseValueWithSuffix = (value: string | undefined | null): number => {
    if (!value || typeof value !== "string") return 0;
    const numStr = value.replace(/[^0-9.]/g, "");
    const num = parseFloat(numStr);
    if (isNaN(num)) return 0;

    if (value.toLowerCase().indexOf("k") !== -1) return num * 1000;
    if (value.toLowerCase().indexOf("m") !== -1) return num * 1000000;
    if (value.toLowerCase().indexOf("b") !== -1) return num * 1000000000;
    return num;
  };

  const fetchData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Construct the model ID
      const modelId = `${params.creator}/${params.model}`;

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
      if (tokenAddress && tokenAddress !== zeroAddress) {
        try {
          // Fetch the holders list for the table
          fetchHolders();
          fetchTokenGraduationStatus();

          // Fetch token data from our backend API
          const tokenResponse = await fetch(`${ENVS.API_URL}/tokens`);
          if (tokenResponse.ok) {
            const tokenData = await tokenResponse.json();

            // Find the token that matches our address
            const matchingToken = tokenData.find(
              (token: any) =>
                token.contractAddress?.toLowerCase() ===
                tokenAddress.toLowerCase()
            );

            if (matchingToken) {
              console.log("Raw token data for matching token:", matchingToken);

              // Parse the holder count from the raw data - note the capital H in Holders
              console.log("Raw Holders field:", matchingToken.Holders);
              const holders = parseInt(matchingToken.Holders);
              console.log("Parsed holder count:", holders);

              // Set holder count immediately
              setHolderCount(holders);

              // Parse the values, properly handling K/M/B suffixes
              const marketCapValue = parseValueWithSuffix(
                matchingToken.marketCap || matchingToken.MarketCap
              );
              const tvlValue = parseValueWithSuffix(matchingToken.TVL);
              const volumeValue = parseValueWithSuffix(matchingToken.volume24h);

              const tokenDetails = {
                Price: parseFloat(
                  matchingToken.priceInUSD || matchingToken.Price || 0
                ),
                priceInPaca: parseFloat(matchingToken.priceInPaca || 0),
                MarketCap: marketCapValue,
                hrChg24: parseFloat(
                  matchingToken.hrChg24?.replace("%", "") || 0
                ),
                TVL: tvlValue,
                Volume: volumeValue,
                Holders: holders,
              };

              console.log("Setting token details with holders:", tokenDetails);
              setTokenDetail(tokenDetails);
            } else {
              console.log("No matching token found for address:", tokenAddress);
            }
          } else {
            console.error("Token API response not OK:", tokenResponse.status);
          }
        } catch (tokenError) {
          console.error("Error fetching token data:", tokenError);
        }
      } else {
        console.log("No token address available yet");
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      setError(error instanceof Error ? error.message : "Failed to fetch data");
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch Token Holders
  const fetchHolders = async () => {
    setHolderLoading(true);
    try {
      const response = await axios.get(
        `${ENVS.API_URL}/tokens/holders/${tokenAddress}`,
        {
          params: {
            page: page,
            offset: offset,
          },
        }
      );

      setHolders(response.data.holders);
      setIsLoading(false);
    } catch (error) {
      setError("Failed to fetch token holders. Please try again.");
    } finally {
      setHolderLoading(false);
    }
  };

  const fetchTokenGraduationStatus = async (retryCount = 0) => {
    try {
      const response = await axios.get(
        `${ENVS.API_URL}/tokens/graduation/${tokenAddress}`
      );
      setSingularityProgressBarValue(response.data.progress);
    } catch (error) {
      if (retryCount < 3) {
        // Retry up to 3 times
        fetchTokenGraduationStatus(retryCount + 1);
      } else {
        // Optionally set an error state here
        setError(
          "Failed to fetch token graduation progress. Please try again."
        );
      }
    }
  };

  // Navigation Functions
  const goToNextPage = () => {
    setPage(Math.max(page + 1, holderCount / offset + 1));
  };

  const goToPreviousPage = () => {
    setPage(Math.min(1, page - 1));
  };

  useEffect(() => {
    getTokenAddress();
  }, [params.creator, params.model]);

  useEffect(() => {
    if (tokenAddress !== zeroAddress) {
      fetchData();
    }
  }, [tokenAddress]);

  // Separate chart rendering logic
  const renderChart = useMemo(() => {
    console.log("Chart render attempt:", { tokenAddress, ticker, tokenName });

    if (!tokenAddress || tokenAddress === zeroAddress) {
      console.log("Chart not rendering: Invalid token address");
      return null;
    }

    if (!ticker) {
      console.log("Chart not rendering: Missing ticker");
      return null;
    }

    // Ensure we have a valid token name, falling back to ticker if needed
    const displayName = tokenName || ticker;

    console.log("Rendering chart with:", { tokenAddress, ticker, displayName });

    return (
      <div className="w-full h-full">
        <TradingViewChart
          tokenAddress={tokenAddress}
          tokenSymbol={ticker}
          tokenName={displayName}
        />
      </div>
    );
  }, [tokenAddress, ticker, tokenName]);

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
        style={{ zoom: 0.8 }}
        className="text-[#fff] font-Ubuntu items-center justify-items-center min-h-screen p-4 md:p-8 mx-auto w-full"
      >
        <Navbar />

        {/* Content Grid */}
        <div className="flex flex-col lg:flex-row gap-4 mt-20 w-full">
          {/* Left Column */}
          <div className="flex flex-col gap-4 border-[#fff] p-4 border-opacity-20 border rounded-[8px] w-full lg:w-9/12 bg-[#ffffff]/[0.06] backdrop-blur-[12px]">
            {/* Header Section */}
            <div className="flex flex-col w-full bg-[#151515] p-4 rounded-lg">
              <div className="flex items-stretch justify-between">
                {/* Left side with image and info */}
                <div className="flex gap-6">
                  {/* Image Column */}
                  <div className="flex flex-col justify-center">
                    <img
                      src={
                        modelData?.authorData?.avatarUrl ||
                        "/default-avatar.png"
                      }
                      className="w-[96px] h-[96px] rounded-full bg-white"
                      alt={modelData?.id || "Model"}
                    />
                  </div>

                  {/* Info Column */}
                  <div className="flex flex-col">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl font-bold">
                          {modelData?.id || "Unknown Model"}
                        </span>
                        <span className="text-[#FFFFFF80] text-2xl">
                          ${ticker}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 mt-2">
                        <div className="flex items-center gap-2 text-[14px] font-regular text-[#fff] bg-[#252525] rounded-md px-3 py-1.5">
                          <span className="truncate max-w-[120px]">
                            {(tokenAddress as string)?.slice(0, 6)}...
                            {(tokenAddress as string)?.slice(-4)}
                          </span>
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              navigator.clipboard.writeText(
                                tokenAddress as string
                              );
                            }}
                            className="hover:bg-white/10 rounded p-0.5"
                          >
                            <svg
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
                        <div className="flex gap-3">
                          <span className="opacity-50">
                            <img
                              src="/web.svg"
                              alt="Website"
                              className="w-5 h-5"
                            />
                          </span>
                          <span className="opacity-50">
                            <img
                              src="/x-icon-white.svg"
                              alt="Twitter"
                              className="w-5 h-5"
                            />
                          </span>
                          <span className="opacity-50">
                            <img
                              src="/huggingface.svg"
                              alt="Hugging Face"
                              className="w-5 h-5"
                            />
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="flex items-center gap-2 w-[600px] mt-4">
                      <span className="text-sm text-[#666666]">
                        {singularityProgressBarValue}%
                      </span>
                      <div className="flex-grow bg-[#484848] h-2 rounded-full">
                        <div
                          className="bg-[#019701] h-2 rounded-full"
                          style={{ width: `${singularityProgressBarValue}%` }}
                        />
                      </div>
                      <span className="text-sm text-[#666666]">100%</span>
                      <div className="flex items-center gap-2">
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M10 17L6 13L7.41 11.59L10 14.17L16.59 7.58L18 9M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1Z"
                            fill={
                              singularityProgressBarValue >= 100
                                ? "#019701"
                                : "#666666"
                            }
                          />
                        </svg>
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M13 9H11V7H13M13 17H11V11H13M12 2C10.6868 2 9.38642 2.25866 8.17317 2.7612C6.95991 3.26375 5.85752 4.00035 4.92893 4.92893C3.05357 6.8043 2 9.34784 2 12C2 14.6522 3.05357 17.1957 4.92893 19.0711C5.85752 19.9997 6.95991 20.7362 8.17317 21.2388C9.38642 21.7413 10.6868 22 12 22C14.6522 22 17.1957 20.9464 19.0711 19.0711C20.9464 17.1957 22 14.6522 22 12C22 10.6868 21.7413 9.38642 21.2388 8.17317C20.7362 6.95991 19.9997 5.85752 19.0711 4.92893C18.1425 4.00035 17.0401 3.26375 15.8268 2.7612C14.6136 2.25866 13.3132 2 12 2Z"
                            fill="white"
                            fillOpacity="0.5"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right side - Prices */}
                <div className="flex items-center gap-6">
                  <div className="bg-[#151515] border border-[#333333] rounded-xl px-6 py-5 min-w-[220px] flex flex-col justify-center">
                    <div className="text-[#999999] text-lg">Price PACA</div>
                    <div className="text-3xl font-semibold mt-1">
                      {(() => {
                        const value = Number(tokenDetail?.priceInPaca);
                        const fixed = value.toFixed(20).replace(/\.?0+$/, "");
                        const parts = fixed.split(".");
                        if (parts.length === 2) {
                          const match = parts[1].match(/^(0+)([1-9]\d*)$/);
                          if (match) {
                            // Round to 5 places after the significant digits
                            const significantDigits = match[2].slice(0, 5);
                            return (
                              <>
                                {parts[0]}.0<sup>{match[1].length}</sup>
                                {significantDigits}
                              </>
                            );
                          }
                        }
                        return fixed;
                      })()}{" "}
                    </div>
                  </div>
                  <div className="bg-[#151515] border border-[#333333] rounded-xl px-6 py-5 min-w-[220px] flex flex-col justify-center">
                    <div className="text-[#999999] text-lg">Price USD</div>
                    <div className="text-3xl font-semibold mt-1">
                      $
                      {(() => {
                        const value = Number(tokenDetail?.Price);
                        const fixed = value.toFixed(20).replace(/\.?0+$/, "");
                        const parts = fixed.split(".");
                        if (parts.length === 2) {
                          const match = parts[1].match(/^(0+)([1-9]\d*)$/);
                          if (match) {
                            // Round to 5 places after the significant digits
                            const significantDigits = match[2].slice(0, 5);
                            return (
                              <>
                                {parts[0]}.0<sup>{match[1].length}</sup>
                                {significantDigits}
                              </>
                            );
                          }
                        }
                        return fixed;
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Chart Section */}
            <div className="flex flex-col w-full mt-4 mb-6">
              <div
                className="w-full bg-[#151515] rounded-lg overflow-hidden"
                style={{ height: "800px" }}
              >
                {renderChart || (
                  <div className="w-full h-full flex items-center justify-center">
                    <div className="text-[#666666]">
                      {!tokenAddress || tokenAddress === zeroAddress
                        ? "Waiting for token address..."
                        : !ticker
                          ? "Waiting for token data..."
                          : "Loading chart..."}
                    </div>
                  </div>
                )}
              </div>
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
                            <span>{holder.TokenHolderAddress}</span>
                            <span className="text-[#FFFFFF50]">
                              {formatEther(holder.TokenHolderQuantity)}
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
                          disabled={
                            offset * (page + 1) > holderCount || holderLoading
                          }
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
                  modelData={modelData}
                  tokenAddress={tokenAddress}
                />
              </div>
            </div>

            {/* Token Data Box */}
            <TokenDataBox tokenDetail={tokenDetail} holderCount={holderCount} />

            {/* Developer Box */}
            <DeveloperBox modelData={modelData} tokenAddress={tokenAddress} />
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

const SwapInterface: React.FC<SwapInterfaceProps> = ({
  modelData,
  tokenAddress,
}) => {
  const { address: userAddress, isConnected } = useAccount();
  const [tokenPrices, setTokenPrices] = useState<Record<string, number>>({
    PACA: 0,
    USDC: 1,
    WETH: 0,
  });

  // Fetch token prices on mount
  useEffect(() => {
    const fetchTokenPrices = async () => {
      try {
        const response = await fetch(`${ENVS.API_URL}/tokens`);
        if (response.ok) {
          const tokenData = await response.json();

          // Find PACA token
          const pacaToken = tokenData.find(
            (token: any) =>
              token.contractAddress.toLowerCase() ===
              ENVS.PACAAI_CONTRACT_ADDRESS.toLowerCase()
          );
          if (pacaToken) {
            setTokenPrices((prev) => ({
              ...prev,
              PACA: parseFloat(pacaToken.priceInUSD),
            }));
          }

          // Find WETH token
          const wethToken = tokenData.find(
            (token: any) =>
              token.contractAddress.toLowerCase() ===
              ENVS.WETH_CONTRACT_ADDRESS.toLowerCase()
          );
          if (wethToken) {
            setTokenPrices((prev) => ({
              ...prev,
              WETH: parseFloat(wethToken.priceInUSD),
            }));
          }

          // USDC price remains 1
          setTokenPrices((prev) => ({
            ...prev,
            USDC: 1,
          }));
        }
      } catch (error) {
        console.error("Error fetching token prices:", error);
      }
    };

    fetchTokenPrices();
  }, []);

  // State declarations
  const [selectedToken, setSelectedToken] = useState<Token>("PACA");
  const [fromAmount, setFromAmount] = useState("");
  const [toAmount, setToAmount] = useState("");
  const [isBuyMode, setIsBuyMode] = useState(true);
  const [showTokenDropdown, setShowTokenDropdown] = useState(false);
  const [usdEquivalent, setUsdEquivalent] = useState("0.00");

  // Get token balances
  const { data: modelTokenBalance } = useBalance(
    userAddress && tokenAddress
      ? {
          address: userAddress,
          token: tokenAddress as Address,
        }
      : undefined
  );

  const { data: pacaBalance } = useBalance(
    userAddress
      ? {
          address: userAddress,
          token: ENVS.PACAAI_CONTRACT_ADDRESS as Address,
        }
      : undefined
  );

  const { data: usdcBalance } = useBalance(
    userAddress
      ? {
          address: userAddress,
          token: ENVS.USDC_CONTRACT_ADDRESS as Address,
        }
      : undefined
  );

  const { data: wethBalance } = useBalance(
    userAddress
      ? {
          address: userAddress,
          token: ENVS.WETH_CONTRACT_ADDRESS as Address,
        }
      : undefined
  );

  const tokens: TokenDetails = {
    PACA: {
      icon: "/alpaca.png",
      price: tokenPrices.PACA,
      decimals: 18,
      address: ENVS.PACAAI_CONTRACT_ADDRESS as Address,
      balance: pacaBalance?.formatted || "0",
    },
    USDC: {
      icon: "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48/logo.png",
      price: tokenPrices.USDC,
      decimals: 6,
      address: ENVS.USDC_CONTRACT_ADDRESS as Address,
      balance: usdcBalance?.formatted || "0",
    },
    WETH: {
      icon: "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2/logo.png",
      price: tokenPrices.WETH,
      decimals: 18,
      address: ENVS.WETH_CONTRACT_ADDRESS as Address,
      balance: wethBalance?.formatted || "0",
    },
  };

  // Calculate output amount when input changes
  const calculateOutputAmount = useCallback(
    async (inputAmount: string) => {
      if (!inputAmount || !isConnected || !tokenAddress) {
        console.log("Early return:", {
          inputAmount,
          isConnected,
          tokenAddress,
        });
        setToAmount("0");
        return;
      }

      try {
        const amountIn = parseEther(inputAmount);
        const token = isBuyMode ? tokenAddress : tokens[selectedToken].address;
        const assetToken_ = isBuyMode
          ? tokens[selectedToken].address
          : tokenAddress;

        console.log("Calculating output:", {
          token,
          assetToken_,
          amountIn: formatEther(amountIn),
        });

        const amountOut = (await readContract(config, {
          address: ENVS.ROUTER_CONTRACT_ADDRESS as Address,
          abi: FRouter.abi as Abi,
          functionName: "getAmountsOut",
          args: [token, assetToken_, amountIn],
        })) as bigint;

        console.log("Amount out:", formatEther(amountOut));
        setToAmount(formatEther(amountOut));
      } catch (error) {
        console.error("Error calculating output amount:", error);
        setToAmount("0");
      }
    },
    [isBuyMode, selectedToken, tokenAddress, isConnected, tokens]
  );

  // Calculate USD value
  const calculateUsdValue = useCallback(
    async (amount: string, token: Token) => {
      if (!amount || isNaN(Number(amount))) return "0.00";
      try {
        const amountIn = parseEther(amount);
        const amountOut = (await readContract(config, {
          address: ENVS.ROUTER_CONTRACT_ADDRESS as Address,
          abi: FRouter.abi as Abi,
          functionName: "getAmountsOut",
          args: [
            tokens[token].address,
            ENVS.USDC_CONTRACT_ADDRESS as Address,
            amountIn,
          ],
        })) as bigint;

        return formatUnits(amountOut, 6); // USDC has 6 decimals
      } catch (error) {
        console.error("Error calculating USD value:", error);
        return "0.00";
      }
    },
    [tokens]
  );

  // Handle max button click
  const handleMaxClick = useCallback(() => {
    const maxAmount = isBuyMode
      ? tokens[selectedToken].balance
      : modelTokenBalance?.formatted || "0";
    setFromAmount(maxAmount);
    calculateOutputAmount(maxAmount);
  }, [
    isBuyMode,
    selectedToken,
    modelTokenBalance,
    tokens,
    calculateOutputAmount,
  ]);

  // Validate amount
  const validateAmount = useCallback(
    (value: string) => {
      const numValue = Number(value);
      const maxBalance = isBuyMode
        ? Number(tokens[selectedToken].balance)
        : Number(modelTokenBalance?.formatted || "0");
      return !isNaN(numValue) && numValue <= maxBalance && numValue > 0;
    },
    [tokens, selectedToken, isBuyMode, modelTokenBalance]
  );

  // Handle swap execution
  const handleSwap = useCallback(async () => {
    if (!isConnected || !fromAmount || !tokenAddress) return;

    try {
      const amountIn = parseEther(fromAmount);

      if (isBuyMode) {
        // Approve selected token first
        const approveTx = await writeContract(config, {
          address: tokens[selectedToken].address,
          abi: FERC20.abi as Abi,
          functionName: "approve",
          args: [ENVS.ROUTER_CONTRACT_ADDRESS, amountIn],
        });

        await publicClient.waitForTransactionReceipt({ hash: approveTx });

        // Execute buy
        await writeContract(config, {
          address: ENVS.BONDING_CONTRACT_ADDRESS as Address,
          abi: Bonding.abi as Abi,
          functionName: "buy",
          args: [amountIn, tokenAddress as Address],
        });
      } else {
        // Approve model token first
        const approveTx = await writeContract(config, {
          address: tokenAddress as Address,
          abi: FERC20.abi as Abi,
          functionName: "approve",
          args: [ENVS.ROUTER_CONTRACT_ADDRESS, amountIn],
        });

        await publicClient.waitForTransactionReceipt({ hash: approveTx });

        // Execute sell
        await writeContract(config, {
          address: ENVS.BONDING_CONTRACT_ADDRESS as Address,
          abi: Bonding.abi as Abi,
          functionName: "sell",
          args: [amountIn, tokenAddress as Address],
        });
      }
    } catch (error) {
      console.error("Swap error:", error);
    }
  }, [isBuyMode, fromAmount, selectedToken, tokenAddress, isConnected, tokens]);

  // Update USD value when amount changes
  useEffect(() => {
    let isMounted = true;
    const updateUsdValue = async () => {
      const usdValue = await calculateUsdValue(fromAmount, selectedToken);
      if (isMounted) {
        setUsdEquivalent(usdValue);
      }
    };
    updateUsdValue();
    return () => {
      isMounted = false;
    };
  }, [fromAmount, selectedToken, calculateUsdValue]);

  // Update output amount when mode changes
  useEffect(() => {
    if (fromAmount) {
      calculateOutputAmount(fromAmount);
    }
  }, [isBuyMode, calculateOutputAmount, fromAmount]);

  return (
    <div className="flex flex-col w-full gap-4">
      {/* From Token */}
      <div className="flex flex-col w-full gap-3 bg-[#151515] rounded-xl p-4">
        <div className="flex items-center gap-2">
          <span className="text-[#666666] text-sm">From</span>
          <img src="/base-logo.svg" alt="Base" className="w-4 h-4" />
          <span className="text-[#666666] text-sm">Base</span>
        </div>

        <div className="flex justify-between items-center">
          {isBuyMode ? (
            <div className="relative">
              <div
                className="flex items-center gap-2 cursor-pointer hover:bg-[#252525] p-2 rounded-lg"
                onClick={() => setShowTokenDropdown(!showTokenDropdown)}
              >
                <img
                  src={tokens[selectedToken].icon}
                  className="w-8 h-8 rounded-full"
                  alt={selectedToken}
                />
                <span className="text-white text-lg font-medium">
                  {selectedToken}
                </span>
                <svg
                  width="10"
                  height="6"
                  viewBox="0 0 10 6"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="opacity-50"
                >
                  <path
                    d="M1 1L5 5L9 1"
                    stroke="white"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              {showTokenDropdown && (
                <>
                  <div
                    className="fixed inset-0 bg-black/50 z-[100]"
                    onClick={() => setShowTokenDropdown(false)}
                  />
                  <div
                    className="absolute top-full left-0 mt-2 w-48 bg-[#151515] border border-[#333333] rounded-xl shadow-lg z-[101]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {(Object.keys(tokens) as Token[]).map((token) => (
                      <div
                        key={token}
                        className="flex items-center gap-2 p-3 hover:bg-[#252525] cursor-pointer first:rounded-t-xl last:rounded-b-xl"
                        onClick={() => {
                          setSelectedToken(token);
                          setShowTokenDropdown(false);
                          setFromAmount("");
                          setToAmount("");
                        }}
                      >
                        <img
                          src={tokens[token].icon}
                          className="w-8 h-8 rounded-full"
                          alt={token}
                        />
                        <span className="text-white text-lg">{token}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <img
                src={modelData.authorData.avatarUrl}
                className="w-8 h-8 rounded-full"
                alt="Token"
              />
              <span className="text-white text-lg font-medium">
                {modelData.id}
              </span>
            </div>
          )}
          <input
            type="number"
            placeholder="0"
            className="bg-transparent text-white text-2xl text-right w-[120px] focus:outline-none"
            value={fromAmount}
            onChange={(e) => {
              const value = e.target.value;
              if (validateAmount(value)) {
                setFromAmount(value);
                calculateOutputAmount(value);
              }
            }}
          />
        </div>

        <div className="flex justify-between items-center">
          <span className="text-[#666666] text-sm">
            {formatBalance(
              isBuyMode
                ? tokens[selectedToken].balance
                : modelTokenBalance?.formatted || "0",
              selectedToken
            )}
          </span>
          <div className="flex items-center gap-2">
            <div
              className={`rounded-[8px] bg-custom-gradient cursor-pointer p-[1px] inline-block w-auto`}
              onClick={handleMaxClick}
              role="button"
            >
              <div
                className={`rounded-[8px] backdrop-blur-[42%] bg-cover p-[1px] bg-[#151515] w-auto`}
              >
                <div className="flex flex-col items-center justify-center bg-contain bg-no-repeat bg-center rounded-[8px] backdrop-blur-[3px] w-auto">
                  <div className="w-auto px-[3px] py-[2px] sm:px-4 md:px-[8px] text-white whitespace-nowrap text-[10px] md:text-[14px]">
                    MAX
                  </div>
                </div>
              </div>
            </div>
            <span className="text-[#666666] text-sm">
              ≈ ${Number(usdEquivalent).toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Swap Icon */}
      <div
        className="relative h-10 w-full flex items-center justify-center cursor-pointer"
        onClick={() => {
          setIsBuyMode(!isBuyMode);
          if (fromAmount) {
            calculateOutputAmount(fromAmount);
          }
        }}
      >
        <div className="absolute bg-[#0D0D0D] p-2 rounded-full">
          <div className="bg-[#151515] p-2 rounded-full border border-[#333333] hover:bg-[#252525]">
            <img src="/swap.svg" alt="Swap" className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* To Token */}
      <div className="flex flex-col w-full gap-3 bg-[#151515] rounded-xl p-4">
        <div className="flex items-center gap-2">
          <span className="text-[#666666] text-sm">To</span>
          <img src="/base-logo.svg" alt="Base" className="w-4 h-4" />
          <span className="text-[#666666] text-sm">Base</span>
        </div>

        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <img
              src={
                !isBuyMode
                  ? tokens[selectedToken].icon
                  : modelData.authorData.avatarUrl
              }
              className="w-8 h-8 rounded-full"
              alt="Token"
            />
            <span className="text-white text-lg font-medium">
              {!isBuyMode ? selectedToken : modelData.id}
            </span>
          </div>
          <input
            type="number"
            placeholder="0"
            className="bg-transparent text-white text-2xl text-right w-[120px] focus:outline-none"
            value={toAmount}
            disabled
          />
        </div>

        <div className="flex justify-end">
          <span className="text-[#666666] text-sm">
            ≈ ${(Number(toAmount) * tokens[selectedToken].price).toFixed(2)}
          </span>
        </div>
      </div>

      {/* Swap Button */}
      {isConnected ? (
        <PrimaryButton name={isBuyMode ? "Buy" : "Sell"} onClick={handleSwap} />
      ) : (
        <div
          className="w-full bg-gradient-to-r from-[#FF6B6B] to-[#6FCFB2] p-[1px] rounded-xl"
          style={{
            backgroundImage:
              "linear-gradient(93.06deg, rgb(255, 107, 107) 2.66%, rgb(111, 207, 178) 98.99%)",
          }}
        >
          <button className="w-full h-14 rounded-xl font-medium text-lg bg-[#151515] text-white hover:bg-opacity-90 transition-all">
            Connect Wallet
          </button>
        </div>
      )}
    </div>
  );
};

const TokenDataBox = ({ tokenDetail, holderCount }: any) => (
  <div className="flex flex-col w-full bg-[#ffffff]/[0.06] backdrop-blur-[12px] p-4 gap-4">
    <span className="text-[#FFFFFF] font-bold text-xl">Token Data</span>

    <div className="grid grid-cols-3 gap-6 bg-[#151515] p-4 rounded-lg border border-[#FFFFFF20]">
      {/* First Row */}
      <TokenMetric
        label="Price"
        value={tokenDetail?.Price ? formatTokenPrice(tokenDetail.Price) : "$0"}
      />
      <TokenMetric
        label="Market Cap"
        value={
          tokenDetail?.MarketCap && !isNaN(tokenDetail.MarketCap)
            ? formatMarketCap(tokenDetail.MarketCap)
            : "$0"
        }
      />
      <TokenMetric
        label="24h Chg"
        value={`${(tokenDetail?.hrChg24 || 0).toFixed(2)}%`}
        isPositive={tokenDetail?.hrChg24 >= 0}
      />

      {/* Second Row */}
      <TokenMetric
        label="TVL"
        value={
          tokenDetail?.TVL && !isNaN(tokenDetail.TVL)
            ? formatCurrency(tokenDetail.TVL)
            : "$0"
        }
      />
      <TokenMetric
        label="Volume"
        value={
          tokenDetail?.Volume && !isNaN(tokenDetail.Volume)
            ? formatCurrency(tokenDetail.Volume)
            : "$0"
        }
      />
      <TokenMetric
        label="Holders"
        value={
          tokenDetail?.Holders?.toLocaleString("en-US") ||
          holderCount?.toLocaleString("en-US") ||
          "0"
        }
      />
    </div>
  </div>
);

const TokenMetric = ({ label, value, isPositive }: any) => (
  <div className="flex flex-col items-start gap-1">
    <span className="text-[#FFFFFF50] text-sm font-medium">{label}</span>
    <span
      className={`text-base font-semibold ${
        label === "24h Chg"
          ? isPositive
            ? "text-[#6FCFB2]"
            : "text-[#FF6B6B]"
          : "text-white"
      }`}
    >
      {value}
    </span>
  </div>
);

const DeveloperBox = ({ modelData, tokenAddress }: any) => (
  <div className="flex flex-col w-full p-4 gap-3 justify-between items-center border-[#fff] border-opacity-20 rounded-[8px] border">
    <span className="text-[#FFFFFF] font-bold text-lg md:text-xl">
      Developer
    </span>
    <div className="flex flex-col border bg-[#151515] border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] w-full p-4">
      <div className="flex flex-row items-center justify-start gap-2">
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
      </div>

      <div className="flex flex-row w-full items-center justify-start gap-2 mt-4">
        <a
          href={`https://sepolia.basescan.org/address/${tokenAddress}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#FFFFFF50] text-xs md:text-sm border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2 hover:bg-white/10"
        >
          BaseScan
        </a>
        {/* <a
          href={`/user/${modelData.id}`}
          rel="noopener noreferrer"
          className="text-[#FFFFFF50] text-xs md:text-sm border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2 hover:bg-white/10"
        >
          View Profile
        </a> */}
        <a
          href={`/developers/${modelData.id}`}
          rel="noopener noreferrer"
          className="text-[#FFFFFF50] text-xs md:text-sm border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-2 hover:bg-white/10"
        >
          Company
        </a>
      </div>
    </div>
  </div>
);

const formatBalance = (balance: string, token: Token) => {
  const num = parseFloat(balance);
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1)}M ${token}`;
  } else if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1)}K ${token}`;
  }
  return `${num.toFixed(1)} ${token}`;
};
