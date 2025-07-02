"use client";

import { DataTable } from "@/components/data-table";
import { GradientButton } from "@/components/ui/button";
import { DataTableTransactions } from "@/components/data-table-transactions";
import { Price } from "@/components/Price";
import { ENVS } from "@/configuration";
import { IModel } from "@/lib/interface";
import axios from "axios";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import { useMediaQuery } from "react-responsive";
import { type Address, formatEther, formatUnits, zeroAddress } from "viem";
import { useAccount } from "wagmi";
import SwapInterface from "@/components/swap/SwapInterface";
import TokenDataBox from "@/components/swap/TokenDataBox";
import DeveloperBox from "@/components/swap/DeveloperBox";
import { usePriceHistoryUpdate } from "@/hooks/usePriceHistoryUpdate";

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

export default function CreatorModelPage({
  params: { creator, model },
}: {
  params: { creator: string; model: string };
}) {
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

  // Responsive breakpoints
  const isMobile = useMediaQuery({ maxWidth: 767 });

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
    <div
      className={`flex flex-col lg:flex-row gap-4 max-w-full items-center justify-items-center min-h-screen w-full mx-auto mt-32 ${
        isMobile ? "w-[100%] overflow-hidden px-4" : ""
      }`}
    >
      {/* Left Column */}
      <div className="flex flex-col gap-4 border-[#fff] p-4 border-opacity-20 border rounded-[8px] w-full lg:w-9/12 bg-[#ffffff]/[0.06] backdrop-blur-[8px]">
        {/* Header Section - Responsive Layout */}
        <div className="flex flex-col w-full p-4 rounded-lg">
          <div className="flex flex-col md:flex-row items-stretch justify-between gap-4">
            {/* Left side with image and info */}
            <div className="flex flex-col md:flex-row gap-4 md:gap-6">
              {/* Image Column */}
              <div className="flex justify-center md:justify-start">
                <img
                  src={
                    modelData?.authorData?.avatarUrl || "/default-avatar.png"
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
                      {ticker}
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
                          {display >= 100 ? (
                            <span>Singularity Achieved</span>
                          ) : (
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
                            </>
                          )}
                          <div className="flex items-center gap-1 md:gap-2">
                            {/* Singularity Icon */}
                            <svg
                              width="24"
                              height="24"
                              viewBox="0 0 24 24"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                d="M10 17L6 13L7.41 11.59L10 14.17L16.59 7.58L18 9M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1Z"
                                fill={display >= 100 ? "#019701" : "#666666"}
                              />
                            </svg>
                            <div className="relative group">
                              {/* Info Icon */}
                              <svg
                                width="24"
                                height="24"
                                viewBox="0 0 24 24"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                                className="cursor-pointer"
                              >
                                <circle cx="12" cy="12" r="10" fill="#484848" />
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
                                automatically on Uniswap, the Model creator will
                                also be refunded their holding fee at this point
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
              <div className="bg-[#151515] border-[3px] border-[#333333] rounded-xl px-4 py-3 w-full flex flex-col items-center justify-center">
                <div className="text-xl md:text-2xl lg:text-3xl font-semibold mt-1">
                  $<Price value={Number(tokenDetail?.priceInPaca)} />
                </div>
                <div className="text-[#999999] text-xl font-bold">
                  Price PACA
                </div>
              </div>
              <div className="bg-[#151515] border-[3px] border-[#333333] rounded-xl px-4 py-3 w-full flex flex-col items-center justify-center">
                <div className="text-xl md:text-2xl lg:text-3xl font-semibold mt-1">
                  $<Price value={Number(tokenDetail?.Price)} />
                </div>
                <div className="text-[#999999] text-xl font-bold">
                  Price USD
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

        <div className="flex flex-col bg-[#151515] md:flex-row justify-between items-center p-2 border-opacity-20 border border-[#FFFFFF50] rounded-[8px] backdrop-blur-[8px] w-full mt-2">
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
            <MetricItem label="Author" value={modelData?.author || "Unknown"} />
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
            ].map((tab) => (
              <GradientButton
                key={tab.id}
                isActive={tab.id === activeSection ? true : false}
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
            ))}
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
                    <span className="text-sm md:text-base">Page {page}</span>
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
              )}
              {activeSection === "models" && <DataTable />}
              {activeSection === "transactions" && (
                <DataTableTransactions
                  contractAddress={
                    isGraduated ? agentTokenAddress : tokenAddress
                  }
                  showAllUsers={true}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right Column - Swap Section - Full width on mobile, fixed width on desktop */}
      <div className="flex flex-col gap-4 w-full lg:w-3/12">
        {/* Swap Box */}
        <div
          className={`flex flex-col w-full bg-white/5 border-2 border-[#484848] rounded-lg p-5 lg:p-8 gap-5 backdrop-blur-xl`}
        >
          <span className="text-[#FFFFFF] font-bold text-2xl md:text-3xl text-center w-full block">
            Swap
          </span>
          <div className="flex flex-col w-full items-center border-t border-[#FFFFFF50] border-opacity-20 gap-4 pt-4">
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
      <Toaster position={isMobile ? "top-center" : "bottom-right"} />
    </div>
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
