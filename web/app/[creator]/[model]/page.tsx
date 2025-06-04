"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import dynamic from "next/dynamic";
import PrimaryButton from "@/components/PrimaryButton";
import SecondaryButton from "@/components/SecondaryButton";
import Navbar from "@/components/ui/Navbar";
import Footer from "@/components/ui/Footer";
import { DataTable } from "@/components/data-table";
import { HowWorksPopup } from "@/components/Popup/HowWorksPopup";
import Spline from "@splinetool/react-spline";

import { writeContract, readContract } from "@wagmi/core";
import { config, publicClient } from "@/app/client-layout";
import FERC20 from "@/abi/FERC20.json";
import Bonding from "@/abi/Bonding.json";
import PacaAI from "@/abi/PacaAI.json";
import FRouter from "@/abi/FRouter.json";
import FFactory from "@/abi/FFactory.json";
import { abi as uniswapRouterAbi } from "@uniswap/v2-periphery/build/IUniswapV2Router02.json";

import { ENVS } from "@/configuration";
import { Abi, type Address, formatEther, parseEther, zeroAddress } from "viem";
import { toBigInt } from "ethers";

import { IModel } from "@/lib/interface";
import axios from "axios";
import { useAccount } from "wagmi";
import { formatUnits } from "viem";
import toast, { Toaster } from "react-hot-toast";
import { useMediaQuery } from "react-responsive";
import { useRouter } from "next/navigation";
import { debounce } from "lodash";

type TokenDetail = {
  Price: number;
  priceInPaca: number;
  MarketCap: number;
  hrChg24: number;
  TVL: number;
  Volume: number;
  Holders: number;
  TotalSupply?: string;
  CirculatingSupply?: string;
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
  agentTokenAddress: string | null;
  isGraduated: boolean;
  tokenBalances: Record<string, string>;
  setTokenBalances: React.Dispatch<
    React.SetStateAction<Record<string, string>>
  >;
  usdEquivalent: string;
  setUsdEquivalent: React.Dispatch<React.SetStateAction<string>>;
  outputUsdEquivalent: string;
  setOutputUsdEquivalent: React.Dispatch<React.SetStateAction<string>>;
  tokenDetail: TokenDetail | undefined;
  ticker: string | null;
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

// Update debounce utility to be more stable
const useDebounce = (callback: Function, delay: number) => {
  const timeoutRef = useRef<NodeJS.Timeout>();

  return useCallback(
    (...args: any[]) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        callback(...args);
      }, delay);
    },
    [callback, delay]
  );
};

// Add cache utilities at the top level
const createCache = () => {
  const cache: { [key: string]: { value: any; timestamp: number } } = {};
  const CACHE_DURATION = 5000; // 5 seconds

  return {
    get: (key: string) => {
      const item = cache[key];
      if (!item) return null;
      if (Date.now() - item.timestamp > CACHE_DURATION) {
        delete cache[key];
        return null;
      }
      return item.value;
    },
    set: (key: string, value: any) => {
      cache[key] = { value, timestamp: Date.now() };
    },
  };
};

const usdCache = createCache();
const outputCache = createCache();

// Add custom hook for price history updates
const usePriceHistoryUpdate = (tokenAddress: string | null) => {
  const [isUpdating, setIsUpdating] = useState(false);

  const updatePriceHistory = useCallback(async () => {
    if (!tokenAddress || tokenAddress === zeroAddress) return;
    setIsUpdating(true);
    try {
      const now = Math.floor(Date.now() / 1000);
      const oneDayAgo = now - 24 * 60 * 60;
      // Schedule the update
      await fetch(
        `${ENVS.API_URL}/api/price-history/schedule/${tokenAddress}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            from: oneDayAgo,
            to: now,
            resolutions: ["60"],
          }),
        }
      );
      // Poll for update completion (max 10 attempts, 2s apart)
      let attempts = 0;
      let updated = false;
      while (attempts < 10 && !updated) {
        await new Promise((res) => setTimeout(res, 2000));
        const resp = await fetch(
          `${ENVS.API_URL}/udf/history?tokenAddress=${tokenAddress}&resolution=60&from=${oneDayAgo}&to=${now}`
        );
        if (resp.ok) {
          const data = await resp.json();
          if (data && data.t && data.t.length > 0) {
            updated = true;
          }
        }
        attempts++;
      }
    } catch (error) {
      console.error("Error updating price history:", error);
    } finally {
      setIsUpdating(false);
    }
  }, [tokenAddress]);

  return { updatePriceHistory, isUpdating };
};

export default function CreatorModelPage({
  params: { creator, model },
}: {
  params: { creator: string; model: string };
}) {
  const router = useRouter();
  const { address: userAddress } = useAccount();
  const offset = 20;
  const [error, setError] = useState<string | null>(null);
  const [tokenAddress, setTokenAddress] = useState<string>(zeroAddress);
  const [agentTokenAddress, setAgentTokenAddress] =
    useState<string>(zeroAddress);
  const [isGraduated, setIsGraduated] = useState<boolean>(false);
  const [ticker, setTicker] = useState<string | null>(null);
  const [tokenName, setTokenName] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<
    "biography" | "transactions" | "holders" | "models"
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
  const [usdEquivalent, setUsdEquivalent] = useState("0.00");
  const [outputUsdEquivalent, setOutputUsdEquivalent] = useState("0.00");
  const [tokenBalances, setTokenBalances] = useState<Record<string, string>>({
    PACA: "0",
    USDC: "0",
    WETH: "0",
    model: "0",
  });
  const [isHowWorksOpen, setIsHowWorksOpen] = useState(false);

  // Responsive breakpoints
  const isMobile = useMediaQuery({ maxWidth: 767 });
  const isTablet = useMediaQuery({ minWidth: 768, maxWidth: 1023 });
  const isDesktop = useMediaQuery({ minWidth: 1024 });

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

  // Get token details from model name
  const getTokenDetails = async () => {
    try {
      const response = await axios.get(
        `${ENVS.API_URL}/tokens/tokenDetails/${creator}/${model}`
      );
      const matchingToken = response.data;

      if (matchingToken) {
        // Set the token address
        setTokenAddress(matchingToken.contractAddress);
        setAgentTokenAddress(matchingToken.AgentToken);
        setIsGraduated(matchingToken.isGraduated);

        console.log("Found matching token data:", matchingToken);
        // Use symbol or id for ticker, with fallback to model name
        const tickerValue = matchingToken.symbol || matchingToken.id || model;
        setTicker(tickerValue);
        // Use name or id for token name, with fallback to model name
        const nameValue = matchingToken.name || matchingToken.id || model;
        setTokenName(nameValue);
        console.log("Set token metadata:", {
          ticker: tickerValue,
          name: nameValue,
        });
      } else {
        // Fallback to model name if no matching token found
        console.log("No matching token found, using fallback values");
        setTicker(model);
        setTokenName(model);
      }
    } catch (err) {
      console.error("🚨 Failed to resolve token address:", err);
      // Fallback to model name in case of error
      setTicker(model);
      setTokenName(model);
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
      const modelId = `${creator}/${model}`;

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
                TotalSupply: matchingToken.TotalSupply,
                CirculatingSupply: matchingToken.CirculatingSupply,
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
    getTokenDetails();
  }, [creator, model]);

  useEffect(() => {
    if (tokenAddress !== zeroAddress) {
      fetchData();

      // Add back token balance fetching
      const fetchTokenBalances = async () => {
        if (!userAddress) return;

        try {
          // Get balances for all tokens through API
          const fetchBalance = async (
            tokenAddr: string,
            retries = 3
          ): Promise<string> => {
            for (let attempt = 0; attempt < retries; attempt++) {
              try {
                const response = await fetch(
                  `/api/token-balance?tokenAddress=${tokenAddr}&userAddress=${userAddress}`
                );
                if (response.status === 429) {
                  // Rate limited, retry after delay
                  await new Promise((res) =>
                    setTimeout(res, 500 * (attempt + 1))
                  );
                  continue;
                }
                if (!response.ok) {
                  console.error(
                    `Error fetching balance for ${tokenAddr}:`,
                    await response.text()
                  );
                  return "0";
                }
                const data = await response.json();
                return formatUnits(data.value, data.decimals);
              } catch (err) {
                // Network or other error, retry
                if (attempt < retries - 1) {
                  await new Promise((res) =>
                    setTimeout(res, 500 * (attempt + 1))
                  );
                } else {
                  console.error(
                    `Failed to fetch balance for ${tokenAddr} after retries:`,
                    err
                  );
                  return "0";
                }
              }
            }
            return "0";
          };

          // Fetch all balances in parallel
          const [pacaBalance, usdcBalance, wethBalance, modelBalance] =
            await Promise.all([
              fetchBalance(ENVS.PACAAI_CONTRACT_ADDRESS),
              fetchBalance(ENVS.USDC_CONTRACT_ADDRESS),
              fetchBalance(ENVS.WETH_CONTRACT_ADDRESS),
              tokenAddress && tokenAddress !== zeroAddress
                ? fetchBalance(tokenAddress)
                : "0",
            ]);

          // Update balances
          setTokenBalances({
            PACA: pacaBalance,
            USDC: usdcBalance,
            WETH: wethBalance,
            model: modelBalance,
          });
        } catch (error) {
          console.error("Error fetching token balances:", error);
        }
      };

      if (userAddress) {
        fetchTokenBalances();
      }
    }
  }, [tokenAddress, userAddress]);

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

  // Fetch initial exchange rates
  const [exchangeRates, setExchangeRates] = useState<Record<string, number>>({
    PACA: 0.0011, // Fixed PACA price
    USDC: 1, // USDC is always 1:1
    MODEL: 0, // Will be calculated
    WETH: 0, // Will be calculated
  });

  useEffect(() => {
    if (tokenDetail?.Price) {
      setExchangeRates((prev) => ({
        ...prev,
        MODEL: tokenDetail.Price,
      }));
    }
  }, [tokenDetail]);

  const { updatePriceHistory, isUpdating } =
    usePriceHistoryUpdate(tokenAddress);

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
    <main
      className="flex min-h-screen flex-col items-center justify-center"
      style={{ zoom: 0.8 }}
    >
      {/* 3D Background */}
      <div className="absolute inset-0 z-0" style={{ pointerEvents: "none" }}>
        <Spline scene="https://prod.spline.design/lNb0tvYWsjwHIllK/scene.splinecode" />
      </div>
      <Navbar />
      {/* Main Content Container */}
      <div
        className={`text-[#fff] font-Ubuntu items-center justify-items-center min-h-screen p-4 md:p-8 ${
          isMobile ? "mx-auto w-[100%] overflow-hidden " : "mx-auto w-full"
        }`}
      >
        {/* Content Grid */}
        <div
          className={`flex flex-col lg:flex-row gap-4 w-full max-w-full ${
            isMobile ? "mt-32 px-4 " : "mt-40"
          }`}
        >
          {/* Left Column */}
          <div className="flex flex-col gap-4 border-[#fff] p-4 border-opacity-20 border rounded-[8px] w-full lg:w-9/12 bg-[#ffffff]/[0.06] backdrop-blur-[12px]">
            {/* Header Section - Responsive Layout */}
            <div className="flex flex-col w-full bg-[#151515] p-4 rounded-lg">
              <div className="flex flex-col md:flex-row items-stretch justify-between gap-4">
                {/* Left side with image and info */}
                <div className="flex flex-col md:flex-row gap-4 md:gap-6">
                  {/* Image Column */}
                  <div className="flex justify-center md:justify-start">
                    <img
                      src={
                        modelData?.authorData?.avatarUrl ||
                        "/default-avatar.png"
                      }
                      className={`${isMobile ? "w-[128px] h-[128px]" : "w-[80px] h-[80px] md:w-[96px] md:h-[96px]"} rounded-full bg-white`}
                      alt={modelData?.id || "Model"}
                    />
                  </div>

                  {/* Info Column */}
                  <div className="flex flex-col items-center md:items-start">
                    <div className="flex flex-col items-center md:items-start">
                      <div className="flex flex-col md:flex-row items-center gap-2">
                        <span className="text-xl md:text-2xl font-bold text-center md:text-left">
                          {modelData?.id || "Unknown Model"}
                        </span>
                        <span className="text-[#FFFFFF80] text-xl md:text-2xl">
                          ${ticker}
                        </span>
                      </div>
                      <div className="flex flex-wrap justify-center md:justify-start items-center gap-2 mt-2">
                        <div className="flex items-center gap-2 text-xs md:text-[14px] font-regular text-[#fff] bg-[#252525] rounded-md px-2 py-1 md:px-3 md:py-1.5">
                          <span className="truncate max-w-[80px] md:max-w-[120px]">
                            {(
                              (isGraduated
                                ? agentTokenAddress
                                : tokenAddress) as string
                            )?.slice(0, 6)}
                            ...
                            {(
                              (isGraduated
                                ? agentTokenAddress
                                : tokenAddress) as string
                            )?.slice(-4)}
                          </span>
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              navigator.clipboard.writeText(
                                (isGraduated
                                  ? agentTokenAddress
                                  : tokenAddress) as string
                              );
                              toast.success("Copied Token Address", {
                                style: { background: "#22c55e", color: "#fff" },
                                duration: 3000,
                              });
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
                        <div>
                          <a
                            href={`https://huggingface.co/${creator}/${model}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="opacity-50 hover:opacity-100 transition-opacity"
                          >
                            <img
                              src="/huggingface.svg"
                              alt="Hugging Face"
                              className="w-4 h-4 md:w-5 md:h-5"
                            />
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar - Responsive */}
                    <div className="flex flex-col w-full mt-4">
                      <div className="flex items-center gap-2 w-full">
                        {(() => {
                          // Round down to 2 decimals, clamp to 100
                          const raw = singularityProgressBarValue;
                          const floored = Math.floor(raw * 100) / 100;
                          const display = Math.min(floored, 100);
                          return (
                            <>
                              <span className="text-xs md:text-sm text-[#666666]">
                                {display}%
                              </span>
                              <div className="flex-grow bg-[#484848] h-2 rounded-full">
                                <div
                                  className="bg-[#019701] h-2 rounded-full"
                                  style={{ width: `${display}%` }}
                                />
                              </div>
                              <span className="text-xs md:text-sm text-[#666666]">
                                100%
                              </span>
                              <div className="flex items-center gap-1 md:gap-2">
                                <svg
                                  width="16"
                                  height="16"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  xmlns="http://www.w3.org/2000/svg"
                                >
                                  <path
                                    d="M10 17L6 13L7.41 11.59L10 14.17L16.59 7.58L18 9M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1Z"
                                    fill={
                                      display >= 100 ? "#019701" : "#666666"
                                    }
                                  />
                                </svg>
                                <div className="relative group">
                                  <svg
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    xmlns="http://www.w3.org/2000/svg"
                                    className="cursor-pointer"
                                  >
                                    <circle
                                      cx="12"
                                      cy="12"
                                      r="10"
                                      fill="#484848"
                                    />
                                    <text
                                      x="12"
                                      y="16"
                                      textAnchor="middle"
                                      fontSize="12"
                                      fill="#fff"
                                    >
                                      i
                                    </text>
                                  </svg>
                                  <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-64 bg-[#222] text-white text-xs rounded-lg shadow-lg p-3 z-50 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-opacity duration-200 border border-[#484848]">
                                    Once a model reaches 100% by raising enough
                                    PACA, it will have a Liquidity Pool created
                                    automatically on Uniswap, the Model creator
                                    will also be refunded their holding fee at
                                    this point
                                  </div>
                                </div>
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right side - Prices - Stack on mobile */}
                <div className="flex flex-col md:flex-row items-center justify-center gap-2 md:gap-6 mt-4 md:mt-0">
                  <div className="bg-[#151515] border border-[#333333] rounded-xl px-4 py-3 md:px-6 md:py-5 w-full md:min-w-[180px] lg:min-w-[220px] flex flex-col justify-center">
                    <div className="text-[#999999] text-sm md:text-lg">
                      Price PACA
                    </div>
                    <div className="text-xl md:text-2xl lg:text-3xl font-semibold mt-1">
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
                  <div className="bg-[#151515] border border-[#333333] rounded-xl px-4 py-3 md:px-6 md:py-5 w-full md:min-w-[180px] lg:min-w-[220px] flex flex-col justify-center">
                    <div className="text-[#999999] text-sm md:text-lg">
                      Price USD
                    </div>
                    <div className="text-xl md:text-2xl lg:text-3xl font-semibold mt-1">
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
                style={{ height: isMobile ? "400px" : "600px" }}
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
              {/* Mobile layout - 2 columns */}
              <div className="grid grid-cols-2 gap-4 w-full md:hidden">
                <div className="flex flex-col gap-2">
                  <MetricItem
                    label="Downloads"
                    value={modelData?.downloads?.toLocaleString() || "0"}
                    mobile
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
                    mobile
                  />
                  <MetricItem
                    label="Likes"
                    value={modelData?.likes?.toLocaleString() || "0"}
                    mobile
                  />
                  <MetricItem
                    label="Author"
                    value={modelData?.author || "Unknown"}
                    mobile
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <MetricItem
                    label="Id"
                    value={modelData?.id || "Unknown"}
                    mobile
                  />
                  <MetricItem
                    label="Pipeline Tag"
                    value={modelData?.pipeline_tag || "N/A"}
                    mobile
                  />
                  <MetricItem
                    label="Private"
                    value={modelData?.private ? "Yes" : "No"}
                    mobile
                  />
                </div>
              </div>

              {/* Desktop layout - single row */}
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
              <div className="flex flex-row gap-2 md:gap-4 overflow-x-auto pb-2">
                {[
                  { id: "biography", label: "Biography" },
                  { id: "transactions", label: "Transactions" },
                  { id: "holders", label: `Holders (${holderCount})` },
                  { id: "models", label: "Models" },
                ].map((tab) =>
                  tab.id === activeSection ? (
                    <PrimaryButton
                      key={tab.id}
                      name={tab.label}
                      className={isMobile ? "text-sm py-1.5 px-3" : ""}
                    />
                  ) : (
                    <SecondaryButton
                      key={tab.id}
                      onClick={() =>
                        setActiveSection(
                          tab.id as
                            | "biography"
                            | "transactions"
                            | "holders"
                            | "models"
                        )
                      }
                      name={tab.label}
                      className={isMobile ? "text-sm py-1.5 px-3" : ""}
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
                            <span className="text-sm md:text-base truncate max-w-[120px] md:max-w-none">
                              {holder.TokenHolderAddress}
                            </span>
                            <span className="text-[#FFFFFF50] text-sm md:text-base">
                              {formatEther(holder.TokenHolderQuantity)}
                            </span>
                          </div>
                        ))
                      )}

                      <div className="flex justify-between items-center mt-4">
                        <button
                          onClick={goToPreviousPage}
                          disabled={page === 1 || holderLoading}
                          className="px-3 py-1 md:px-4 md:py-2 bg-blue-500 text-white rounded disabled:opacity-50 text-sm md:text-base"
                        >
                          Previous
                        </button>
                        <span className="text-sm md:text-base">
                          Page {page}
                        </span>
                        <button
                          onClick={goToNextPage}
                          disabled={
                            offset * (page + 1) > holderCount || holderLoading
                          }
                          className="px-3 py-1 md:px-4 md:py-2 bg-blue-500 text-white rounded disabled:opacity-50 text-sm md:text-base"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                {activeSection === "models" && <DataTable />}
                {activeSection === "transactions" && (
                  <div className="flex items-center justify-center h-40">
                    <span className="text-[#FFFFFF] text-xl font-medium">
                      Coming Soon
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Swap Section - Full width on mobile, fixed width on desktop */}
          <div className="flex flex-col gap-4 w-full lg:w-3/12">
            {/* Swap Box */}
            <div
              className="flex flex-col w-full"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "2px solid #484848",
                borderRadius: "8px",
                padding: isMobile ? "20px" : "30px",
                gap: "20px",
                backdropFilter: "blur(12px)",
                WebkitBackdropFilter: "blur(12px)",
              }}
            >
              <span className="text-[#FFFFFF] font-bold text-2xl md:text-3xl text-center w-full block">
                Swap
              </span>
              <div className="flex flex-col w-full items-center justify-between border-t border-[#FFFFFF50] border-opacity-20 rounded-[8px] gap-4 p-4">
                {/* Swap Interface */}
                <SwapInterface
                  modelData={modelData}
                  tokenAddress={tokenAddress}
                  agentTokenAddress={agentTokenAddress}
                  isGraduated={isGraduated}
                  tokenBalances={tokenBalances}
                  setTokenBalances={setTokenBalances}
                  usdEquivalent={usdEquivalent}
                  setUsdEquivalent={setUsdEquivalent}
                  outputUsdEquivalent={outputUsdEquivalent}
                  setOutputUsdEquivalent={setOutputUsdEquivalent}
                  tokenDetail={tokenDetail}
                  ticker={ticker}
                />
              </div>
            </div>

            {/* Token Data Box */}
            <TokenDataBox
              tokenDetail={tokenDetail}
              holderCount={holderCount}
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "2px solid #484848",
                borderRadius: "8px",
                padding: isMobile ? "20px" : "30px",
                gap: "20px",
                backdropFilter: "blur(12px)",
                WebkitBackdropFilter: "blur(12px)",
              }}
            />

            {/* Developer Box */}
            <DeveloperBox
              modelData={modelData}
              tokenAddress={tokenAddress}
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "2px solid #484848",
                borderRadius: "8px",
                padding: isMobile ? "20px" : "30px",
                gap: "20px",
                backdropFilter: "blur(12px)",
                WebkitBackdropFilter: "blur(12px)",
              }}
            />
          </div>
        </div>

        {/* Popups and Footer */}
        <HowWorksPopup
          isOpen={isHowWorksOpen}
          onClose={() => setIsHowWorksOpen(false)}
          router={router}
        />
        <Footer />
        <Toaster position={isMobile ? "top-center" : "bottom-right"} />
      </div>
    </main>
  );
}

// Helper Components
const MetricItem = ({
  label,
  value,
  mobile = false,
}: {
  label: string;
  value: string | number;
  mobile?: boolean;
}) => (
  <div
    className={`flex flex-col ${mobile ? "items-center" : "items-start"} w-full md:w-auto my-1 md:my-0`}
  >
    <div
      className={`flex flex-row w-full items-end ${mobile ? "justify-center" : "justify-start"} gap-1 font-bold text-Ubuntu text-sm md:text-base`}
    >
      <span className="text-[#FFFFFF50] font-regular text-xs md:text-sm">
        {label}
      </span>
    </div>
    <div
      className={`flex flex-row w-full font-bold ${mobile ? "justify-center" : "justify-start"} gap-1 font-Ubuntu text-xs md:text-sm`}
    >
      {value}
    </div>
  </div>
);

// Helper to format numbers with commas
function formatWithCommas(value: string) {
  if (!value) return "";
  // Round to 2 decimal places for display
  const num = Number(value.replace(/,/g, ""));
  if (isNaN(num)) return value;
  const rounded = num.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return rounded;
}

// Helper to parse formatted numbers
function parseFormattedNumber(value: string) {
  return value.replace(/,/g, "");
}

const SwapInterface: React.FC<SwapInterfaceProps> = ({
  modelData,
  tokenAddress,
  agentTokenAddress,
  isGraduated,
  tokenBalances,
  setTokenBalances,
  usdEquivalent,
  setUsdEquivalent,
  outputUsdEquivalent,
  setOutputUsdEquivalent,
  tokenDetail,
  ticker,
}) => {
  const { address: userAddress, isConnected } = useAccount();
  const [selectedToken, setSelectedToken] = useState<Token>("PACA");
  const [fromAmount, setFromAmount] = useState("");
  const [toAmount, setToAmount] = useState("");
  const [isBuyMode, setIsBuyMode] = useState(true);
  const [showTokenDropdown, setShowTokenDropdown] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isSwapping, setIsSwapping] = useState(false);
  const isMobile = useMediaQuery({ maxWidth: 767 });

  const tokens: TokenDetails = {
    PACA: {
      icon: "/alpaca.png",
      price: 0.0011, // Fixed PACA price
      decimals: 18,
      address: ENVS.PACAAI_CONTRACT_ADDRESS as Address,
      balance: tokenBalances.PACA,
    },
    USDC: {
      icon: "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48/logo.png",
      price: 1, // USDC is always 1:1
      decimals: 6,
      address: ENVS.USDC_CONTRACT_ADDRESS as Address,
      balance: tokenBalances.USDC,
    },
    WETH: {
      icon: "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2/logo.png",
      price: 0, // Will be fetched from CoinGecko
      decimals: 18,
      address: ENVS.WETH_CONTRACT_ADDRESS as Address,
      balance: tokenBalances.WETH,
    },
  };

  // Fetch ETH price from CoinGecko
  useEffect(() => {
    const fetchEthPrice = async () => {
      try {
        const response = await fetch(
          "https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd"
        );
        if (response.ok) {
          const data = await response.json();
          const ethPrice = data.ethereum.usd;
          tokens.WETH.price = ethPrice;
        }
      } catch (error) {
        console.error("Error fetching ETH price:", error);
      }
    };
    fetchEthPrice();
  }, []);

  // Calculate output amount based on known prices
  const calculateOutputAmount = useCallback(
    async (inputAmount: string) => {
      if (!inputAmount || isNaN(Number(inputAmount)) || !tokenAddress) {
        setToAmount("0");
        return;
      }
      try {
        if (!isGraduated) {
          // Calculate Swap fee for buy method
          const fee = (await readContract(config, {
            address: ENVS.FACTORY_CONTRACT_ADDRESS as Address,
            abi: FFactory.abi as Abi,
            functionName: "buyTax",
          })) as bigint;

          const txFee = (fee * parseEther(inputAmount)) / toBigInt(100);

          // Fetch the output amount from FRouter contract
          const args = isBuyMode
            ? [
                tokenAddress,
                ENVS.PACAAI_CONTRACT_ADDRESS,
                parseEther(inputAmount) - txFee,
              ]
            : [tokenAddress, zeroAddress, parseEther(inputAmount)];
          const outputAmount = (await readContract(config, {
            address: ENVS.ROUTER_CONTRACT_ADDRESS as Address,
            abi: FRouter.abi as Abi,
            functionName: "getAmountsOut",
            args: args,
          })) as bigint;

          setToAmount(formatEther(outputAmount) || "0");
        } else {
          const path = isBuyMode
            ? [ENVS.PACAAI_CONTRACT_ADDRESS, agentTokenAddress]
            : [agentTokenAddress, ENVS.PACAAI_CONTRACT_ADDRESS];

          // Fetch the estimated output amount from UniswapV2 Router Contract
          const outputAmount = (await readContract(config, {
            address: ENVS.UNISWAP_ROUTER_ADDRESS as Address,
            abi: uniswapRouterAbi as Abi,
            functionName: "getAmountsOut",
            args: [parseEther(inputAmount), path],
          })) as bigint[];

          setToAmount(formatEther(outputAmount[1]) || "0");
        }
      } catch (error) {
        console.error("Error calculating output amount:", error);
        setToAmount("0");
      }
    },
    [tokenAddress, isBuyMode, setToAmount]
  );

  const debouncedCalculate = useMemo(
    () => debounce(calculateOutputAmount, 500),
    [calculateOutputAmount]
  );

  useEffect(() => {
    return () => {
      debouncedCalculate.cancel();
    };
  }, [debouncedCalculate]);

  // Calculate USD values
  const calculateUsdValue = useCallback(
    (amount: string, tokenType: Token | "MODEL") => {
      if (!amount || isNaN(Number(amount))) {
        return "0.00";
      }

      const amountNum = Number(amount);
      const price =
        tokenType === "MODEL"
          ? tokenDetail?.Price || 0
          : tokens[tokenType].price;

      return (amountNum * price).toFixed(4);
    },
    [tokenDetail]
  );

  // Update USD values when amounts change
  useEffect(() => {
    if (fromAmount) {
      const usdValue = calculateUsdValue(fromAmount, selectedToken);
      setUsdEquivalent(usdValue);
    } else {
      setUsdEquivalent("0.00");
    }
  }, [fromAmount, selectedToken, calculateUsdValue]);

  useEffect(() => {
    if (toAmount) {
      const targetToken = isBuyMode ? "MODEL" : selectedToken;
      const usdValue = calculateUsdValue(toAmount, targetToken);
      setOutputUsdEquivalent(usdValue);
    } else {
      setOutputUsdEquivalent("0.00");
    }
  }, [toAmount, isBuyMode, selectedToken, calculateUsdValue]);

  // Handle max button click
  const handleMaxClick = useCallback(() => {
    const maxAmount = isBuyMode
      ? tokens[selectedToken].balance
      : tokenBalances.model;
    setFromAmount(maxAmount);
    calculateOutputAmount(maxAmount);
  }, [isBuyMode, selectedToken, tokenBalances, calculateOutputAmount]);

  // Validate amount
  const validateAmount = useCallback(
    (value: string) => {
      // Allow empty string or "0"
      if (!value || value === "0") return true;

      const numValue = Number(value);
      const maxBalance = isBuyMode
        ? Number(tokens[selectedToken].balance)
        : Number(tokenBalances.model);
      return !isNaN(numValue) && numValue <= maxBalance && numValue > 0;
    },
    [tokens, selectedToken, isBuyMode, tokenBalances]
  );

  // Function to update token balances
  const updateTokenBalances = useCallback(async () => {
    if (!isConnected || !userAddress) return;

    try {
      // Get balances for all tokens through API
      const fetchBalance = async (tokenAddr: string) => {
        const response = await fetch(
          `/api/token-balance?tokenAddress=${tokenAddr}&userAddress=${userAddress}`
        );
        if (!response.ok) {
          console.error(
            `Error fetching balance for ${tokenAddr}:`,
            await response.text()
          );
          return "0";
        }
        const data = await response.json();
        return formatUnits(data.value, data.decimals);
      };

      // Fetch all balances in parallel
      const [pacaBalance, usdcBalance, wethBalance, modelBalance] =
        await Promise.all([
          fetchBalance(ENVS.PACAAI_CONTRACT_ADDRESS),
          fetchBalance(ENVS.USDC_CONTRACT_ADDRESS),
          fetchBalance(ENVS.WETH_CONTRACT_ADDRESS),
          tokenAddress && tokenAddress !== zeroAddress
            ? fetchBalance(tokenAddress)
            : "0",
        ]);

      // Update balances
      setTokenBalances({
        PACA: pacaBalance,
        USDC: usdcBalance,
        WETH: wethBalance,
        model: modelBalance,
      });
    } catch (error) {
      console.error("Error updating token balances:", error);
    }
  }, [isConnected, userAddress, tokenAddress]);

  // Get the updatePriceHistory function from the hook
  const { updatePriceHistory } = usePriceHistoryUpdate(tokenAddress);

  // Handle swap execution
  const handleSwap = useCallback(async () => {
    if (!isConnected || !fromAmount || !tokenAddress) return;

    try {
      const amountInBigInt = parseEther(fromAmount);

      if (!isGraduated) {
        // Check current PacaAI allowance first
        try {
          const currentAllowance = (await readContract(config, {
            address: (isBuyMode
              ? ENVS.PACAAI_CONTRACT_ADDRESS
              : tokenAddress) as Address,
            abi: (isBuyMode ? PacaAI.abi : FERC20.abi) as Abi,
            functionName: "allowance",
            args: [
              userAddress as Address,
              ENVS.ROUTER_CONTRACT_ADDRESS as Address,
            ],
          })) as bigint;

          // Only request approval if needed
          if (currentAllowance < amountInBigInt) {
            setIsApproving(true);
            toast.loading("Approving tokens...", { id: "approve" });
            try {
              const approveTx = await writeContract(config, {
                address: (isBuyMode
                  ? ENVS.PACAAI_CONTRACT_ADDRESS
                  : tokenAddress) as Address,
                abi: (isBuyMode ? PacaAI.abi : FERC20.abi) as Abi,
                functionName: "approve",
                args: [ENVS.ROUTER_CONTRACT_ADDRESS as Address, amountInBigInt],
              });

              // Log the approval transaction hash
              console.log("Approval transaction sent:", approveTx);

              try {
                // Wait for the approval transaction with timeout
                console.log("Waiting for approval confirmation...");
                const receipt = await publicClient.waitForTransactionReceipt({
                  hash: approveTx,
                  timeout: 60_000, // 60 seconds timeout
                });
                console.log("Approval confirmed:", receipt);
                setIsApproving(false);
                toast.success("Tokens approved successfully!", {
                  id: "approve",
                });
              } catch (error) {
                console.error(
                  "Error waiting for approval confirmation:",
                  error
                );
                setIsApproving(false);
                toast.error("Token approval failed", { id: "approve" });
                throw error;
              }
            } catch (error) {
              console.error("Error in approval transaction:", error);
              setIsApproving(false);
              toast.error("Token approval failed", { id: "approve" });
              throw error;
            }
          }

          // Now proceed with the swap
          toast.loading(
            `Swapping ${fromAmount} ${selectedToken} for ${toAmount} ${modelData.id}...`,
            { id: "swap" }
          );
          const swapTx = await writeContract(config, {
            address: ENVS.BONDING_CONTRACT_ADDRESS as Address,
            abi: Bonding.abi as Abi,
            functionName: isBuyMode ? "buy" : "sell",
            args: [amountInBigInt, tokenAddress as Address],
          });

          console.log("Swap transaction sent:", swapTx);
          setIsSwapping(true);

          try {
            const receipt = await publicClient.waitForTransactionReceipt({
              hash: swapTx,
              timeout: 60_000,
            });
            console.log("Swap confirmed:", receipt);
            setIsSwapping(false);
            // Update price history after successful swap
            await updatePriceHistory();
            // Refresh balances after successful swap
            await updateTokenBalances();
            // Clear inputs after successful swap
            setFromAmount("");
            setToAmount("");
            setUsdEquivalent("0.00");
            setOutputUsdEquivalent("0.00");
            toast.success(
              `Successfully swapped ${fromAmount} ${selectedToken} for ${toAmount} ${modelData.id}!`,
              { id: "swap" }
            );
          } catch (error) {
            console.error("Error waiting for swap confirmation:", error);
            setIsSwapping(false);
            toast.error("Swap transaction failed", { id: "swap" });
            throw error;
          }
        } catch (error) {
          console.error("Error in buy process:", error);
          setIsApproving(false);
          setIsSwapping(false);
          toast.error("Transaction failed", { id: "swap" });
          throw error;
        }
      } else {
        // Check current PacaAI allowance first
        try {
          const currentAllowance = (await readContract(config, {
            address: (isBuyMode
              ? ENVS.PACAAI_CONTRACT_ADDRESS
              : agentTokenAddress) as Address,
            abi: (isBuyMode ? PacaAI.abi : FERC20.abi) as Abi,
            functionName: "allowance",
            args: [
              userAddress as Address,
              ENVS.UNISWAP_ROUTER_ADDRESS as Address,
            ],
          })) as bigint;

          // Only request approval if needed
          if (currentAllowance < amountInBigInt) {
            setIsApproving(true);
            toast.loading("Approving tokens...", { id: "approve" });
            try {
              const approveTx = await writeContract(config, {
                address: (isBuyMode
                  ? ENVS.PACAAI_CONTRACT_ADDRESS
                  : agentTokenAddress) as Address,
                abi: (isBuyMode ? PacaAI.abi : FERC20.abi) as Abi,
                functionName: "approve",
                args: [ENVS.UNISWAP_ROUTER_ADDRESS as Address, amountInBigInt],
              });

              // Log the approval transaction hash
              console.log("Approval transaction sent:", approveTx);

              try {
                // Wait for the approval transaction with timeout
                console.log("Waiting for approval confirmation...");
                const receipt = await publicClient.waitForTransactionReceipt({
                  hash: approveTx,
                  timeout: 60_000, // 60 seconds timeout
                });
                console.log("Approval confirmed:", receipt);
                setIsApproving(false);
                toast.success("Tokens approved successfully!", {
                  id: "approve",
                });
              } catch (error) {
                console.error(
                  "Error waiting for approval confirmation:",
                  error
                );
                setIsApproving(false);
                toast.error("Token approval failed", { id: "approve" });
                throw error;
              }
            } catch (error) {
              console.error("Error in approval transaction:", error);
              setIsApproving(false);
              toast.error("Token approval failed", { id: "approve" });
              throw error;
            }
          }

          // Now proceed with the swap
          toast.loading(
            `Swapping ${fromAmount} ${selectedToken} for ${toAmount} ${modelData.id}...`,
            { id: "swap" }
          );
          const path = isBuyMode
            ? [ENVS.PACAAI_CONTRACT_ADDRESS, agentTokenAddress]
            : [agentTokenAddress, ENVS.PACAAI_CONTRACT_ADDRESS];

          const amountOutMin =
            (parseEther(toAmount) * toBigInt(95)) / toBigInt(100); // 5% slippage
          const deadline = Math.floor(Date.now() / 1000) + 60 * 20; // 20 minutes

          const swapTx = await writeContract(config, {
            address: ENVS.UNISWAP_ROUTER_ADDRESS as Address,
            abi: uniswapRouterAbi as Abi,
            functionName: "swapExactTokensForTokens",
            args: [amountInBigInt, amountOutMin, path, userAddress, deadline],
          });

          console.log("Swap transaction sent:", swapTx);
          setIsSwapping(true);

          try {
            const receipt = await publicClient.waitForTransactionReceipt({
              hash: swapTx,
              timeout: 60_000,
            });
            console.log("Swap confirmed:", receipt);
            setIsSwapping(false);
            // Update price history after successful swap
            await updatePriceHistory();
            // Refresh balances after successful swap
            await updateTokenBalances();
            // Clear inputs after successful swap
            setFromAmount("");
            setToAmount("");
            setUsdEquivalent("0.00");
            setOutputUsdEquivalent("0.00");
            toast.success(
              `Successfully swapped ${fromAmount} ${selectedToken} for ${toAmount} ${modelData.id}!`,
              { id: "swap" }
            );
          } catch (error) {
            console.error("Error waiting for swap confirmation:", error);
            setIsSwapping(false);
            toast.error("Swap transaction failed", { id: "swap" });
            throw error;
          }
        } catch (error) {
          console.error("Error in buy process:", error);
          setIsApproving(false);
          setIsSwapping(false);
          toast.error("Transaction failed", { id: "swap" });
          throw error;
        }
      }
    } catch (error) {
      console.error("Error in swap process:", error);
      setIsApproving(false);
      setIsSwapping(false);
      toast.error("Transaction failed", { id: "swap" });
      throw error;
    }
  }, [
    isConnected,
    fromAmount,
    tokenAddress,
    isBuyMode,
    tokens,
    selectedToken,
    userAddress,
    updateTokenBalances,
    setUsdEquivalent,
    setOutputUsdEquivalent,
    modelData,
    toAmount,
    updatePriceHistory,
  ]);

  return (
    <div className="flex flex-col w-full gap-4">
      {/* From Token */}
      <div className="flex flex-col w-full gap-3 bg-[#151515] rounded-xl p-4">
        <div className="flex items-center gap-2">
          <span className="text-[#666666] text-xs md:text-sm">From</span>
          <img
            src="/base-logo.svg"
            alt="Base"
            className="w-3 h-3 md:w-4 md:h-4"
          />
          <span className="text-[#666666] text-xs md:text-sm">Base</span>
        </div>

        <div className="flex justify-between items-center">
          {isBuyMode ? (
            <div className="relative">
              <div
                className="flex items-center gap-2 cursor-pointer hover:bg-[#252525] p-1 md:p-2 rounded-lg"
                onClick={() => setShowTokenDropdown(!showTokenDropdown)}
              >
                <img
                  src={tokens[selectedToken].icon}
                  className="w-6 h-6 md:w-8 md:h-8 rounded-full"
                  alt={selectedToken}
                />
                <span className="text-white text-base md:text-lg font-medium">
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
                        className="flex items-center gap-2 p-2 md:p-3 hover:bg-[#252525] cursor-pointer first:rounded-t-xl last:rounded-b-xl"
                        onClick={() => {
                          setSelectedToken(token);
                          setShowTokenDropdown(false);
                          setFromAmount("");
                          setToAmount("");
                        }}
                      >
                        <img
                          src={tokens[token].icon}
                          className="w-6 h-6 md:w-8 md:h-8 rounded-full"
                          alt={token}
                        />
                        <span className="text-white text-base md:text-lg">
                          {token}
                        </span>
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
                className="w-6 h-6 md:w-8 md:h-8 rounded-full"
                alt="Token"
              />
              <span className="text-white text-base md:text-lg font-medium">
                {modelData.id}
              </span>
            </div>
          )}
          <input
            type="text"
            placeholder="0"
            className="bg-transparent text-white text-xl md:text-2xl text-right min-w-0 w-full focus:outline-none"
            value={formatWithCommas(fromAmount)}
            onChange={(e) => {
              const raw = parseFormattedNumber(e.target.value);
              // Allow empty string or "0"
              if (!raw || raw === "0") {
                setFromAmount("");
                setToAmount("0");
                return;
              }
              if (validateAmount(raw)) {
                setFromAmount(raw);
                debouncedCalculate(raw);
              }
            }}
          />
        </div>

        <div className="flex justify-between items-center">
          <span className="text-[#666666] text-xs md:text-sm">
            Balance:{" "}
            {formatBalance(
              isBuyMode ? tokens[selectedToken].balance : tokenBalances.model,
              isBuyMode ? selectedToken : ticker || "MODEL"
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
            <span className="text-[#666666] text-xs md:text-sm">
              ≈ ${usdEquivalent}
            </span>
          </div>
        </div>
      </div>

      {/* Swap Icon */}
      <div
        className="relative h-8 md:h-10 w-full flex items-center justify-center cursor-pointer"
        onClick={() => {
          setIsBuyMode(!isBuyMode);
          setFromAmount("");
          setToAmount("");
          setUsdEquivalent("0.00");
          setOutputUsdEquivalent("0.00");
        }}
      >
        <div className="absolute bg-[#0D0D0D] p-1 md:p-2 rounded-full">
          <div className="bg-[#151515] p-1 md:p-2 rounded-full border border-[#333333] hover:bg-[#252525]">
            <img src="/swap.svg" alt="Swap" className="w-4 h-4 md:w-5 md:h-5" />
          </div>
        </div>
      </div>

      {/* To Token */}
      <div className="flex flex-col w-full gap-3 bg-[#151515] rounded-xl p-4">
        <div className="flex items-center gap-2">
          <span className="text-[#666666] text-xs md:text-sm">To</span>
          <img
            src="/base-logo.svg"
            alt="Base"
            className="w-3 h-3 md:w-4 md:h-4"
          />
          <span className="text-[#666666] text-xs md:text-sm">Base</span>
        </div>

        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <img
              src={
                !isBuyMode
                  ? tokens[selectedToken].icon
                  : modelData.authorData.avatarUrl
              }
              className="w-6 h-6 md:w-8 md:h-8 rounded-full"
              alt="Token"
            />
            <span className="text-white text-base md:text-lg font-medium">
              {!isBuyMode ? selectedToken : modelData.id}
            </span>
          </div>
          <input
            type="text"
            placeholder="0"
            className="bg-transparent text-white text-xl md:text-2xl text-right min-w-0 w-full focus:outline-none"
            value={formatWithCommas(toAmount)}
            disabled
          />
        </div>

        <div className="flex justify-end">
          <span className="text-[#666666] text-xs md:text-sm">
            ≈ ${outputUsdEquivalent}
          </span>
        </div>
      </div>

      {/* Swap Button */}
      {isConnected ? (
        <PrimaryButton
          name={
            isApproving
              ? "Approving..."
              : isSwapping
                ? "Swapping..."
                : isBuyMode
                  ? "Buy"
                  : "Sell"
          }
          onClick={handleSwap}
          disabled={isApproving || isSwapping}
          className={isMobile ? "text-sm py-1.5 px-3" : ""}
        />
      ) : (
        <div
          className="w-full bg-gradient-to-r from-[#FF6B6B] to-[#6FCFB2] p-[1px] rounded-xl"
          style={{
            backgroundImage:
              "linear-gradient(93.06deg, rgb(255, 107, 107) 2.66%, rgb(111, 207, 178) 98.99%)",
          }}
        >
          <button className="w-full h-12 md:h-14 rounded-xl font-medium text-base md:text-lg bg-[#151515] text-white hover:bg-opacity-90 transition-all">
            Connect Wallet
          </button>
        </div>
      )}
    </div>
  );
};

const TokenDataBox = ({ tokenDetail, holderCount, style }: any) => {
  const isMobile = useMediaQuery({ maxWidth: 767 });

  return (
    <div className="flex flex-col w-full gap-4" style={style}>
      <span className="text-[#FFFFFF] font-bold text-lg md:text-xl text-center w-full block">
        Token Data
      </span>
      <div
        className={`grid ${isMobile ? "grid-cols-2" : "grid-cols-4"} gap-4 md:gap-6 bg-[#151515] p-3 md:p-4 rounded-lg border border-[#333]`}
      >
        {/* First Row */}
        <TokenMetric
          label="Price"
          value={
            tokenDetail?.Price ? formatTokenPrice(tokenDetail.Price) : "$0"
          }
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
        <TokenMetric
          label="TVL"
          value={
            tokenDetail?.TVL && !isNaN(tokenDetail.TVL)
              ? formatCurrency(tokenDetail.TVL)
              : "$0"
          }
        />
        {/* Second Row */}
        <TokenMetric
          label="Total Supply"
          value={tokenDetail?.TotalSupply || "0"}
        />
        <TokenMetric
          label="Circulating"
          value={tokenDetail?.CirculatingSupply || "0"}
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
};

const TokenMetric = ({ label, value, isPositive }: any) => (
  <div className="flex flex-col items-center text-center gap-1">
    <span className="text-[#FFFFFF50] text-xs md:text-sm font-medium w-full">
      {label}
    </span>
    <span
      className={`text-sm md:text-base font-semibold ${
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

const DeveloperBox = ({ modelData, tokenAddress, style }: any) => {
  const isMobile = useMediaQuery({ maxWidth: 767 });

  return (
    <div
      className="flex flex-col w-full gap-3 justify-between items-center"
      style={style}
    >
      <span className="text-[#FFFFFF] font-bold text-base md:text-lg lg:text-xl text-center w-full block">
        Developer
      </span>
      <div className="flex flex-col w-full bg-[#151515] border border-[#333] rounded-lg p-3 md:p-4">
        <div className="flex flex-row items-center justify-start gap-2">
          <img
            src={modelData.authorData.avatarUrl}
            className="w-8 h-8 md:w-10 md:h-10 rounded-full"
            alt={modelData.author}
          />
          <div className="flex flex-col items-start justify-center">
            <div className="flex flex-row w-full items-end gap-2 font-bold text-Ubuntu text-base md:text-lg">
              {modelData.author}
            </div>
            <span className="text-[#FFFFFF50] text-xs md:text-sm">
              {modelData.authorData.fullname}
            </span>
          </div>
        </div>
        <div className="flex flex-row flex-wrap w-full items-center justify-start gap-2 mt-3 md:mt-4">
          <a
            href={`https://basescan.org/address/${tokenAddress}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#FFFFFF50] text-xs md:text-sm border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-1 md:p-2 hover:bg-white/10"
          >
            BaseScan
          </a>
          <a
            href={`/developers/${modelData.id}`}
            rel="noopener noreferrer"
            className="text-[#FFFFFF50] text-xs md:text-sm border border-[#FFFFFF50] border-opacity-20 rounded-[8px] backdrop-blur-[12px] p-1 md:p-2 hover:bg-white/10"
          >
            Developer
          </a>
          <a
            href={`https://huggingface.co/${modelData.author}`}
            target="_blank"
            rel="noopener noreferrer"
            className="opacity-50 hover:opacity-100 transition-opacity"
          >
            <img
              src="/huggingface.svg"
              alt="Hugging Face"
              className="w-4 h-4 md:w-5 md:h-5"
            />
          </a>
        </div>
      </div>
    </div>
  );
};

const formatBalance = (balance: string, tokenSymbol: string) => {
  if (!balance) return `0 ${tokenSymbol}`;
  const num = parseFloat(balance);
  if (isNaN(num)) return `0 ${tokenSymbol}`;

  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(2)}M ${tokenSymbol}`;
  } else if (num >= 1_000) {
    return `${(num / 1_000).toFixed(2)}K ${tokenSymbol}`;
  }
  return `${num.toFixed(4)} ${tokenSymbol}`;
};
